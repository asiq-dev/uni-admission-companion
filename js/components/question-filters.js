import { escapeHTML as e } from './ui.js';
import { digits, label } from '../services/i18n.js';
import { isRetiredTarget } from '../services/admissions.js';

const FIELDS = [['collection','প্রশ্নের সংগ্রহ'], ['chapter','অধ্যায়'], ['topic','বিষয়বস্তু'], ['university','বিশ্ববিদ্যালয়'], ['admissionUnit','ভর্তি ইউনিট'], ['examYear','পরীক্ষার বছর'], ['difficulty','কঠিনতার মাত্রা'], ['language','ভাষা']];
// Chapter and topic names belong to the questions, so they stay as written.
const optionLabel = (field, value) => ['chapter','topic'].includes(field) ? value : field === 'examYear' ? digits(value) : label(value);

// Small shared controls keep bank browsing, practice and test selection consistent.
export function mountQuestionFilters(container, questions, {prefix, onChange, omit = []}) {
  const fields = FIELDS.filter(([key]) => !omit.includes(key));
  const controlHTML = ([key,title]) => `<div><label class="form-label" for="${prefix}-${key}">${title}</label><select class="form-select" id="${prefix}-${key}" data-field="${key}"></select></div>`;
  container.innerHTML = `${fields.some(([key])=>key==='collection') ? `<div class="mt-3">${controlHTML(FIELDS[0])}<p class="form-text">প্রতিটি সংগ্রহে মূল প্রশ্ন, উত্তর ও সূত্র একই থাকে। সংগ্রহ আগে প্রশ্নব্যাংকে লোড করুন; সেভ করা সংগ্রহ ইন্টারনেট ছাড়াই চলে।</p></div>` : ''}<details class="mt-3"><summary>অধ্যায়, বিষয়বস্তু, বিশ্ববিদ্যালয় ও অন্যান্য ফিল্টার</summary><div class="form-grid mt-3">${fields.filter(([key])=>key!=='collection').map(controlHTML).join('')}</div></details>`;
  const controls = [...container.querySelectorAll('select')];
  const update = pool => {
    for (const control of controls) {
      const selected = control.value;
      const values = [...new Set(pool.map(question => question[control.dataset.field]).filter(value => value !== '' && value != null).map(String))];
      values.sort((a,b) => control.dataset.field === 'examYear' ? Number(b) - Number(a) : a.localeCompare(b, 'bn'));
      control.innerHTML = `<option value="">সব</option>${values.map(value => `<option value="${e(value)}">${e(optionLabel(control.dataset.field, value))}</option>`).join('')}`;
      control.value = values.includes(selected) ? selected : '';
    }
  };
  for (const control of controls) control.addEventListener('change', onChange);
  update(questions);
  return {
    update,
    reset: () => { for (const control of controls) control.value = ''; },
    filter: pool => pool.filter(question => controls.every(control => !control.value || String(question[control.dataset.field] ?? '') === control.value)),
  };
}

export function questionMetadata(question) {
  const metadata = [question.collection ? `সংগ্রহ: ${label(question.collection)}` : '', question.chapter, question.topic, question.university, question.admissionUnit, question.examYear && digits(question.examYear), label(question.difficulty),
    question.source ? `সূত্র: ${question.source}` : 'সূত্র: উল্লেখ নেই',
    question.common ? 'সাধারণ প্রস্তুতি' : '',
    ...(question.admissionTargets || []).filter(link => !isRetiredTarget(link.targetId)).map(link => `প্রস্তুতি: ${link.targetId.toUpperCase()} ${link.unit || ''} ${label(link.group || '')}`),
    ...(question.previousYears || []).filter(link => !isRetiredTarget(link.targetId)).map(link => `বিগত বছরের প্রশ্ন: ${link.targetId.toUpperCase()} ${link.unit || ''} ${label(link.group || '')} ${digits(link.examYear)}; ${link.source}`),
  ].filter(Boolean).join(' · ');
  return metadata.split(/(https?:\/\/[^\s<>"']+)/g).map(part => /^https?:\/\//.test(part)
    ? `<a href="${e(part)}" target="_blank" rel="noopener noreferrer">${e(part)}</a>` : e(part)).join('');
}
export const questionLanguage = question => ['bn','en'].includes(question.language) ? question.language : '';

export function questionParts(text) {
  for (const divider of ['\n\nপ্রশ্ন: ', '\n\nQuestion: ']) {
    const split = text.lastIndexOf(divider);
    if (split > 0) return {passage:text.slice(0, split), prompt:text.slice(split + divider.length)};
  }
  return {passage:'', prompt:text};
}
