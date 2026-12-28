import { scoreExam } from './exams.js';

const DB_NAME = 'admission-companion';
const STORES = ['questions', 'history', 'bookmarks', 'exams', 'progress', 'settings'];
let connection;

export function openDB() {
  if (connection) return connection;
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => { request.result.close(); connection = null; };
      resolve(request.result);
    };
    request.onerror = () => { connection = null; reject(request.error); };
    request.onblocked = () => { connection = null; reject(new Error('ডেটাবেজ হালনাগাদ করতে Admission Companion-এর অন্য ট্যাবগুলো বন্ধ করে পাতাটি আবার লোড করুন।')); };
  });
  return connection;
}

// Resolve only after commit, so the UI never reports unsaved changes as saved.
export async function transact(stores, mode, work) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let value;
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error || new Error('তথ্য সেভ করা যায়নি।'));
    tx.onabort = () => reject(tx.error || new Error('তথ্য সেভ করার কাজটি বাতিল হয়েছে।'));
    try { value = work(tx); } catch (error) { tx.abort(); reject(error); }
  });
}
export async function all(store) {
  let result;
  await transact([store], 'readonly', tx => { const request = tx.objectStore(store).getAll(); request.onsuccess = () => { result = request.result; }; });
  return result;
}
export async function get(store, id) {
  let result;
  await transact([store], 'readonly', tx => { const request = tx.objectStore(store).get(id); request.onsuccess = () => { result = request.result; }; });
  return result;
}
export const put = (store, value) => transact([store], 'readwrite', tx => tx.objectStore(store).put(value));
export const remove = (store, id) => transact([store], 'readwrite', tx => tx.objectStore(store).delete(id));
export async function setting(id, fallback) { return (await get('settings', id))?.value ?? fallback; }
export const saveSetting = (id, value) => put('settings', { id, value });

function recordInTransaction(tx, attempt) {
  tx.objectStore('history').add(attempt);
  const store = tx.objectStore('progress');
  const request = store.get(attempt.questionId);
  request.onsuccess = () => {
    const previous = request.result || { id: attempt.questionId, attempts: 0, correct: 0, mistakes: 0 };
    store.put({ ...previous, subject: attempt.subject, attempts: previous.attempts + 1,
      correct: previous.correct + Number(attempt.correct), mistakes: previous.mistakes + Number(!attempt.correct),
      needsReview: !attempt.correct, lastAttempt: attempt.createdAt });
  };
}
export const saveAttempt = attempt => transact(['history', 'progress'], 'readwrite', tx => recordInTransaction(tx, attempt));

export async function startExam(exam) {
  let id;
  await transact(['settings', 'exams'], 'readwrite', tx => {
    const settings = tx.objectStore('settings');
    const start = () => {
      settings.put({ id:'activeExam', value:exam });
      id = exam.id;
    };
    const request = settings.get('activeExam');
    request.onsuccess = () => {
      const saved = request.result?.value;
      if (!saved) { start(); return; }
      const completed = tx.objectStore('exams').get(saved.id);
      completed.onsuccess = () => {
        if (completed.result) start();
        else id = saved.id;
      };
    };
  });
  return id;
}

export async function saveExamStep(id, index, answer, flagged) {
  const selectedAt = Date.now();
  let saved;
  await transact(['settings'], 'readwrite', tx => {
    const store = tx.objectStore('settings');
    const request = store.get('activeExam');
    request.onsuccess = () => {
      const active = request.result?.value;
      if (active?.id !== id) return;
      saved = active;
      if (selectedAt >= active.deadline) return;
      active.index = index;
      if (answer !== undefined) active.answers[index] = answer;
      if (flagged !== undefined) {
        active.flags ||= Array(active.questions.length).fill(false);
        active.flags[index] = flagged;
      }
      store.put({ id:'activeExam', value:active });
    };
  });
  return saved;
}

export async function finishExam(id) {
  const submittedAt = Date.now();
  let result;
  // Score the latest saved answers in the same transaction as submission.
  await transact(['exams', 'history', 'progress', 'settings'], 'readwrite', tx => {
    const exams = tx.objectStore('exams');
    const request = exams.get(id);
    request.onsuccess = () => {
      if (request.result) { result = request.result; return; }
      const settings = tx.objectStore('settings');
      const active = settings.get('activeExam');
      active.onsuccess = () => {
        const exam = active.result?.value;
        if (exam?.id !== id) return;
        result = scoreExam(exam);
        if (submittedAt >= exam.deadline) result.expired = true;
        exams.add(result);
        result.questions.forEach((question, index) => {
          const selected = result.answers[index];
          if (selected === null) return;
          recordInTransaction(tx, {
            id:`${id}:${question.id}`, questionId:question.id, subject:question.subject, questionText:question.question,
            selected, correct:selected === question.correctAnswer, source:'exam', examId:id,
            createdAt:result.finishedAt, isSample:question.isSample,
          });
        });
        settings.delete('activeExam');
      };
    };
  });
  return result;
}
