import { validateQuestionLinks, cleanLinks, mergedLinks } from './admissions.js';
import { all, transact } from './db.js';
import { digits, number } from './i18n.js';
import { SUBJECTS } from './subjects.js';
export { SUBJECTS } from './subjects.js';
export const MAX_QUESTIONS = 10000;
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
const yieldToUI = () => new Promise(resolve => setTimeout(resolve, 0));
export const normalize = value => value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
const text = (value, max = 3000) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
export function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export async function validateQuestions(input, onProgress = () => {}) {
  const rows = Array.isArray(input) ? input : input?.questions;
  if (!Array.isArray(rows) || !rows.length || rows.length > MAX_QUESTIONS) throw new Error(`ফাইলে ১–${number(MAX_QUESTIONS)}টি প্রশ্নের একটি array (বা {"questions": [...]}) দিন। প্রশ্ন বেশি হলে একাধিক ফাইলে ভাগ করুন।`);
  const errors = [];
  const valid = [];
  for (const [index, row] of rows.entries()) {
    if (index % 100 === 0) { onProgress({phase:'validation', completed:index, total:rows.length}); await yieldToUI(); }
    const before = errors.length;
    const fail = message => errors.push(`প্রশ্ন ${digits(index + 1)}: ${message}`);
    if (!row || typeof row !== 'object' || Array.isArray(row)) { fail('একটি object হতে হবে।'); continue; }
    const subject = SUBJECTS.find(name => normalize(name) === normalize(String(row.subject ?? '')));
    if (!subject) fail('subject অ্যাপের বিষয়গুলোর একটি হতে হবে।');
    if (!text(row.question)) fail('question ফাঁকা রাখা যাবে না (সর্বোচ্চ ৩০০০ অক্ষর)।');
    if (!Array.isArray(row.options) || row.options.length !== 4 || !row.options.every(option => text(option, 1000)) || new Set(row.options.map(option => typeof option === 'string' ? normalize(option) : '')).size !== 4) fail('ঠিক চারটি আলাদা options দিন, কোনোটি ফাঁকা নয়।');
    if (!Number.isInteger(row.correctAnswer) || row.correctAnswer < 0 || row.correctAnswer > 3) fail('correctAnswer ০ থেকে ৩-এর মধ্যে পূর্ণসংখ্যা হতে হবে।');
    if (!text(row.explanation, 5000)) fail('explanation ফাঁকা রাখা যাবে না (সর্বোচ্চ ৫০০০ অক্ষর)।');
    for (const field of ['chapter', 'topic', 'university', 'admissionUnit', 'collection']) if (row[field] != null && (typeof row[field] !== 'string' || row[field].length > 200)) fail(`${field} লেখা হতে হবে (সর্বোচ্চ ২০০ অক্ষর)।`);
    if (row.source != null && (typeof row.source !== 'string' || row.source.length > 1000)) fail('source লেখা হতে হবে (সর্বোচ্চ ১০০০ অক্ষর)।');
    if (row.language != null && !['bn','en','mixed'].includes(row.language)) fail('language-এর মান bn, en, mixed বা null হতে হবে।');
    if (row.examYear != null && (!Number.isInteger(row.examYear) || row.examYear < 1900 || row.examYear > 2100)) fail('examYear null বা ১৯০০ থেকে ২১০০-এর মধ্যে পূর্ণসংখ্যা হতে হবে।');
    if (row.difficulty != null && !['easy','medium','hard'].includes(row.difficulty)) fail('difficulty-এর মান easy, medium বা hard হতে হবে।');
    if (row.isSample != null && typeof row.isSample !== 'boolean') fail('isSample-এর মান true বা false হতে হবে।');
    try { validateQuestionLinks(row); } catch (error) { fail(error.message); }
    if (errors.length !== before) continue;
    const fingerprint = normalize(subject) + '\n' + normalize(row.question);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fingerprint));
    const id = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    valid.push({ id, subject, collection:(row.collection || '').trim(), chapter: (row.chapter || '').trim(), topic: (row.topic || '').trim(), question: row.question.trim(),
      options: row.options.map(option => option.trim()), correctAnswer: row.correctAnswer, explanation: row.explanation.trim(),
      university: (row.university || '').trim(), admissionUnit: (row.admissionUnit || '').trim(), examYear: row.examYear ?? null,
      difficulty: row.difficulty || 'medium', source: (row.source || '').trim(), language: row.language ?? null, common:row.common === true, admissionTargets:cleanLinks(row.admissionTargets || []), previousYears:cleanLinks(row.previousYears || [],true), isSample: row.isSample === true });
  }
  onProgress({phase:'validation', completed:rows.length, total:rows.length});
  if (errors.length) {
    const error = new Error(`${errors.slice(0, 12).join('\n')}${errors.length > 12 ? `\n…আরও ${digits(errors.length - 12)}টি ভুল আছে। সব দেখতে ইমপোর্ট রিপোর্ট ডাউনলোড করুন।` : ''}\nকিছুই ইমপোর্ট হয়নি।`);
    error.issues = errors;
    throw error;
  }
  return valid;
}
const answerContent = row => JSON.stringify([row.options, row.correctAnswer, row.explanation]);
export async function importQuestions(input, onProgress = () => {}) {
  const rows = await validateQuestions(input, onProgress);
  let imported = 0;
  let duplicates = 0;
  let inFile = 0;
  let existing = 0;
  let conflicts = 0;
  const details = [];
  const seen = new Map();
  const reused = new Set();
  onProgress({phase:'saving', completed:0, total:rows.length});
  await transact(['questions'], 'readwrite', tx => {
    const store = tx.objectStore('questions');
    // Keep every read/write inside one live transaction. Never await inside it.
    const next = index => {
      if (index % 250 === 0 || index === rows.length) onProgress({phase:'saving', completed:index, total:rows.length});
      if (index >= rows.length) return;
      const row = rows[index];
      const first = seen.get(row.id);
      if (!first) seen.set(row.id, {index});
      const request = store.get(row.id);
      request.onsuccess = () => {
        if (!request.result) {
          const add = store.add(row);
          add.onsuccess = () => { imported++; next(index + 1); };
          return;
        }
        const original = request.result;
        duplicates++;
        if (first) inFile++; else existing++;
        const conflict = answerContent(original) !== answerContent(row);
        if (conflict) conflicts++;
        let updated = original;
        try { if (!conflict) updated = mergedLinks(original,row); }
        catch { tx.abort(); return; }
        const changed = JSON.stringify(updated) !== JSON.stringify(original);
        if (changed) reused.add(row.id);
        details.push({row:index + 1,kind:first ? 'within-file' : 'already-stored',...(first ? {firstRow:first.index + 1} : {}),conflict,reused:changed,
          message:`প্রশ্ন ${digits(index + 1)}: ${first ? `এই ফাইলের প্রশ্ন ${digits(first.index + 1)}-এর সঙ্গে মিলে যায়` : 'আগে থেকেই সেভ করা আছে'}; ${conflict ? 'অপশন, উত্তর বা ব্যাখ্যা আলাদা, তাই কিছু বদলানো হয়নি' : changed ? 'আগের প্রশ্নে প্রস্তুতি বা সূত্রের সংযোগ যোগ হয়েছে' : 'আগের প্রশ্ন ও তথ্য একই আছে'}।`});
        if (changed) { const put = store.put(updated); put.onsuccess = () => next(index + 1); }
        else next(index + 1);
      };
    };
    next(0);
  });
  return { imported, duplicates, inFile, existing, conflicts, reused:reused.size, details };
}
export async function exportQuestions() { return (await all('questions')).map(({id, ...question}) => question); }
