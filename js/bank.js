import { mountAdmissionControls } from './components/admission-controls.js';
import { DEFAULT_ADMISSIONS, assignQuestions, isStudyQuestion, validateAdmissionConfig } from './services/admissions.js';
import { SUBJECTS, importQuestions, exportQuestions, MAX_IMPORT_BYTES, normalize } from './services/questions.js';
import { mountQuestionFilters, questionMetadata, questionLanguage, questionParts } from './components/question-filters.js';
import { all, saveSetting } from './services/db.js';
import { BANK_NOTICES } from './services/bank-notices.js';
import { SUBJECT_NOTICES } from './services/subject-notices.js';
import { STUDY_NOTICES } from './services/study-notices.js';
import { questionExportParts } from './services/question-export.js';
import { COLLECTIONS, COLLECTION_GROUPS } from './components/bank-collections.js';
import { escapeHTML as e, emptyState } from './components/ui.js';
import { digits, errorText, groupValue, label, number } from './services/i18n.js';

export function downloadJSON(value, filename, compact = false) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, compact ? undefined : 2)], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function bankPreview(text) {
  const {prompt} = questionParts(text);
  return prompt.length > 240 ? prompt.slice(0,237) + '…' : prompt;
}
export function mountBank(container, initialQuestions, admissions = DEFAULT_ADMISSIONS) {
  let questions = initialQuestions.filter(isStudyQuestion);
  let savedCount = initialQuestions.length;
  const reloadQuestions = async () => {
    const saved = await all('questions');
    savedCount = saved.length;
    questions = saved.filter(isStudyQuestion);
  };
  container.innerHTML = `
    <section class="panel p-4" aria-labelledby="bank-collections-title">
      <div class="section-heading">
        <div>
          <h2 id="bank-collections-title">প্রশ্নের সংগ্রহ</h2>
          <p>সংগ্রহগুলো নিজে থেকেই লোড হয়। কোনোটি খুলে অনুশীলন করুন বা পরীক্ষা বানান।</p>
        </div>
        <div class="button-row">
          <button type="button" class="btn btn-outline-primary" id="bank-jump-to-saved">সেভ করা প্রশ্ন দেখুন</button>
          <button type="button" class="text-link" id="bank-jump-to-import">JSON ইমপোর্ট করুন</button>
        </div>
      </div>
      <div class="bank-collection-toolbar">
        <div>
          <label class="form-label" for="bank-pack-group">সংগ্রহের ধরন</label>
          <select class="form-select" id="bank-pack-group">
            <option value="">সব ধরন</option>${Object.entries(COLLECTION_GROUPS).map(([id, title]) => `<option value="${id}">${e(title)}</option>`).join('')}
          </select>
        </div>
        <p class="muted" id="bank-library-count"></p>
      </div>
      <p class="import-status mt-3 mb-0" id="import-status" role="status"></p>
      <button class="btn btn-outline-primary mt-3" id="import-report" type="button" hidden>ইমপোর্ট রিপোর্ট ডাউনলোড করুন</button>
      <div class="collection-grid">
        ${COLLECTIONS.map(({id, group, title, count, note, collection}) => `
          <article class="collection-card" data-pack-group="${group}">
            <p class="collection-category">${e(COLLECTION_GROUPS[group])}</p>
            <h3>${e(title)}</h3>
            <p class="collection-note">${e(note)}</p>
            <p class="collection-count"><strong>${number(count)}</strong>টি প্রশ্ন <span data-pack-saved="${id}"></span></p>
            <div class="button-row">
              <button class="btn btn-outline-primary" type="button" id="${id}" data-load-collection>সংগ্রহ লোড করুন</button>
              ${collection ? `<button class="text-link" type="button" data-browse-collection="${e(collection)}" hidden>দেখুন</button>` : ''}
            </div>
          </article>
        `).join('')}
      </div>
      <p class="collection-docs small muted">
        <a href="QUESTION_SOURCES.md" download>সূত্র ও যাচাইয়ের বিবরণ (ইংরেজি)</a> ·
        <a href="SUBJECT_COVERAGE.md" download>কোন বিষয়ে কত প্রশ্ন (ইংরেজি)</a> ·
        <a href="THIRD_PARTY_NOTICES.md" download>ব্যবহারের শর্ত (ইংরেজি)</a>
      </p>
    </section>
    <section class="panel p-4 mt-4" aria-labelledby="bank-saved-title">
      <div class="section-heading">
        <h2 id="bank-saved-title" tabindex="-1">সেভ করা প্রশ্ন</h2>
        <button class="btn btn-outline-primary" id="export-bank">প্রশ্নব্যাংক এক্সপোর্ট করুন</button>
      </div>
      <div id="bank-targets" class="mb-3"></div>
      <div class="form-grid">
        <div>
          <label for="bank-search" class="form-label">প্রশ্ন খুঁজুন</label>
          <input class="form-control" id="bank-search" type="search" placeholder="প্রশ্ন, বিষয়বস্তু বা সূত্র">
        </div>
        <div>
          <label for="bank-subject" class="form-label">বিষয়</label>
          <select class="form-select" id="bank-subject"><option value="">সব বিষয়</option>${SUBJECTS.map(subject => `<option value="${e(subject)}">${e(label(subject))}</option>`).join('')}</select>
        </div>
        <div>
          <label for="bank-difficulty" class="form-label">কঠিনতার মাত্রা</label>
          <select class="form-select" id="bank-difficulty"><option value="">সব মাত্রা</option><option value="easy">সহজ</option><option value="medium">মাঝারি</option><option value="hard">কঠিন</option></select>
        </div>
      </div>
      <div id="bank-filters"></div>
      <p class="muted mt-3 mb-2" id="bank-count"></p>
      <div class="button-row mb-3" id="bank-collection-actions" hidden>
        <a class="btn btn-outline-primary" id="bank-practice-collection">এই সংগ্রহ অনুশীলন করুন</a>
        <a class="btn btn-primary" id="bank-test-collection">পরীক্ষা বানান</a>
      </div>
      <div id="bank-list"></div>
      <button class="btn btn-outline-primary mt-3" id="bank-more" hidden>আরও প্রশ্ন দেখুন</button>
    </section>
    <section class="panel p-4 mt-4">
      <h2 id="bank-import-title" tabindex="-1">নিজের প্রশ্ন যোগ করুন</h2>
      <form id="import-form" class="mt-3">
        <label class="form-label" for="question-file">প্রশ্নের JSON ফাইল (সর্বোচ্চ ২০ MB / ১০,০০০টি প্রশ্ন)</label>
        <input class="form-control" type="file" accept=".json,application/json" id="question-file" required>
        <div class="button-row mt-3">
          <button class="btn btn-primary" type="submit">যাচাই করে ইমপোর্ট করুন</button>
          <a href="data/sample-questions.json" download class="text-link">ফাইলের নমুনা ডাউনলোড করুন</a>
        </div>
        <p class="import-status small mt-3 mb-0" id="file-import-status" aria-hidden="true"></p>
      </form>
      <details class="mt-3">
        <summary>প্রশ্নের ফরম্যাট ও একই প্রশ্নের নিয়ম</summary>
        <p class="muted mt-2">UTF-8 JSON array অথবা questions array-সহ একটি object ইমপোর্ট করুন। প্রতিটি প্রশ্নে চারটি আলাদা অপশন লাগবে, আর সঠিক উত্তর ০ থেকে ৩ দিয়ে লিখতে হবে (প্রথম অপশন ০)। ভুল ফাইল সেভ হয় না। একই প্রশ্ন আগে থেকে থাকলে তাতে ভর্তি পরীক্ষা ও সূত্রের সংযোগ যোগ হতে পারে। আগের প্রশ্ন, উত্তর ও অগ্রগতি একই থাকে।</p>
        <a href="QUESTION_BANK.md" download class="text-link">ফরম্যাটের পূর্ণ নির্দেশিকা ডাউনলোড করুন (ইংরেজি)</a>
      </details>
    </section>`;
  const status = container.querySelector('#import-status');
  container.querySelector('#export-bank').closest('.section-heading').insertAdjacentHTML('afterend','<div id="bank-export-parts" class="button-row mt-3" hidden></div>');
  container.insertAdjacentHTML('beforeend', `<section class="panel p-4 mt-4"><h2>ভর্তি পরীক্ষার সঙ্গে প্রশ্ন যুক্ত করুন</h2><p class="muted">উপরের তালিকা থেকে টিক দিয়ে প্রশ্ন বেছে নিন। এতে প্রশ্নের কপি তৈরি হয় না, বিগত বছরের সূত্রও বদলায় না।</p><p id="reuse-count">০টি বেছে নেওয়া হয়েছে</p><div class="form-grid"><div><label for="reuse-target" class="form-label">ভর্তি পরীক্ষা</label><select id="reuse-target" class="form-select">${admissions.targets.map(target => `<option value="${e(target.id)}">${e(label(target.name))}</option>`).join('')}</select></div><div><label for="reuse-unit" class="form-label">ইউনিট (ঐচ্ছিক, সঠিক নাম লিখুন)</label><input id="reuse-unit" class="form-control" maxlength="200"></div><div><label for="reuse-group" class="form-label">শাখা</label><input id="reuse-group" class="form-control" maxlength="200" value="${label('Humanities')}"></div></div><div class="button-row mt-3"><button class="btn btn-outline-primary" id="reuse-questions">বাছাই করা প্রশ্ন যুক্ত করুন</button><button class="btn btn-outline-primary" id="common-questions">সাধারণ প্রস্তুতি হিসেবে চিহ্নিত করুন</button></div><p class="form-text" id="reuse-status" role="status"></p><details class="mt-3"><summary>বিশ্ববিদ্যালয়, ইউনিট ও পরীক্ষার ধরন ঠিক করুন</summary><p class="muted mt-2">কনফিগারেশন এক্সপোর্ট করে <a href="ADMISSION_TARGETS.md" download>নির্দেশিকা (ইংরেজি)</a> দেখে সম্পাদনা করুন, তারপর এখানে ইমপোর্ট করুন। কোনো অফিসিয়াল নিয়ম আগে থেকে দেওয়া নেই। আগের target ID বদলাবেন না, তাহলে প্রশ্নের সংযোগ ঠিক থাকবে। চলমান ও শেষ হওয়া পরীক্ষার নিয়ম বদলায় না।</p><button id="export-admissions" class="btn btn-outline-primary">কনফিগারেশন এক্সপোর্ট করুন</button><label class="form-label mt-3" for="admissions-file">কনফিগারেশনের JSON ফাইল (সর্বোচ্চ ১ MB)</label><input class="form-control" id="admissions-file" type="file" accept=".json,application/json"><button id="import-admissions" class="btn btn-outline-primary mt-3">যাচাই করে সেভ করুন</button><p class="form-text" id="admissions-status" role="status"></p></details></section>`);
  let limit = 50;
  const selected = new Set();
  let targets = mountAdmissionControls(container.querySelector('#bank-targets'),questions,admissions,'bank',() => { limit = 50; render(); });
  let report;
  let importing = false;
  const reportButton = container.querySelector('#import-report');
  reportButton.addEventListener('click', () => downloadJSON(report, 'admission-companion-import-report.json'));
  const filters = mountQuestionFilters(container.querySelector('#bank-filters'), questions, {prefix:'bank', omit:['difficulty'], onChange:() => { limit = 50; render(); }});
  const savedTitle = container.querySelector('#bank-saved-title');
  const collectionControl = container.querySelector('#bank-collection');
  const collectionGroup = container.querySelector('#bank-pack-group');
  const collectionCards = container.querySelectorAll('[data-pack-group]');
  const browseButtons = [...container.querySelectorAll('[data-browse-collection]')];
  const bundledCount = COLLECTIONS.reduce((total, pack) => total + pack.count, 0);
  const showSaved = () => { savedTitle.scrollIntoView({block:'start'}); savedTitle.focus({preventScroll:true}); };
  container.querySelector('#bank-jump-to-saved').addEventListener('click', showSaved);
  container.querySelector('#bank-jump-to-import').addEventListener('click', () => {
    const title = container.querySelector('#bank-import-title');
    title.scrollIntoView({block:'start'});
    title.focus({preventScroll:true});
  });
  collectionGroup.addEventListener('change', () => {
    for (const card of collectionCards) card.hidden = Boolean(collectionGroup.value && collectionGroup.value !== card.dataset.packGroup);
  });
  for (const button of browseButtons) button.addEventListener('click', () => {
    targets.reset();
    filters.reset();
    for (const id of ['bank-search','bank-subject','bank-difficulty']) container.querySelector('#' + id).value = '';
    filters.update(questions);
    collectionControl.value = button.dataset.browseCollection;
    limit = 50;
    render();
    showSaved();
  });
  const renderLibrary = () => {
    const saved = new Map();
    for (const question of questions) saved.set(question.collection, (saved.get(question.collection) || 0) + 1);
    const archived = savedCount - questions.length;
    container.querySelector('#bank-library-count').textContent = `পড়ার জন্য প্রস্তুত ${number(questions.length)}টি · অ্যাপের সঙ্গে দেওয়া ${number(bundledCount)}টি${archived ? ` · এক্সপোর্ট ও ব্যাকআপে পুরোনো ${number(archived)}টি` : ''}`;
    for (const {id, collection, count:bundled} of COLLECTIONS) {
      const count = saved.get(collection);
      container.querySelector(`[data-pack-saved="${id}"]`).textContent = count ? ` · ${number(count)}টি সেভ আছে` : '';
      container.querySelector('#' + id).hidden = count >= bundled;
    }
    for (const button of browseButtons) button.hidden = !saved.has(button.dataset.browseCollection);
  };
  const render = () => {
    const search = normalize(container.querySelector('#bank-search').value);
    const subject = container.querySelector('#bank-subject').value;
    const difficulty = container.querySelector('#bank-difficulty').value;
    const filtered = filters.filter(targets.filter(questions)).filter(question => (!subject || question.subject === subject) && (!difficulty || question.difficulty === difficulty) && (!search || normalize([question.question,question.collection,question.chapter,question.topic,question.university,question.admissionUnit,String(question.examYear || ''),question.source,...(question.admissionTargets || []).flatMap(link => [link.targetId,link.unit,link.group]),...(question.previousYears || []).flatMap(link => [link.targetId,link.unit,link.group,link.examYear,link.source])].join(' ')).includes(search)));
    const collection = collectionControl.value;
    const actions = container.querySelector('#bank-collection-actions');
    actions.hidden = !collection;
    const query = new URLSearchParams({collection});
    actions.querySelector('#bank-practice-collection').href = '#/practice?' + query;
    actions.querySelector('#bank-test-collection').href = '#/examinations?' + query;
    container.querySelector('#reuse-count').textContent = `${number(selected.size)}টি বেছে নেওয়া হয়েছে`;
    container.querySelector('#bank-count').textContent = `মিলেছে ${number(filtered.length)}টি · পড়ার জন্য আছে মোট ${number(questions.length)}টি প্রশ্ন।`;
    container.querySelector('#export-bank').disabled = savedCount === 0;
    container.querySelector('#bank-more').hidden = filtered.length <= limit;
    container.querySelector('#bank-list').innerHTML = filtered.length ? filtered.slice(0,limit).map(question => `<details class="bank-question"><summary><input type="checkbox" class="me-2" data-select-question="${e(question.id)}" aria-label="ভর্তি পরীক্ষার সঙ্গে যুক্ত করতে প্রশ্নটি বেছে নিন" ${selected.has(question.id) ? 'checked' : ''}><span class="pill">${e(label(question.subject))}</span> <span lang="${questionLanguage(question)}">${e(bankPreview(question.question))}</span> ${question.isSample ? '<small class="muted">· নমুনা প্রশ্ন</small>' : ''}</summary>${(question.question.length > 240 || questionParts(question.question).passage) ? `<p class="question-text mt-3" lang="${questionLanguage(question)}">${e(question.question)}</p>` : ''}<p class="muted mt-3">${questionMetadata(question)}</p><ol type="A" lang="${questionLanguage(question)}">${question.options.map((option,index) => `<li>${e(option)} ${index === question.correctAnswer ? '✓' : ''}</li>`).join('')}</ol><p class="question-explanation" lang="${questionLanguage(question)}">${e(question.explanation)}</p></details>`).join('') : emptyState(questions.length ? 'কোনো প্রশ্ন মেলেনি' : 'প্রশ্নব্যাংক খালি', questions.length ? 'সব ভর্তি পরীক্ষা বেছে নিন অথবা ফিল্টার বদলান। নিচের অংশ থেকে প্রশ্নকে ভর্তি পরীক্ষার সঙ্গে যুক্ত করতে পারবেন।' : 'একটি সংগ্রহ লোড করুন অথবা JSON ফাইল ইমপোর্ট করুন।', 'book');
  };
  const runImport = async (load, button) => {
    if (importing) return;
    importing = true;
    const buttons = container.querySelectorAll('#import-form button, [data-load-collection]');
    const originalLabel = button.textContent;
    const localStatus = button.closest('.collection-card')?.querySelector('[data-pack-saved]') || container.querySelector('#file-import-status');
    const setStatus = message => {
      status.textContent = message;
      if (!button.closest('.collection-card')) localStatus.textContent = message;
    };
    buttons.forEach(button => { button.disabled = true; });
    button.textContent = 'লোড হচ্ছে…';
    reportButton.hidden = true;
    report = null;
    setStatus('যাচাই ও সেভ করা হচ্ছে…');
    try {
      const result = await importQuestions(await load(), progress => { setStatus(`${progress.phase === 'validation' ? 'যাচাই করা হচ্ছে' : 'সেভ করা হচ্ছে'}… ${number(progress.completed)} / ${number(progress.total)}টি প্রশ্ন।`); });
      setStatus(`${number(result.imported)}টি প্রশ্ন ইমপোর্ট হয়ে এই ডিভাইসে সেভ হয়েছে। একই প্রশ্ন বলে বাদ গেছে ${number(result.duplicates)}টি (ফাইলের ভেতরে ${number(result.inFile)}টি, আগে সেভ করা ${number(result.existing)}টি)। এর মধ্যে ${number(result.conflicts)}টির অপশন, উত্তর বা ব্যাখ্যা আলাদা। আগের ${number(result.reused)}টি প্রশ্নে ভর্তি পরীক্ষা বা সূত্রের সংযোগ যোগ হয়েছে।`);
      report = result;
      reportButton.hidden = result.duplicates === 0;
      await reloadQuestions();
      container.querySelector('#bank-export-parts').hidden = true;
      targets.update(questions);
      filters.update(questions.filter(question => !container.querySelector('#bank-subject').value || question.subject === container.querySelector('#bank-subject').value));
      renderLibrary();
      render();
    } catch (error) {
      setStatus(error instanceof SyntaxError ? 'JSON সঠিক নয়। কমা, উদ্ধৃতিচিহ্ন ও বন্ধনী দেখে নিন। কিছুই ইমপোর্ট হয়নি।' : errorText(error));
      if (button.closest('.collection-card')) localStatus.textContent = ' · লোড হয়নি। উপরের বার্তাটি দেখুন।';
      if (error.issues) { report = {imported:0, errors:error.issues}; reportButton.hidden = false; }
    } finally {
      importing = false;
      button.textContent = originalLabel;
      buttons.forEach(button => { button.disabled = false; });
    }
  };
  container.querySelector('#import-form').addEventListener('submit', event => {
    event.preventDefault();
    runImport(async () => {
      const file = container.querySelector('#question-file').files[0];
      if (!file) throw new Error('আগে একটি JSON ফাইল বেছে নিন।');
      if (file.size > MAX_IMPORT_BYTES) throw new Error('ফাইলটি ২০ MB-এর বেশি। ছোট ছোট ফাইলে ভাগ করুন। কিছুই ইমপোর্ট হয়নি।');
      return JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
    }, event.submitter || event.currentTarget.querySelector('[type="submit"]'));
  });
  for (const {id, file} of COLLECTIONS) {
    const button = container.querySelector('#' + id);
    button.addEventListener('click', () => runImport(async () => {
      const response = await fetch(`data/${file}.json`);
      if (!response.ok) throw new Error('সংগ্রহটি লোড করা যায়নি। ইন্টারনেট চালু করে আবার চেষ্টা করুন।');
      return response.json();
    }, button));
  }
  container.querySelector('#export-bank').addEventListener('click', async () => {
    try {
      const questions = await exportQuestions();
      const licensed = questions.some(question => /^(WordNet|Countries|SciQ|GSM8K|OpenStax|BLUCK|Belebele|SOMAJGYAAN) —/.test(question.collection || ''));
      const notices = licensed ? {...BANK_NOTICES, ...SUBJECT_NOTICES, ...STUDY_NOTICES} : undefined;
      const parts = questionExportParts(questions,notices);
      const choices = container.querySelector('#bank-export-parts');
      choices.hidden = true;
      if (parts.length <= 1) downloadJSON(licensed ? parts[0] : questions, 'admission-companion-questions.json', true);
      else {
        choices.replaceChildren(); choices.hidden = false;
        for (const [index,part] of parts.entries()) {
          const button = document.createElement('button');
          button.className = 'btn btn-outline-primary';
          button.textContent = `অংশ ${digits(index+1)} / ${digits(parts.length)} ডাউনলোড করুন (${number(part.questions.length)}টি প্রশ্ন)`;
          button.onclick = () => downloadJSON(part,`admission-companion-questions-part-${index+1}-of-${parts.length}.json`,true);
          choices.append(button);
        }
        status.textContent = `আপনার প্রশ্নব্যাংক ${digits(parts.length)}টি ফাইলে ভাগ করা হয়েছে। নিচের সব অংশ ডাউনলোড করুন। প্রতিটি ফাইল ২০ MB ও ১০,০০০ প্রশ্নের সীমার মধ্যে, আর সূত্রের বিবরণও সঙ্গে আছে।`;
      }
    }
    catch (error) { status.textContent = errorText(error); }
  });
  for (const id of ['bank-search','bank-subject','bank-difficulty']) container.querySelector('#' + id).addEventListener('input', () => { limit = 50; if (id === 'bank-subject') filters.update(questions.filter(question => !container.querySelector('#bank-subject').value || question.subject === container.querySelector('#bank-subject').value)); render(); });
  container.querySelector('#bank-list').addEventListener('change', event => {
    const checkbox = event.target.closest('[data-select-question]');
    if (!checkbox) return;
    if (checkbox.checked) selected.add(checkbox.dataset.selectQuestion); else selected.delete(checkbox.dataset.selectQuestion);
    container.querySelector('#reuse-count').textContent = `${number(selected.size)}টি বেছে নেওয়া হয়েছে`;
  });
  for (const [id,common] of [['reuse-questions',false],['common-questions',true]]) container.querySelector('#'+id).addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      if (!selected.size) throw new Error('উপর থেকে অন্তত একটি প্রশ্ন বেছে নিন।');
      await assignQuestions([...selected], common ? null : {targetId:container.querySelector('#reuse-target').value,unit:container.querySelector('#reuse-unit').value.trim(),group:groupValue(container.querySelector('#reuse-group').value.trim())},common);
      await reloadQuestions(); targets.update(questions);
      container.querySelector('#reuse-status').textContent = `${number(selected.size)}টি প্রশ্ন ${common ? 'সাধারণ প্রস্তুতি হিসেবে চিহ্নিত' : 'ভর্তি পরীক্ষার সঙ্গে যুক্ত'} হয়েছে। প্রশ্নের কপি তৈরি হয়নি, বিগত বছরের তথ্যও বদলায়নি।`;
      selected.clear(); render();
    } catch (error) { container.querySelector('#reuse-status').textContent = errorText(error); }
    finally { button.disabled = false; }
  });
  container.querySelector('#export-admissions').onclick = () => downloadJSON(admissions,'admission-targets.json');
  container.querySelector('#import-admissions').onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const file = container.querySelector('#admissions-file').files[0];
      if (!file || file.size > 1024*1024) throw new Error('সর্বোচ্চ ১ MB-এর একটি কনফিগারেশন JSON ফাইল বেছে নিন।');
      const config = validateAdmissionConfig(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
      // A configuration replacement cannot silently orphan existing custom target links.
      const previousIds = admissions.targets.map(target => target.id);
      if (!previousIds.every(id => config.targets.some(target => target.id === id))) throw new Error('আগের সব target ID রাখুন; নাম বদলাতে বা নতুন target যোগ করতে পারবেন।');
      await saveSetting('admissionConfig',config);
      admissions = config;
      targets = mountAdmissionControls(container.querySelector('#bank-targets'),questions,admissions,'bank',() => { limit=50; render(); });
      container.querySelector('#reuse-target').innerHTML = admissions.targets.map(target => `<option value="${e(target.id)}">${e(label(target.name))}</option>`).join('');
      render();
      container.querySelector('#admissions-status').textContent = 'কনফিগারেশন এই ডিভাইসে সেভ হয়েছে। নতুন ধরনগুলো পরীক্ষা পাতায় পাবেন।';
    } catch (error) { container.querySelector('#admissions-status').textContent = `কনফিগারেশন সেভ হয়নি: ${errorText(error)}`; }
    finally { button.disabled = false; }
  };
  container.querySelector('#bank-more').addEventListener('click', () => { limit += 50; render(); });
  renderLibrary();
  render();
}
