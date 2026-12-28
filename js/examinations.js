import { mountAdmissionControls } from './components/admission-controls.js';
import { DEFAULT_ADMISSIONS, generatePattern } from './services/admissions.js';
import { mountQuestionFilters, questionMetadata, questionLanguage } from './components/question-filters.js';
import { get, setting, startExam } from './services/db.js';
import { SUBJECTS, shuffled } from './services/questions.js';
import { EXAM_PRESETS, buildPresetExam, presetReady, presetTotal, subjectPreset } from './services/exam-presets.js';
import { mountExamRules } from './guide.js';
import { examSessionURL } from './exam-session.js';
import { icon } from './components/icons.js';
import { escapeHTML as e, emptyState } from './components/ui.js';
import { digits, errorText, label, number } from './services/i18n.js';

export function mountReview(container, result) {
  const admission = result.admission;
  const context = admission && [
    admission.scopeLabel || label(admission.targetName), admission.unit, label(admission.group), label(admission.patternName), label(admission.session), label(admission.source),
  ].filter(Boolean).join(' · ');
  const marking = result.marking ? 'সেভ করা নম্বরের নিয়ম অনুযায়ী হিসাব করা হয়েছে।' :
    `প্রতিটি সঠিক উত্তরে ${digits(result.correctMarks ?? 1)} নম্বর। ${result.negative ? `প্রতিটি ভুল উত্তরে ${digits(result.negative)} নম্বর কাটা যায়।` : 'ভুল উত্তরে নম্বর কাটা যায় না।'}`;
  const state = index => result.answers[index] === null ? 'unanswered' :
    result.answers[index] === result.questions[index].correctAnswer ? 'correct' : 'incorrect';
  const subjects = new Map();
  result.questions.forEach((question, index) => {
    const row = subjects.get(question.subject) || {total:0, correct:0};
    row.total++;
    if (state(index) === 'correct') row.correct++;
    subjects.set(question.subject, row);
  });
  const filters = [['all','সব',result.total], ['incorrect','ভুল',result.incorrect], ['unanswered','উত্তর দেননি',result.unanswered], ['correct','সঠিক',result.correct]];
  container.innerHTML = `
    <section class="panel exam-result-summary">
      <p class="muted small mb-1">মোট নম্বর</p>
      <h2>${digits(result.score)} <span>/ ${digits(result.maxMarks ?? result.total)}</span></h2>
      <p class="mt-2 mb-0">${digits(result.total)}টি প্রশ্নের মধ্যে ${digits(result.correct)}টির সঠিক উত্তর দিয়েছেন (${digits(Math.round(result.correct / result.total * 100))}%)।</p>
      <div class="result-counts">
        <span><strong>${digits(result.correct)}</strong> সঠিক</span>
        <span><strong>${digits(result.incorrect)}</strong> ভুল</span>
        <span><strong>${digits(result.unanswered)}</strong> উত্তর দেননি</span>
      </div>
      ${subjects.size > 1 ? `
        <details class="mb-3"><summary>বিষয়ভিত্তিক ফল</summary>
          <ul class="result-subjects">${[...subjects].map(([subject, row]) => `<li><span>${e(label(subject))}</span><strong>${digits(row.correct)} / ${digits(row.total)}</strong></li>`).join('')}</ul>
        </details>` : ''}
      ${result.incorrect ? '<a class="btn btn-outline-primary mb-3" href="#/mistakes">ভুলগুলো আবার অনুশীলন করুন</a>' : ''}
      <p class="muted small mb-0">${marking} উত্তর না দিলে শূন্য।</p>
    </section>
    ${context ? `<p class="feature-note">${e(context)}</p>` : ''}
    <section class="review-list mt-4">
      <h2 class="mb-3">উত্তর মিলিয়ে দেখুন</h2>
      <div class="study-tabs review-filters" role="group" aria-label="কোন উত্তরগুলো দেখবেন">
        ${filters.map(([id, title, count]) => `<button type="button" data-review-filter="${id}" aria-pressed="${id === 'all'}" ${count ? '' : 'disabled'}>${title} (${digits(count)})</button>`).join('')}
      </div>
      ${result.questions.map((question, index) => `
        <article class="panel p-4 mb-3" data-review-state="${state(index)}">
          <p class="eyebrow">প্রশ্ন ${digits(index + 1)} · ${e(label(question.subject))} ${question.isSample ? '· নমুনা প্রশ্ন' : ''}</p>
          ${result.marking ? `<p class="muted small">সঠিক: +${digits(result.marking[index].correct)} · ভুল: −${digits(result.marking[index].wrong)}</p>` : ''}
          <h3 lang="${questionLanguage(question)}" class="question-text">${e(question.question)}</h3>
          <div class="answer-options" lang="${questionLanguage(question)}">
            ${question.options.map((option, choice) => {
              const isCorrect = choice === question.correctAnswer;
              const isSelected = choice === result.answers[index];
              return `<div class="answer-option ${isCorrect ? 'correct' : isSelected ? 'incorrect' : ''}">
                <span>${String.fromCharCode(65 + choice)}</span>${e(option)}${isCorrect ? ' ✓ সঠিক উত্তর' : isSelected ? ' ✕ আপনার উত্তর' : ''}
              </div>`;
            }).join('')}
          </div>
          <p class="mt-3"><strong>আপনার উত্তর:</strong> ${result.answers[index] === null ? 'উত্তর দেননি' : e(question.options[result.answers[index]])}</p>
          <p class="muted question-explanation" lang="${questionLanguage(question)}">${e(question.explanation)}</p>
          <details class="muted small"><summary>সূত্র ও বিস্তারিত</summary><p class="mt-2 mb-0">${questionMetadata(question)}</p></details>
        </article>
      `).join('')}
    </section>`;
  const buttons = [...container.querySelectorAll('[data-review-filter]')];
  for (const button of buttons) button.addEventListener('click', () => {
    const chosen = button.dataset.reviewFilter;
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
    for (const article of container.querySelectorAll('[data-review-state]')) article.hidden = chosen !== 'all' && article.dataset.reviewState !== chosen;
  });
}

