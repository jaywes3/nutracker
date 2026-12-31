# OpenPhase — Local-First Adaptive TDEE & Macro Coach

A local-first nutrition, recipe, and Adaptive TDEE coaching Progressive Web App (PWA) inspired by MacroFactor and MacroPhase. Core app data is stored on-device. Optional online food and AI features contact third-party services; the optional Arena integration additionally requires your own relay. See `ARENA-SETUP.md` for privacy and setup details.

---

## Privacy & Multi-User Guarantee

- **Zero personal data in this repository:** Hosting this repository publicly on GitHub Pages publishes **only** the static application code.
- **Separate on-device storage:** Each person's weight history, diary, recipes and optional API keys are stored in their own browser's local storage (`localStorage`). Optional online features send the requested food search, description, photo, or relevant coaching context to their service providers. Arena sends descriptions/photos and the API key through your relay; see `ARENA-SETUP.md`. API keys in localStorage are not encrypted.
- **1-Tap Phone-to-Phone Recipe Sharing:** You can share saved multi-ingredient recipes via SMS/iMessage/WhatsApp (`Recipes` → `Share`) using self-contained `#recipe=OPR1:...` links without ever sharing personal health or diary data.

---

## Fastest GitHub Pages Setup (No Command Line Needed)

This repository already includes a pre-built production `/docs` folder so GitHub Pages can publish it immediately:

1. Create a new **Public** repository on [github.com/new](https://github.com/new) (for example, `openphase`).
2. Click **uploading an existing file** (or **Add file → Upload files**), drag and drop all unzipped files/folders from this project (making sure the `docs` folder is included), and click **Commit changes**.
3. Go to **Settings → Pages** in your repository:
   - Under **Build and deployment → Source**, keep **Deploy from a branch**.
   - Select Branch: **`main`** and Folder: **`/docs`**, then click **Save**.
4. Wait ~60 seconds and open `https://<your-github-username>.github.io/<repo-name>/` on your phone!

*(Advanced option: `.github/workflows/deploy.yml` is also included if you prefer **Source: GitHub Actions** when editing TypeScript files in `src/` directly.)*

---

## Installing on Your Phone (Full-Screen App Mode)

- **iPhone (Safari):** Open your `https://<username>.github.io/<repo-name>/` link in **Safari** → tap the **Share** button (square with up arrow) → scroll down and tap **Add to Home Screen** → tap **Add**.
- **Android (Chrome):** Open your link in **Chrome** → tap the **⋮** menu (top right) → tap **Install app** (or **Add to Home screen**).

> **Important Tip for iPhone:** Once you add OpenPhase to your Home Screen, always use it from that Home Screen icon (iOS gives Home Screen web apps their own dedicated, persistent storage bucket separate from regular Safari tabs).

---

## Dashboard food timeline and trends

The dashboard shows daily fiber and saturated fat totals in grams for the selected date, calculated from the recorded amounts in that date’s food entries. Some foods, AI estimates, imports, and older entries may have missing nutrient values stored as zero, so these totals can be incomplete and cannot distinguish missing from true zero. In Custom, enter saturated fat and fiber per serving when known. The on-device label reader also attempts to read both.

The dashboard shows foods logged for the selected date beneath the weigh-in, with assigned times displayed by hour and each food's portion, calories, and macros. **Copy Yesterday** adds entries from the preceding date. For any individual entry on a past date, **Copy to Today** adds a separate entry with the same portion and nutrients at the current local hour; the original is unchanged. Each tap creates a copy. **Edit** changes the amount for one logged entry, in grams or servings, and proportionally updates that entry's calories, macros and micronutrients. It does not change the saved food or recipe. Imported entries without a positive original weight cannot be resized. Use the date arrows above the dashboard to view another day.

The **Trends** tab contains EWMA weight, Adaptive TDEE and both trend charts. The Mark Day Incomplete button has been removed; previously marked partial dates remain in your data and are still excluded from Adaptive TDEE calculations.

---

## Multi-add, saved meals and food history

In **Log Food**, select a food using Search, Barcode or Recipes and choose its portion. Tap **Add to Plate & Continue** to add more; **My Plate** shows the items and allows you to edit their amounts in grams or remove them. Tap **Log All Foods** to create separate diary entries for the selected date and hour. The plate is temporary until logged or saved, and closing the logger asks before discarding it.

To make a reusable combination, enter a name on My Plate and tap **Save New Meal**. Saving does not log it. Under **Saved Meals**, load it back to the plate, change portions, then log it; use **Update** to save changes to the existing meal or **Save New Meal** to create a variation. Saved meals are stored locally on each phone. OpenPhase JSON exports include them, and JSON imports restore or merge them based on the selected import mode. CSV does not include saved meals. The current JSON importer restores weights, food logs and saved meals, not all other settings or custom foods.

Tap **Food History** in the logger to search past log entries by name or brand, then **Copy to Today** to copy the original portion and nutrients to the current local hour. Each tap creates a separate copy; the original stays unchanged.

---

## Describe: camera and photo attachment

In **Log Food → Describe**, choose **Take Plate / Label Photo** to request the phone's rear camera, or **Choose Existing Photo** for the gallery. The exact camera/picker screen depends on the phone and browser. Preview the photo before tapping **Ask Arena** or **Ask Cloud Gemini**; it is sent to the selected provider only when you ask. The chosen model must support image input, and network use may incur charges. Photos are prepared on-device before upload.

---

## Custom food barcode and label photo

In **Log Food → Custom → Save Reusable Custom Food**, tap **Scan** beside the barcode to capture its digits without a database lookup. Camera use needs permission and a secure HTTPS page. The number remains editable.

In either Custom mode, tap **Take Label Photo** or **Choose Photo**, then **Read Label on Device**. The reader is English-language OCR (not a food-photo AI). It attempts to fill serving size, calories, macros, fiber and saturated fat from standard Nutrition Facts panels. The food name and brand must be entered manually. It may leave values blank or misread text; check and correct every field against the physical label, especially serving weight and calories. Multiple-column and per-100g labels may require manual entry. Unknown serving weight and calories are required before saving; optional blank nutrients are logged as zero. You can expand **Show text read on device** for reference.

The first on-device read downloads approximately 7 MB of Tesseract reader files from the same OpenPhase site; no label photo is uploaded, and no AI tokens are used. After download, the reader can work offline while the files remain in browser storage. If Air-Gap Offline Mode is on before those files are downloaded, temporarily turn it off and run the reader once online. Browser storage can be cleared or evicted, and each phone must download its own copy. The HTTPS GitHub Pages app is required; this feature is not supported from the standalone `file://` HTML. Tesseract.js, its core and English language data are open-source components; their license files are provided in `public/ocr`.

The optional alternative is **Read Label with Arena**. This uses the existing Arena key, selected model, and Cloudflare relay configured under Describe → Arena Settings; it requires a vision-capable model and an internet connection. The photo is sent only after the Read button is tapped. The model fills editable per-serving fields; it can make mistakes. Always verify the serving weight, calories and nutrients against the actual label. Unreadable values are left blank, and the app asks for serving weight and calories before saving. Blank optional nutrients are logged as zero, so fill them in if known. Label photos may incur API charges and are subject to relay and provider privacy terms. No relay update is needed for this feature.

---

## Local Development (Optional)

```bash
npm install
npm run dev      # Starts dev server on http://localhost:5173
npm run build    # Compiles production PWA directly into ./docs
```
