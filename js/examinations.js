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

export function mountReview(container, result) {
  const admission = result.admission;
  const context = admission && [
    admission.scopeLabel || admission.targetName, admission.unit, admission.group, admission.patternName, admission.session, admission.source,
  ].filter(Boolean).join(' · ');
  const marking = result.marking ? 'Scored using the saved marking pattern.' :
    `${result.correctMarks ?? 1} mark(s) per correct answer. ${result.negative} deducted per wrong answer.`;
  const state = index => result.answers[index] === null ? 'unanswered' :
    result.answers[index] === result.questions[index].correctAnswer ? 'correct' : 'incorrect';
  const subjects = new Map();
  result.questions.forEach((question, index) => {
    const row = subjects.get(question.subject) || {total:0, correct:0};
    row.total++;
    if (state(index) === 'correct') row.correct++;
    subjects.set(question.subject, row);
  });
  const filters = [['all','All',result.total], ['incorrect','Wrong',result.incorrect], ['unanswered','Unanswered',result.unanswered], ['correct','Correct',result.correct]];
  container.innerHTML = `
    <section class="panel exam-result-summary">
      <p class="muted small mb-1">Total score</p>
      <h2>${result.score} <span>/ ${result.maxMarks ?? result.total} marks</span></h2>
      <p class="mt-2 mb-0">You answered ${result.correct} of ${result.total} questions correctly (${Math.round(result.correct / result.total * 100)}%).</p>
      <div class="result-counts">
        <span><strong>${result.correct}</strong> Correct</span>
        <span><strong>${result.incorrect}</strong> Wrong</span>
        <span><strong>${result.unanswered}</strong> Unanswered</span>
      </div>
      ${subjects.size > 1 ? `
        <details class="mb-3"><summary>Result by subject</summary>
          <ul class="result-subjects">${[...subjects].map(([subject, row]) => `<li><span>${e(subject)}</span><strong>${row.correct} / ${row.total}</strong></li>`).join('')}</ul>
        </details>` : ''}
      ${result.incorrect ? '<a class="btn btn-outline-primary mb-3" href="#/mistakes">Practise my mistakes</a>' : ''}
      <p class="muted small mb-0">${marking} Unanswered questions earn zero.</p>
    </section>
    ${context ? `<p class="feature-note">${e(context)}</p>` : ''}
    <section class="review-list mt-4">
      <h2 class="mb-3">Answer review</h2>
      <div class="study-tabs review-filters" role="group" aria-label="Show answers">
        ${filters.map(([id, label, count]) => `<button type="button" data-review-filter="${id}" aria-pressed="${id === 'all'}" ${count ? '' : 'disabled'}>${label} (${count})</button>`).join('')}
      </div>
      ${result.questions.map((question, index) => `
        <article class="panel p-4 mb-3" data-review-state="${state(index)}">
          <p class="eyebrow">Question ${index + 1} · ${e(question.subject)} ${question.isSample ? '· TESTING SAMPLE' : ''}</p>
          ${result.marking ? `<p class="muted small">Correct: +${result.marking[index].correct} · Wrong: −${result.marking[index].wrong}</p>` : ''}
          <h3 lang="${questionLanguage(question)}" class="question-text">${e(question.question)}</h3>
          <div class="answer-options" lang="${questionLanguage(question)}">
            ${question.options.map((option, choice) => {
              const isCorrect = choice === question.correctAnswer;
              const isSelected = choice === result.answers[index];
              return `<div class="answer-option ${isCorrect ? 'correct' : isSelected ? 'incorrect' : ''}">
                <span>${String.fromCharCode(65 + choice)}</span>${e(option)}${isCorrect ? ' ✓ Correct' : isSelected ? ' ✕ Your answer' : ''}
              </div>`;
            }).join('')}
          </div>
          <p class="mt-3"><strong>Your answer:</strong> ${result.answers[index] === null ? 'Unanswered' : e(question.options[result.answers[index]])}</p>
          <p class="muted question-explanation" lang="${questionLanguage(question)}">${e(question.explanation)}</p>
          <details class="muted small"><summary>Source and details</summary><p class="mt-2 mb-0">${questionMetadata(question)}</p></details>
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
  const facts = preset => `<ul class="preset-facts"><li>${presetTotal(preset)} questions</li><li>${preset.durationMinutes} minutes</li><li>${preset.wrongPenalty ? `−${preset.wrongPenalty} for a wrong answer` : 'No penalty for wrong answers'}</li></ul>`;
  container.innerHTML = `
    <div class="preset-grid">
      ${EXAM_PRESETS.filter(preset => presetReady(questions, preset, admissions)).map(preset => `
        <article class="panel preset-card">
          <h2>${preset.title}</h2>
          <p class="muted">${preset.note}${preset.session ? ` Based on ${preset.session}.` : ''}</p>
          ${facts(preset)}
          <button class="btn ${preset.id === 'quick' ? 'btn-primary' : 'btn-outline-primary'}" type="button" data-preset="${preset.id}" aria-label="Take the ${preset.title}">Take this test</button>
        </article>`).join('')}
      ${subjects.length ? `
        <article class="panel preset-card">
          <h2>One subject</h2>
          <p class="muted">Up to 20 questions from the subject you choose, one minute each.</p>
          <label class="form-label" for="preset-subject">Subject</label>
          <select class="form-select mb-3" id="preset-subject">${subjects.map(subject => `<option>${e(subject)}</option>`).join('')}</select>
          <button class="btn btn-outline-primary" type="button" data-preset="subject">Take subject test</button>
        </article>` : ''}
    </div>
    <dialog class="exam-confirm exam-intro-dialog" id="exam-intro" aria-labelledby="exam-intro-title">
      <h2 id="exam-intro-title"></h2>
      <div id="exam-intro-facts"></div>
      <div id="exam-intro-rules"></div>
      <p class="exam-submit-error" id="exam-intro-error" role="alert"></p>
      <div class="button-row">
        <button class="btn btn-outline-primary" type="button" id="exam-intro-cancel">Not now</button>
        <button class="btn btn-primary" type="button" id="exam-intro-start" autofocus>Start test</button>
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
      error.textContent = failure.message;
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
          <h2>${expired ? 'Your test time has ended' : 'You have a test in progress'}</h2>
          <p class="muted">${answered} of ${active.questions.length} questions answered.
            ${expired ? 'Open the test to submit your saved answers.' : 'The timer continues while you are away.'}</p>
        </div>
        <a class="btn btn-primary" href="${examSessionURL(active.id)}" id="resume-exam">
          ${expired ? 'Open test' : 'Resume test'} ${icon('arrow')}
        </a>
      </section>`;
    return;
  }

  if (!questions.length) {
    container.innerHTML = '<section class="panel p-4">' + emptyState(
      'Add questions to begin', 'Load a collection in Question bank to build a model test.', 'exam',
      '<a class="btn btn-primary" href="#/bank">Open question bank</a>',
    ) + '</section>';
    return;
  }

  if (presets) {
    container.innerHTML = `
      <div id="exam-presets"></div>
      <details class="custom-test mt-4" ${initialCollection ? 'open' : ''}>
        <summary>Make your own test</summary>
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
        <h2>Choose questions</h2>
        ${scopeLabel ? `<p class="muted mt-2">${e(scopeLabel)}</p>` : ''}
        <div class="form-grid mt-3">
          <div>
            <label class="form-label" for="exam-subject">Subject</label>
            <select id="exam-subject" class="form-select">
              <option value="">All subjects</option>${subjects.map(subject => `<option>${e(subject)}</option>`).join('')}
            </select>
          </div>
        </div>
        <details class="more-options mt-3" id="exam-more" ${initialCollection ? 'open' : ''}>
          <summary>More options: university, chapter, topic</summary>
          <div id="exam-targets" class="mt-3"></div>
          <div class="mt-3">
            <label class="form-label" for="exam-pattern">Examination pattern</label>
            <select class="form-select" id="exam-pattern"></select>
          </div>
          <p class="form-text" id="exam-pattern-status">Custom settings are for personal practice.</p>
          <div id="exam-filters"></div>
        </details>
        <p id="exam-empty-pool" class="form-text" hidden><a href="#/bank">Find more questions in Question bank</a> or widen the filters.</p>
      </section>
      <section class="exam-setup-section">
        <h2>Time and marking</h2>
        <div class="form-grid mt-3">
          <div>
            <label class="form-label" for="exam-count">Questions</label>
            <input id="exam-count" type="number" class="form-control" min="1" max="${questions.length}" value="${Math.min(initialCount, questions.length)}" required>
          </div>
          <div>
            <label class="form-label" for="exam-duration">Time (minutes)</label>
            <input id="exam-duration" type="number" class="form-control" min="1" max="180" value="10" required>
          </div>
          <div>
            <label class="form-label" for="exam-correct">Marks per correct answer</label>
            <input class="form-control" id="exam-correct" type="number" min="0.01" max="100" step="0.01" value="1" required>
          </div>
          <div>
            <label class="form-label" for="exam-negative">Penalty per wrong answer</label>
            <select id="exam-negative" class="form-select">
              <option value="0">No penalty</option><option value="0.25">0.25 marks</option><option value="0.5">0.50 marks</option><option value="1">1 mark</option>
            </select>
          </div>
        </div>
      </section>
      <footer class="exam-setup-footer">
        <p id="exam-available" role="status"></p>
        <button class="btn btn-primary" id="exam-start">Start model test ${icon('arrow')}</button>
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
    patternStatus.textContent = 'Custom settings are for personal practice.';
  }

  function refreshPatterns() {
    const selection = targets.selection();
    const patterns = admissions.patterns.filter(pattern => pattern.targetId === selection.targetId &&
      (!selection.unit || !pattern.unit || pattern.unit === selection.unit) &&
      (!selection.group || !pattern.group || pattern.group === selection.group));
    patternControl.innerHTML = '<option value="">Custom practice test</option>' + patterns.map(pattern =>
      `<option value="${e(pattern.id)}">${e(pattern.name)}${pattern.session ? ' · ' + e(pattern.session) : ''}</option>`,
    ).join('');
  }

  function updateCount() {
    const available = questionPool().length;
    const pattern = chosenPattern();
    countControl.max = pattern ? 10000 : available;
    countControl.value = pattern ? pattern.sections.reduce((sum, section) => sum + section.count, 0) :
      Math.min(Number(countControl.value), available) || 1;
    form.querySelector('#exam-available').textContent = `${available.toLocaleString()} questions available`;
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
      penaltyControl.add(new Option(String(pattern.wrongPenalty), String(pattern.wrongPenalty)));
    }
    penaltyControl.value = String(pattern.wrongPenalty);
    penaltyControl.disabled = true;
    const rules = pattern.sections.map(section =>
      `${section.subject}: ${section.count} questions, +${section.correctMarks ?? pattern.correctMarks}/−${section.wrongPenalty ?? pattern.wrongPenalty}`,
    ).join(' · ');
    patternStatus.textContent = `${pattern.name} · ${pattern.session || 'session not specified'} · ${rules}. Source: ${pattern.source}`;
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
      if (count > pool.length || count < 1) throw new Error('Choose a question count within the available bank.');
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
      errorMessage.textContent = error.message;
      starting = false;
      updateCount();
    }
  });
}