function mountPresets(container, questions, admissions, isCurrent) {
  const subjects = SUBJECTS.filter(subject => questions.some(question => question.subject === subject && !question.isSample));
  const facts = preset => `<ul class="preset-facts"><li>${digits(presetTotal(preset))}টি প্রশ্ন</li><li>${digits(preset.durationMinutes)} মিনিট</li><li>${preset.wrongPenalty ? `প্রতিটি ভুলে −${digits(preset.wrongPenalty)}` : 'ভুলে নম্বর কাটা যায় না'}</li></ul>`;
  container.innerHTML = `
    <div class="preset-grid">
      ${EXAM_PRESETS.filter(preset => presetReady(questions, preset, admissions)).map(preset => `
        <article class="panel preset-card">
          <h2>${preset.title}</h2>
          <p class="muted">${preset.note}${preset.session ? ` ভিত্তি: ${preset.session}।` : ''}</p>
          ${facts(preset)}
          <button class="btn ${preset.id === 'quick' ? 'btn-primary' : 'btn-outline-primary'}" type="button" data-preset="${preset.id}" aria-label="${preset.title} দিন">এই পরীক্ষা দিন</button>
        </article>`).join('')}
      ${subjects.length ? `
        <article class="panel preset-card">
          <h2>এক বিষয়ের পরীক্ষা</h2>
          <p class="muted">পছন্দের বিষয় থেকে সর্বোচ্চ ২০টি প্রশ্ন, প্রতিটির জন্য এক মিনিট।</p>
          <label class="form-label" for="preset-subject">বিষয়</label>
          <select class="form-select mb-3" id="preset-subject">${subjects.map(subject => `<option value="${e(subject)}">${e(label(subject))}</option>`).join('')}</select>
          <button class="btn btn-outline-primary" type="button" data-preset="subject">এই বিষয়ে পরীক্ষা দিন</button>
        </article>` : ''}
    </div>
    <dialog class="exam-confirm exam-intro-dialog" id="exam-intro" aria-labelledby="exam-intro-title">
      <h2 id="exam-intro-title"></h2>
      <div id="exam-intro-facts"></div>
      <div id="exam-intro-rules"></div>
      <p class="exam-submit-error" id="exam-intro-error" role="alert"></p>
      <div class="button-row">
        <button class="btn btn-outline-primary" type="button" id="exam-intro-cancel">এখন নয়</button>
        <button class="btn btn-primary" type="button" id="exam-intro-start" autofocus>পরীক্ষা শুরু করুন</button>
      </div>
    </dialog>`;
  const dialog = container.querySelector('#exam-intro');
  const start = dialog.querySelector('#exam-intro-start');
  const error = dialog.querySelector('#exam-intro-error');
  let preset;
  for (const button of container.querySelectorAll('[data-preset]')) button.addEventListener('click', () => {
    const subject = container.querySelector('#preset-subject')?.value;
    preset = button.dataset.preset === 'subject'
      ? subjectPreset(subject, questions.filter(question => question.subject === subject && !question.isSample).length)
      : EXAM_PRESETS.find(item => item.id === button.dataset.preset);
    dialog.querySelector('#exam-intro-title').textContent = preset.title;
    dialog.querySelector('#exam-intro-facts').innerHTML = facts(preset);
    mountExamRules(dialog.querySelector('#exam-intro-rules'));
    error.textContent = '';
    dialog.showModal();
  });
  dialog.querySelector('#exam-intro-cancel').addEventListener('click', () => dialog.close());
  start.addEventListener('click', async () => {
    start.disabled = true;
    try {
      const id = await startExam(buildPresetExam(questions, preset, admissions));
      dialog.close();
      if (isCurrent()) location.hash = examSessionURL(id);
    } catch (failure) {
      error.textContent = errorText(failure);
      start.disabled = false;
    }
  });
}

