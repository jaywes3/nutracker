import { createWorker, OEM } from 'tesseract.js';
import { simd, relaxedSimd } from 'wasm-feature-detect';
import type { NutritionLabel } from './nutritionLabel';

const CACHE = 'openphase-ocr-v1';

/** Conservative English US-label parser. Never infer missing values or select an uncertain column. */
export function parseLabelText(text: string): NutritionLabel {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const serving = lines.find(s => /^serving\s+size\b/i.test(s));
  const gramsMatch = serving?.match(/\b(\d+(?:\.\d+)?)\s*g(?:rams?)?\b/i);
  const servingGrams = gramsMatch && Number(gramsMatch[1]) > 0 ? Number(gramsMatch[1]) : null;
  // Multiple columns or a per-100g basis cannot be safely mapped to one serving.
  const ambiguous = /\bper\s*100\s*(?:g|ml)\b|\bper\s+(?:container|package|pack|100)\b|\bas\s+prepared\b|\bper\s+serving\s+per\b/i.test(text);
  const numeric = (prefix: RegExp, unit: 'g'|'kcal'): number | null => {
    const matches = lines.filter(line => prefix.test(line));
    if (matches.length !== 1 || ambiguous) return null;
    let valueText = matches[0].replace(prefix, '').replace(/\d+(?:\.\d+)?\s*%/g, '').trim();
    // Multiple numeric values can indicate multiple nutrition columns.
    const numbers = valueText.match(/\d+(?:\.\d+)?/g) || [];
    if (numbers.length !== 1) return null;
    if (unit === 'g' && !/^[:\s]*\d+(?:\.\d+)?\s*g\b/i.test(valueText)) return null;
    if (unit === 'kcal' && !/^[:\s]*\d+(?:\.\d+)?(?:\s*(?:kcal|calories))?\s*$/i.test(valueText)) return null;
    const n = Number(numbers[0]);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  return {
    name: null, brand: null,
    servingLabel: serving ? serving.replace(/^serving\s+size\s*[:]?\s*/i, '').slice(0, 100) || null : null,
    servingGrams,
    calories: numeric(/^calories\b\s*/i, 'kcal'),
    protein: numeric(/^protein\b\s*/i, 'g'),
    carbs: numeric(/^total\s+carbohydrates?\b\s*/i, 'g'),
    fat: numeric(/^total\s+fat\b\s*/i, 'g'),
    fiber: numeric(/^dietary\s+fib(?:er|re)\b\s*/i, 'g'),
    satFat: numeric(/^saturated\s+fat\b\s*/i, 'g'),
    notes: ambiguous ? 'Multiple or per-100-g columns may be present, so nutrients were left blank.' : null,
  };
}

/** All files come from the app's own origin; OCR itself operates only on local blobs. */
export async function readLabelOnDevice(imageUrl: string, offlineOnly: boolean, progress: (message: string) => void): Promise<{label:NutritionLabel; text:string}> {
  if (!window.isSecureContext || !('caches' in window)) throw new Error('On-device label reading needs the HTTPS OpenPhase site (not a standalone file).');
  const core = (await relaxedSimd()) ? 'tesseract-core-relaxedsimd-lstm.wasm.js' : (await simd()) ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js';
  const names = ['worker.min.js', core, 'eng.traineddata.gz'];
  const cache = await caches.open(CACHE);
  const base = new URL('./ocr/', document.baseURI);
  const files: Blob[] = [];
  for (const [i, name] of names.entries()) {
    const url = new URL(name, base).href;
    let response = await cache.match(url);
    if (!response) {
      if (offlineOnly) throw new Error('Reader files are not downloaded yet. Turn off Air-Gap Offline Mode and read a label once while online.');
      progress(`Downloading on-device reader files (${i + 1} of ${names.length})…`);
      response = await fetch(url, {cache:'no-store'});
      if (!response.ok) throw new Error('Could not download the reader files from your OpenPhase site. Check your connection and try again.');
      const type = response.headers.get('content-type') || '';
      if (type.includes('text/html')) throw new Error('Reader files are missing from the deployed site. Upload the complete latest release.');
      await cache.put(url, response.clone());
    }
    const blob = await response.blob();
    if (blob.size < 10000) { await cache.delete(url); throw new Error('A reader file was incomplete. Please try again online.'); }
    files.push(blob);
  }
  const workerUrl = URL.createObjectURL(new Blob([files[0]], {type:'text/javascript'}));
  // Tesseract detects a direct JS path from the suffix; blob fragments retain the same resource.
  const coreUrl = URL.createObjectURL(new Blob([files[1]], {type:'text/javascript'}));
  const langUrl = URL.createObjectURL(files[2]);
  // Supply language bytes from a local blob. Reject any unexpected worker network request.
  const wrapper = `const originalFetch = self.fetch.bind(self); self.fetch = (url, options) => String(url) === 'https://openphase-local.invalid/eng.traineddata.gz' ? originalFetch(${JSON.stringify(langUrl)}) : Promise.reject(new Error('Unexpected OCR network request')); importScripts(${JSON.stringify(workerUrl)});`;
  const wrapperUrl = URL.createObjectURL(new Blob([wrapper], {type:'text/javascript'}));
  let worker: Awaited<ReturnType<typeof createWorker>> | undefined;
  try {
    progress('Starting on-device label reader…');
    worker = await createWorker('eng', OEM.LSTM_ONLY, {
      workerPath:wrapperUrl, workerBlobURL:false, corePath:coreUrl + '#core.js', langPath:'https://openphase-local.invalid', cacheMethod:'none',
      logger: (event) => { if (event.status === 'recognizing text') progress(`Reading label on this device… ${Math.round(event.progress * 100)}%`); },
    });
    const result = await worker.recognize(imageUrl);
    const text = result.data.text.trim();
    if (!text) throw new Error('No text found. Try a closer, sharper photo with good lighting.');
    return {label:parseLabelText(text), text};
  } finally {
    if (worker) await worker.terminate();
    URL.revokeObjectURL(workerUrl);
    URL.revokeObjectURL(coreUrl);
    URL.revokeObjectURL(langUrl);
    URL.revokeObjectURL(wrapperUrl);
  }
}
