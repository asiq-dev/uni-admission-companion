import { COLLECTIONS } from '../components/bank-collections.js';
import { importQuestions } from './questions.js';

let ready = false;
let loading;

// Saves the bundled collections on first use, so a student can start without visiting Question bank.
// Existing questions, answers and bookmarks are never overwritten. A failed load is retried on the next page.
export async function loadBundledQuestions(saved) {
  if (ready) return false;
  const counts = new Map();
  for (const question of saved) counts.set(question.collection, (counts.get(question.collection) || 0) + 1);
  const missing = COLLECTIONS.filter(pack => (counts.get(pack.collection) || 0) < pack.count);
  if (!missing.length) { ready = true; return false; }
  loading ||= (async () => {
    const packs = await Promise.all(missing.map(async ({file}) => {
      const response = await fetch(`data/${file}.json`);
      if (!response.ok) throw new Error('Questions could not be loaded. Connect to the internet and reopen this page.');
      return (await response.json()).questions;
    }));
    const result = await importQuestions(packs.flat());
    ready = true;
    return result.imported > 0;
  })().finally(() => { loading = null; });
  return loading;
}

// A restored backup may hold fewer questions than the app includes.
export const recheckBundledQuestions = () => { ready = false; };