export async function mountExamSetup(container, questions, {
  isCurrent = () => true, admissions = DEFAULT_ADMISSIONS, scopeLabel = '', initialCount = 10, initialCollection = '', presets = false,
} = {}) {
  const active = await setting('activeExam', null);
  const completed = active && await get('exams', active.id);
  if (!isCurrent()) return;

  if (active && !completed) {
    const answered = active.answers.filter(answer => answer !== null).length;
    const expired = Date.now() >= active.deadline;
    container.innerHTML = `
      <section class="panel exam-resume-card">
        <span class="exam-resume-icon">${icon('clock')}</span>
        <div>
          <h2>${expired ? 'পরীক্ষার সময় শেষ' : 'আপনার একটি পরীক্ষা চলছে'}</h2>
          <p class="muted">${digits(active.questions.length)}টির মধ্যে ${digits(answered)}টি প্রশ্নের উত্তর দিয়েছেন।
            ${expired ? 'সেভ করা উত্তর জমা দিতে পরীক্ষাটি খুলুন।' : 'আপনি না থাকলেও সময় চলতে থাকে।'}</p>
        </div>
        <a class="btn btn-primary" href="${examSessionURL(active.id)}" id="resume-exam">
          ${expired ? 'পরীক্ষা খুলুন' : 'পরীক্ষা চালিয়ে যান'} ${icon('arrow')}
        </a>
      </section>`;
    return;
  }

  if (!questions.length) {
    container.innerHTML = '<section class="panel p-4">' + emptyState(
      'আগে প্রশ্ন যোগ করুন', 'পরীক্ষা বানাতে প্রশ্নব্যাংক থেকে একটি সংগ্রহ লোড করুন।', 'exam',
      '<a class="btn btn-primary" href="#/bank">প্রশ্নব্যাংক খুলুন</a>',
    ) + '</section>';
    return;
  }

  if (presets) {
    container.innerHTML = `
      <div id="exam-presets"></div>
      <details class="custom-test mt-4" ${initialCollection ? 'open' : ''}>
        <summary>নিজের পরীক্ষা বানান</summary>
        <div id="exam-custom" class="mt-3"></div>
      </details>`;
    mountPresets(container.querySelector('#exam-presets'), questions, admissions, isCurrent);
    if (initialCollection) container.querySelector('.custom-test').after(container.querySelector('#exam-presets'));
    container = container.querySelector('#exam-custom');
  }
  const subjects = SUBJECTS.filter(subject => questions.some(question => question.subject === subject));
  container.innerHTML = `
    <form class="panel exam-setup" id="exam-setup">
      <section class="exam-setup-section">
        <h2>প্রশ্ন বেছে নিন</h2>
        ${scopeLabel ? `<p class="muted mt-2">${e(scopeLabel)}</p>` : ''}
        <div class="form-grid mt-3">
          <div>
            <label class="form-label" for="exam-subject">বিষয়</label>
            <select id="exam-subject" class="form-select">
              <option value="">সব বিষয়</option>${subjects.map(subject => `<option value="${e(subject)}">${e(label(subject))}</option>`).join('')}
            </select>
          </div>
        </div>
        <details class="more-options mt-3" id="exam-more" ${initialCollection ? 'open' : ''}>
          <summary>আরও অপশন: বিশ্ববিদ্যালয়, অধ্যায়, বিষয়বস্তু</summary>
          <div id="exam-targets" class="mt-3"></div>
          <div class="mt-3">
            <label class="form-label" for="exam-pattern">পরীক্ষার ধরন</label>
            <select class="form-select" id="exam-pattern"></select>
          </div>
          <p class="form-text" id="exam-pattern-status">এই নিয়ম আপনার নিজের অনুশীলনের জন্য।</p>
          <div id="exam-filters"></div>
        </details>
        <p id="exam-empty-pool" class="form-text" hidden><a href="#/bank">প্রশ্নব্যাংকে আরও প্রশ্ন খুঁজুন</a> অথবা ফিল্টার কমান।</p>
      </section>
      <section class="exam-setup-section">
        <h2>সময় ও নম্বর</h2>
        <div class="form-grid mt-3">
          <div>
            <label class="form-label" for="exam-count">প্রশ্নসংখ্যা</label>
            <input id="exam-count" type="number" class="form-control" min="1" max="${questions.length}" value="${Math.min(initialCount, questions.length)}" required>
          </div>
          <div>
            <label class="form-label" for="exam-duration">সময় (মিনিট)</label>
            <input id="exam-duration" type="number" class="form-control" min="1" max="180" value="10" required>
          </div>
          <div>
            <label class="form-label" for="exam-correct">প্রতিটি সঠিক উত্তরে নম্বর</label>
            <input class="form-control" id="exam-correct" type="number" min="0.01" max="100" step="0.01" value="1" required>
          </div>
          <div>
            <label class="form-label" for="exam-negative">প্রতিটি ভুল উত্তরে কাটা যাবে</label>
            <select id="exam-negative" class="form-select">
              <option value="0">কাটা যাবে না</option><option value="0.25">০.২৫ নম্বর</option><option value="0.5">০.৫০ নম্বর</option><option value="1">১ নম্বর</option>
            </select>
          </div>
        </div>
      </section>
      <footer class="exam-setup-footer">
        <p id="exam-available" role="status"></p>
        <button class="btn btn-primary" id="exam-start">পরীক্ষা শুরু করুন ${icon('arrow')}</button>
        <p id="exam-error" role="alert"></p>
      </footer>
    </form>`;
  const form = container.querySelector('#exam-setup');
  const subjectControl = form.querySelector('#exam-subject');
  const patternControl = form.querySelector('#exam-pattern');
  const countControl = form.querySelector('#exam-count');
  const durationControl = form.querySelector('#exam-duration');
  const correctControl = form.querySelector('#exam-correct');
  const penaltyControl = form.querySelector('#exam-negative');
  const patternStatus = form.querySelector('#exam-pattern-status');
  const startButton = form.querySelector('#exam-start');
  let starting = false;

  const targets = mountAdmissionControls(form.querySelector('#exam-targets'), questions, admissions, 'exam', () => {
    resetCustom();
    refreshPatterns();
    updateCount();
  });
  const filters = mountQuestionFilters(form.querySelector('#exam-filters'), questions, {prefix:'exam', onChange:updateCount});
  const chosenPattern = () => admissions.patterns.find(pattern => pattern.id === patternControl.value);
  const subjectQuestions = () => questions.filter(question => !subjectControl.value || question.subject === subjectControl.value);
  const questionPool = () => filters.filter(targets.filter(subjectQuestions()));

  function resetCustom() {
    patternControl.value = '';
    subjectControl.disabled = false;
    for (const input of [countControl, durationControl, correctControl]) input.readOnly = false;
    penaltyControl.disabled = false;
    durationControl.value = 10;
    correctControl.value = 1;
    penaltyControl.value = '0';
    patternStatus.textContent = 'এই নিয়ম আপনার নিজের অনুশীলনের জন্য।';
  }

  function refreshPatterns() {
    const selection = targets.selection();
    const patterns = admissions.patterns.filter(pattern => pattern.targetId === selection.targetId &&
      (!selection.unit || !pattern.unit || pattern.unit === selection.unit) &&
      (!selection.group || !pattern.group || pattern.group === selection.group));
    patternControl.innerHTML = '<option value="">নিজের মতো পরীক্ষা</option>' + patterns.map(pattern =>
      `<option value="${e(pattern.id)}">${e(pattern.name)}${pattern.session ? ' · ' + e(pattern.session) : ''}</option>`,
    ).join('');
  }

  function updateCount() {
    const available = questionPool().length;
    const pattern = chosenPattern();
    countControl.max = pattern ? 10000 : available;
    countControl.value = pattern ? pattern.sections.reduce((sum, section) => sum + section.count, 0) :
      Math.min(Number(countControl.value), available) || 1;
    form.querySelector('#exam-available').textContent = `${number(available)}টি প্রশ্ন আছে`;
    startButton.disabled = starting || available === 0;
    form.querySelector('#exam-empty-pool').hidden = available > 0;
  }

  patternControl.addEventListener('change', () => {
    const pattern = chosenPattern();
    if (!pattern) { resetCustom(); updateCount(); return; }
    targets.setSelection({targetId:pattern.targetId, unit:pattern.unit, group:pattern.group});
    subjectControl.value = '';
    subjectControl.disabled = true;
    filters.update(questions);
    for (const input of [countControl, durationControl, correctControl]) input.readOnly = true;
    durationControl.value = pattern.durationMinutes;
    correctControl.value = pattern.correctMarks;
    if (![...penaltyControl.options].some(option => Number(option.value) === pattern.wrongPenalty)) {
      penaltyControl.add(new Option(`${digits(pattern.wrongPenalty)} নম্বর`, String(pattern.wrongPenalty)));
    }
    penaltyControl.value = String(pattern.wrongPenalty);
    penaltyControl.disabled = true;
    const rules = pattern.sections.map(section =>
      `${label(section.subject)}: ${digits(section.count)}টি প্রশ্ন, +${digits(section.correctMarks ?? pattern.correctMarks)}/−${digits(section.wrongPenalty ?? pattern.wrongPenalty)}`,
    ).join(' · ');
    patternStatus.textContent = `${pattern.name} · ${pattern.session || 'শিক্ষাবর্ষ উল্লেখ নেই'} · ${rules}। সূত্র: ${pattern.source}`;
    updateCount();
  });
  subjectControl.addEventListener('change', () => { filters.update(subjectQuestions()); updateCount(); });
  refreshPatterns();
  const collection = form.querySelector('#exam-collection');
  if (Array.from(collection.options).some(option => option.value === initialCollection)) collection.value = initialCollection;
  updateCount();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (starting || !form.reportValidity()) return;
    starting = true;
    startButton.disabled = true;
    const errorMessage = form.querySelector('#exam-error');
    errorMessage.textContent = '';
    try {
      const pool = shuffled(questionPool());
      const count = Number(countControl.value);
      if (count > pool.length || count < 1) throw new Error('যতগুলো প্রশ্ন আছে তার মধ্যে একটি সংখ্যা দিন।');
      const durationMinutes = Number(durationControl.value);
      const pattern = chosenPattern();
      const generated = pattern ? generatePattern(pool, pattern) : {questions:pool.slice(0, count)};
      const selection = targets.selection();
      const target = admissions.targets.find(target => target.id === selection.targetId);
      const admission = {
        targetId:selection.targetId, targetName:target?.name || 'All targets', unit:selection.unit, group:selection.group,
        patternId:pattern?.id || '', patternName:pattern?.name || 'Custom personal practice',
        session:pattern?.session || '', source:pattern?.source || '', ...(scopeLabel ? {scopeLabel} : {}),
      };
      const startedAt = Date.now();
      const id = await startExam({
        id:crypto.randomUUID(), questions:generated.questions, answers:Array(generated.questions.length).fill(null), index:0,
        negative:Number(penaltyControl.value), correctMarks:Number(correctControl.value),
        ...(generated.marking ? {marking:generated.marking} : {}), admission, durationMinutes, startedAt,
        deadline:startedAt + durationMinutes * 60000,
      });
      if (isCurrent()) location.hash = examSessionURL(id);
    } catch (error) {
      errorMessage.textContent = errorText(error);
      starting = false;
      updateCount();
    }
  });
}
