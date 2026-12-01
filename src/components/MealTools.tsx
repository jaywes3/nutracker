import React, { useMemo, useState } from 'react';
import { copyLogToCurrentTime } from '../engine/copyFoodLog';
import { resizeLogPortion } from './FoodTimeline';
import type { FoodLogEntry, SavedMeal } from '../types';

const btn='rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs text-slate-100 cursor-pointer';
const uid=()=>globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const cloneEntry = (entry: FoodLogEntry, date: string, hour: number): FoodLogEntry => ({ ...entry, id:`meal-${uid()}`, date, hour, micros: entry.micros ? {...entry.micros} : entry.micros });

interface Props {
 mode:'plate'|'meals'|'history';
 plate:FoodLogEntry[];
 setPlate:React.Dispatch<React.SetStateAction<FoodLogEntry[]>>;
 savedMeals:SavedMeal[];
 allLogs:FoodLogEntry[];
 selectedDate:string;
 hour:number;
 onSaveMeal:(meal:SavedMeal)=>void;
 onDeleteMeal:(id:string)=>void;
 onLogEntries:(entries:FoodLogEntry[])=>void;
 onClose:()=>void;
 onOpenSearch:()=>void;
 onOpenPlate:()=>void;
 editingMealId:string|null;
 setEditingMealId:(id:string|null)=>void;
}
export const MealTools:React.FC<Props> = ({mode,plate,setPlate,savedMeals,allLogs,selectedDate,hour,onSaveMeal,onDeleteMeal,onLogEntries,onClose,onOpenSearch,onOpenPlate,editingMealId,setEditingMealId}) => {
 const [name,setName]=useState('');
 const [editId,setEditId]=useState<string|null>(null);
 const [grams,setGrams]=useState('');
 const [search,setSearch]=useState('');
 const [status,setStatus]=useState('');
 const results=useMemo(()=>{
   const tokens=search.trim().toLowerCase().split(/\s+/).filter(Boolean);
   if (!tokens.length) return [];
   const today = new Date();
   const date = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
   return allLogs.filter(e=>e.date < date && tokens.every(t=>`${e.foodName || ''} ${e.brand || ''}`.toLowerCase().includes(t))).sort((a,b)=>b.date.localeCompare(a.date) || b.hour-a.hour);
 },[allLogs,search]);
 const currentMeal=savedMeals.find(m=>m.id===editingMealId);
 const saveMeal=(update:boolean)=>{
   const title = update ? (currentMeal?.name || name.trim()) : name.trim();
   if (!title || !plate.length) {setStatus('Enter a meal name and add at least one food.');return;}
   onSaveMeal({id:update && currentMeal ? currentMeal.id : `saved-meal-${uid()}`,name:title,items:plate.map(e=>cloneEntry(e,e.date,e.hour))});
   setName(''); setEditingMealId(null);setStatus(update?'Meal updated. The plate has not been logged yet.':'Meal saved. The plate has not been logged yet.');
 };
 if (mode==='plate') return <div className="space-y-3">
   <h3 className="text-sm font-semibold">My Plate ({plate.length})</h3><p className="text-xs text-slate-400">Add foods from Search, Barcode or Recipes. Edit portions here; each item will be logged separately on {selectedDate}.</p>
   {plate.length===0 ? <p className="text-xs text-slate-400">Your plate is empty.</p> : plate.map(e=><div key={e.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
    <div className="text-sm text-slate-100">{e.foodName}</div><div className="text-xs text-slate-400">{Number(e.grams.toFixed(2))} g · {Number(e.calories.toFixed(1))} kcal · {Number(e.protein.toFixed(1))} P / {Number(e.fat.toFixed(1))} F / {Number(e.carbs.toFixed(1))} C</div>
    {editId===e.id ? <form onSubmit={ev=>{ev.preventDefault();const n=Number(grams);if(!Number.isFinite(n)||n<=0||n>100000){setStatus('Enter an amount greater than zero and no more than 100,000 g.');return;}setPlate(prev=>prev.map(x=>x.id===e.id?resizeLogPortion(x,n):x));setEditId(null);setStatus('');}} className="flex flex-wrap items-end gap-2"><label className="text-xs text-slate-300">Amount (grams)<input aria-label={`Plate grams for ${e.foodName}`} type="number" step="any" min="0.001" value={grams} onChange={ev=>setGrams(ev.target.value)} className="block w-28 rounded-lg bg-slate-900 border border-slate-700 px-2 py-1" /></label><button className={btn} type="submit">Apply</button><button className={btn} type="button" onClick={()=>setEditId(null)}>Cancel</button></form> : <div className="flex gap-2"><button type="button" disabled={!Number.isFinite(e.grams)||e.grams<=0} className={`${btn} disabled:opacity-40`} onClick={()=>{setEditId(e.id);setGrams(String(e.grams));}}>Edit amount</button><button type="button" className={btn} onClick={()=>setPlate(prev=>prev.filter(x=>x.id!==e.id))}>Remove</button></div>}
   </div>)}
   {plate.length>0 && <><div className="text-xs text-slate-300">Total: {Math.round(plate.reduce((s,e)=>s+e.calories,0))} kcal</div><label className="block text-xs text-slate-300">Save this plate as a reusable meal<input aria-label="Meal name" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Usual breakfast" className="block w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 mt-1 text-sm" /></label><div className="flex flex-wrap gap-2"><button type="button" className={btn} onClick={()=>saveMeal(false)}>Save New Meal</button>{currentMeal && <button type="button" className={btn} onClick={()=>saveMeal(true)}>Update {currentMeal.name}</button>}</div><button type="button" onClick={()=>{onLogEntries(plate.map(e=>cloneEntry(e,selectedDate,hour)));setPlate([]);onClose();}} className="w-full rounded-xl bg-emerald-500 px-3 py-3 text-slate-950 text-sm font-semibold">Log All {plate.length} Foods</button></>}
   <button type="button" className={btn} onClick={onOpenSearch}>Add More Foods</button>{status&&<p role="status" className="text-xs text-emerald-300">{status}</p>}
 </div>;
 if (mode==='meals') return <div className="space-y-3"><h3 className="text-sm font-semibold">Saved Meals</h3><p className="text-xs text-slate-400">Load a meal onto your plate to adjust it or log its foods separately. Meals stay on this device.</p>{savedMeals.length===0 && <p className="text-xs text-slate-400">No saved meals yet. Build a plate and choose Save New Meal.</p>}{savedMeals.map(m=><div key={m.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2"><div className="text-sm font-semibold">{m.name}</div><p className="text-xs text-slate-400">{m.items.map(e=>e.foodName).join(', ')}</p><div className="flex gap-2"><button type="button" className={btn} onClick={()=>{if(plate.length && !window.confirm('Replace the current plate with this saved meal?'))return; setPlate(m.items.map(e=>cloneEntry(e,selectedDate,hour)));setEditingMealId(m.id);setStatus('');onOpenPlate();}}>Load to Plate</button><button type="button" className={btn} onClick={()=>{if(window.confirm(`Delete saved meal “${m.name}”?`)){onDeleteMeal(m.id);if(editingMealId===m.id)setEditingMealId(null);}}}>Delete</button></div></div>)}</div>;
 return <div className="space-y-3"><h3 className="text-sm font-semibold">Search Food History</h3><p className="text-xs text-slate-400">Search your past logged foods by name or brand. Copy an entry to today at the current hour.</p><input aria-label="Search food history" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search past foods…" className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />{status&&<p role="status" className="text-xs text-emerald-300">{status}</p>}{search.trim() && results.length===0 && <p className="text-xs text-slate-400">No matching past foods found.</p>}{results.map(e=><div key={e.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1"><div className="text-sm font-medium">{e.foodName}</div><p className="text-xs text-slate-400">{e.brand ? `${e.brand} · ` : ''}{e.date} · {e.hour}:00 · {e.grams} g · {e.calories} kcal</p><button type="button" className={btn} onClick={()=>{const copy=copyLogToCurrentTime(e);onLogEntries([copy]);setStatus(`Copied ${e.foodName} to ${copy.date} at ${copy.hour}:00. Each tap creates a copy.`);}}>Copy to Today</button></div>)}</div>;
};
