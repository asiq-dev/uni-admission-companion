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
          <h2 id="bank-collections-title">Question collections</h2>
          <p>Load a collection to use its questions offline.</p>
        </div>
        <div class="button-row">
          <button type="button" class="btn btn-outline-primary" id="bank-jump-to-saved">Browse saved questions</button>
          <button type="button" class="text-link" id="bank-jump-to-import">Import JSON</button>
        </div>
      </div>
      <div class="bank-collection-toolbar">
        <div>
          <label class="form-label" for="bank-pack-group">Collection group</label>
          <select class="form-select" id="bank-pack-group">
            <option value="">All groups</option>${Object.entries(COLLECTION_GROUPS).map(([id, label]) => `<option value="${id}">${e(label)}</option>`).join('')}
          </select>
        </div>
        <p class="muted" id="bank-library-count"></p>
      </div>
      <p class="import-status mt-3 mb-0" id="import-status" role="status"></p>
      <button class="btn btn-outline-primary mt-3" id="import-report" type="button" hidden>Download import report</button>
      <div class="collection-grid">
        ${COLLECTIONS.map(({id, group, title, count, note, collection}) => `
          <article class="collection-card" data-pack-group="${group}">
            <p class="collection-category">${e(COLLECTION_GROUPS[group])}</p>
            <h3>${e(title)}</h3>
            <p class="collection-note">${e(note)}</p>
            <p class="collection-count"><strong>${count.toLocaleString()}</strong> questions <span data-pack-saved="${id}"></span></p>
            <div class="button-row">
              <button class="btn btn-outline-primary" type="button" id="${id}" data-load-collection>Load collection</button>
              ${collection ? `<button class="text-link" type="button" data-browse-collection="${e(collection)}" hidden>Browse</button>` : ''}
            </div>
          </article>
        `).join('')}
      </div>
      <p class="collection-docs small muted">
        <a href="QUESTION_SOURCES.md" download>Source and verification guide</a> ·
        <a href="SUBJECT_COVERAGE.md" download>Subject coverage</a> ·
        <a href="THIRD_PARTY_NOTICES.md" download>Reuse notices</a>
      </p>
    </section>
    <section class="panel p-4 mt-4" aria-labelledby="bank-saved-title">
      <div class="section-heading">
        <h2 id="bank-saved-title" tabindex="-1">Saved questions</h2>
        <button class="btn btn-outline-primary" id="export-bank">Export bank JSON</button>
      </div>
      <div id="bank-targets" class="mb-3"></div>
      <div class="form-grid">
        <div>
          <label for="bank-search" class="form-label">Search questions</label>
          <input class="form-control" id="bank-search" type="search" placeholder="Question, topic, or source">
        </div>
        <div>
          <label for="bank-subject" class="form-label">Subject</label>
          <select class="form-select" id="bank-subject"><option value="">All subjects</option>${SUBJECTS.map(subject => `<option>${e(subject)}</option>`).join('')}</select>
        </div>
        <div>
          <label for="bank-difficulty" class="form-label">Difficulty</label>
          <select class="form-select" id="bank-difficulty"><option value="">All levels</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
        </div>
      </div>
      <div id="bank-filters"></div>
      <p class="muted mt-3 mb-2" id="bank-count"></p>
      <div class="button-row mb-3" id="bank-collection-actions" hidden>
        <a class="btn btn-outline-primary" id="bank-practice-collection">Practise collection</a>
        <a class="btn btn-primary" id="bank-test-collection">Create a test</a>
      </div>
      <div id="bank-list"></div>
      <button class="btn btn-outline-primary mt-3" id="bank-more" hidden>Show more questions</button>
    </section>
    <section class="panel p-4 mt-4">
      <h2 id="bank-import-title" tabindex="-1">Add your own questions</h2>
      <form id="import-form" class="mt-3">
        <label class="form-label" for="question-file">Question JSON file (up to 20 MB / 10,000 questions)</label>
        <input class="form-control" type="file" accept=".json,application/json" id="question-file" required>
        <div class="button-row mt-3">
          <button class="btn btn-primary" type="submit">Validate & import</button>
          <button class="btn btn-outline-primary" type="button" id="load-sample" data-load-collection>Load testing sample (16 questions)</button>
          <a href="data/sample-questions.json" download class="text-link">Download sample JSON</a>
        </div>
        <p class="import-status small mt-3 mb-0" id="file-import-status" aria-hidden="true"></p>
      </form>
      <details class="mt-3">
        <summary>Question format and duplicate rules</summary>
        <p class="muted mt-2">Import a UTF-8 JSON array or an object with a questions array. Each question needs four distinct options and a zero-based answer from 0 to 3. Invalid files are rejected before saving. Matching questions can gain admission and source links. Existing question text, answers and progress are preserved.</p>
        <a href="QUESTION_BANK.md" download class="text-link">Download the full format guide</a>
      </details>
    </section>`;
  const status = container.querySelector('#import-status');
  container.querySelector('#export-bank').closest('.section-heading').insertAdjacentHTML('afterend','<div id="bank-export-parts" class="button-row mt-3" hidden></div>');
  container.insertAdjacentHTML('beforeend', `<section class="panel p-4 mt-4"><h2>Reuse questions for admission targets</h2><p class="muted">Select questions using their checkboxes above. Add study links without duplicating content or changing previous-year sources.</p><p id="reuse-count">0 selected</p><div class="form-grid"><div><label for="reuse-target" class="form-label">Target</label><select id="reuse-target" class="form-select">${admissions.targets.map(target => `<option value="${e(target.id)}">${e(target.name)}</option>`).join('')}</select></div><div><label for="reuse-unit" class="form-label">Unit (optional, use verified names)</label><input id="reuse-unit" class="form-control" maxlength="200"></div><div><label for="reuse-group" class="form-label">Preparation group</label><input id="reuse-group" class="form-control" maxlength="200" value="Humanities"></div></div><div class="button-row mt-3"><button class="btn btn-outline-primary" id="reuse-questions">Link selected to target</button><button class="btn btn-outline-primary" id="common-questions">Mark selected as common preparation</button></div><p class="form-text" id="reuse-status" role="status"></p><details class="mt-3"><summary>Configure universities, units and examination patterns</summary><p class="muted mt-2">Export the configuration, edit it using <a href="ADMISSION_TARGETS.md" download>the admission configuration guide</a>, then import it here. No official rules are prefilled. Keep existing target IDs so question links remain valid. Active and completed tests retain their saved rules.</p><button id="export-admissions" class="btn btn-outline-primary">Export admission configuration</button><label class="form-label mt-3" for="admissions-file">Admission configuration JSON (up to 1 MiB)</label><input class="form-control" id="admissions-file" type="file" accept=".json,application/json"><button id="import-admissions" class="btn btn-outline-primary mt-3">Validate & save configuration</button><p class="form-text" id="admissions-status" role="status"></p></details></section>`);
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
    container.querySelector('#bank-library-count').textContent = `${questions.length.toLocaleString()} ready to study · ${bundledCount.toLocaleString()} bundled study questions${archived ? ' · ' + archived.toLocaleString() + ' older questions in exports and backups' : ''}`;
    for (const {id, collection} of COLLECTIONS) {
      const count = saved.get(collection);
      container.querySelector(`[data-pack-saved="${id}"]`).textContent = count ? ` · ${count.toLocaleString()} saved` : '';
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
    container.querySelector('#reuse-count').textContent = `${selected.size} selected`;
    container.querySelector('#bank-count').textContent = `${filtered.length} matching · ${questions.length} questions available to study.`;
    container.querySelector('#export-bank').disabled = savedCount === 0;
    container.querySelector('#bank-more').hidden = filtered.length <= limit;
    container.querySelector('#bank-list').innerHTML = filtered.length ? filtered.slice(0,limit).map(question => `<details class="bank-question"><summary><input type="checkbox" class="me-2" data-select-question="${e(question.id)}" aria-label="Select question for target reuse" ${selected.has(question.id) ? 'checked' : ''}><span class="pill">${e(question.subject)}</span> <span lang="${questionLanguage(question)}">${e(bankPreview(question.question))}</span> ${question.isSample ? '<small class="muted">· Testing sample</small>' : ''}</summary>${(question.question.length > 240 || questionParts(question.question).passage) ? `<p class="question-text mt-3" lang="${questionLanguage(question)}">${e(question.question)}</p>` : ''}<p class="muted mt-3">${questionMetadata(question)}</p><ol type="A" lang="${questionLanguage(question)}">${question.options.map((option,index) => `<li>${e(option)} ${index === question.correctAnswer ? '✓' : ''}</li>`).join('')}</ol><p class="question-explanation" lang="${questionLanguage(question)}">${e(question.explanation)}</p></details>`).join('') : emptyState(questions.length ? 'No matching questions' : 'Your question bank is empty', questions.length ? 'Choose All targets to find unassigned questions, or adjust your filters. Use the reuse controls below to link questions to a target.' : 'Load a question collection or import a JSON file.', 'book');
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
    button.textContent = 'Loading…';
    reportButton.hidden = true;
    report = null;
    setStatus('Validating and saving…');
    try {
      const result = await importQuestions(await load(), progress => { setStatus(`Validating and saving… ${progress.phase === 'validation' ? 'Checked' : 'Saving'} ${progress.completed} / ${progress.total} questions.`); });
      setStatus(`Imported ${result.imported} questions. Skipped ${result.duplicates} duplicates (${result.inFile} within file, ${result.existing} already stored). ${result.conflicts} with different options, answers, or explanations. Added target/source links to ${result.reused} existing records. Saved on this device.`);
      report = result;
      reportButton.hidden = result.duplicates === 0;
      await reloadQuestions();
      container.querySelector('#bank-export-parts').hidden = true;
      targets.update(questions);
      filters.update(questions.filter(question => !container.querySelector('#bank-subject').value || question.subject === container.querySelector('#bank-subject').value));
      renderLibrary();
      render();
    } catch (error) {
      setStatus(error instanceof SyntaxError ? 'Invalid JSON. Check commas, quotation marks, and brackets. Nothing was imported.' : error.message);
      if (button.closest('.collection-card')) localStatus.textContent = ' · Load failed. See import status above.';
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
      if (!file) throw new Error('Choose a JSON file first.');
      if (file.size > MAX_IMPORT_BYTES) throw new Error('File is larger than 20 MB. Split it into smaller files. Nothing was imported.');
      return JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
    }, event.submitter || event.currentTarget.querySelector('[type="submit"]'));
  });
  for (const {id, file} of [...COLLECTIONS, {id:'load-sample', file:'sample-questions'}]) {
    const button = container.querySelector('#' + id);
    button.addEventListener('click', () => runImport(async () => {
      const response = await fetch(`data/${file}.json`);
      if (!response.ok) throw new Error('Could not load this collection. Reopen online and try again.');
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
          button.textContent = `Download part ${index+1} / ${parts.length} (${part.questions.length} questions)`;
          button.onclick = () => downloadJSON(part,`admission-companion-questions-part-${index+1}-of-${parts.length}.json`,true);
          choices.append(button);
        }
        status.textContent = `Your bank needs ${parts.length} importable files. Download every part below. Each stays within the 20 MB / 10,000-question limit and includes source notices.`;
      }
    }
    catch (error) { status.textContent = error.message; }
  });
  for (const id of ['bank-search','bank-subject','bank-difficulty']) container.querySelector('#' + id).addEventListener('input', () => { limit = 50; if (id === 'bank-subject') filters.update(questions.filter(question => !container.querySelector('#bank-subject').value || question.subject === container.querySelector('#bank-subject').value)); render(); });
  container.querySelector('#bank-list').addEventListener('change', event => {
    const checkbox = event.target.closest('[data-select-question]');
    if (!checkbox) return;
    if (checkbox.checked) selected.add(checkbox.dataset.selectQuestion); else selected.delete(checkbox.dataset.selectQuestion);
    container.querySelector('#reuse-count').textContent = `${selected.size} selected`;
  });
  for (const [id,common] of [['reuse-questions',false],['common-questions',true]]) container.querySelector('#'+id).addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      if (!selected.size) throw new Error('Select at least one question above.');
      await assignQuestions([...selected], common ? null : {targetId:container.querySelector('#reuse-target').value,unit:container.querySelector('#reuse-unit').value.trim(),group:container.querySelector('#reuse-group').value.trim()},common);
      await reloadQuestions(); targets.update(questions);
      container.querySelector('#reuse-status').textContent = `${selected.size} questions ${common ? 'marked as common preparation' : 'linked to the target'}. No duplicate records or previous-year claims added.`;
      selected.clear(); render();
    } catch (error) { container.querySelector('#reuse-status').textContent = error.message; }
    finally { button.disabled = false; }
  });
  container.querySelector('#export-admissions').onclick = () => downloadJSON(admissions,'admission-targets.json');
  container.querySelector('#import-admissions').onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const file = container.querySelector('#admissions-file').files[0];
      if (!file || file.size > 1024*1024) throw new Error('Choose a configuration JSON file up to 1 MiB.');
      const config = validateAdmissionConfig(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
      // A configuration replacement cannot silently orphan existing custom target links.
      const previousIds = admissions.targets.map(target => target.id);
      if (!previousIds.every(id => config.targets.some(target => target.id === id))) throw new Error('Keep all existing target IDs; rename labels or add targets instead.');
      await saveSetting('admissionConfig',config);
      admissions = config;
      targets = mountAdmissionControls(container.querySelector('#bank-targets'),questions,admissions,'bank',() => { limit=50; render(); });
      container.querySelector('#reuse-target').innerHTML = admissions.targets.map(target => `<option value="${e(target.id)}">${e(target.name)}</option>`).join('');
      render();
      container.querySelector('#admissions-status').textContent = 'Admission configuration saved on this device. Open Examinations to use the updated patterns.';
    } catch (error) { container.querySelector('#admissions-status').textContent = `Configuration not saved: ${error.message}`; }
    finally { button.disabled = false; }
  };
  container.querySelector('#bank-more').addEventListener('click', () => { limit += 50; render(); });
  renderLibrary();
  render();
}
