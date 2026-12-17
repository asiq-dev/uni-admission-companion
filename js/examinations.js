import { mountAdmissionControls } from './components/admission-controls.js';
import { DEFAULT_ADMISSIONS, generatePattern } from './services/admissions.js';
import { mountQuestionFilters, questionMetadata, questionLanguage } from './components/question-filters.js';
import { get, setting, startExam } from './services/db.js';
import { SUBJECTS, shuffled } from './services/questions.js';
import { examSessionURL } from './exam-session.js';
import { icon } from './components/icons.js';
import { escapeHTML as e, emptyState } from './components/ui.js';

export function reviewHTML(result) {
  const admission = result.admission;
  const context = admission && [
    admission.scopeLabel || admission.targetName, admission.unit, admission.group, admission.patternName, admission.session, admission.source,
  ].filter(Boolean).join(' · ');
  const marking = result.marking ? 'Scored using the saved marking pattern.' :
    `${result.correctMarks ?? 1} mark(s) per correct answer. ${result.negative} deducted per wrong answer.`;
  return `
    <section class="panel exam-result-summary">
      <p class="muted small mb-1">Total score</p>
      <h2>${result.score} <span>/ ${result.maxMarks ?? result.total} marks</span></h2>
      <div class="result-counts">
        <span><strong>${result.correct}</strong> Correct</span>
        <span><strong>${result.incorrect}</strong> Incorrect</span>
        <span><strong>${result.unanswered}</strong> Unanswered</span>
      </div>
      <p class="muted small mb-0">${marking} Unanswered questions earn zero.</p>
    </section>
    ${context ? `<p class="feature-note">${e(context)}</p>` : ''}
    <section class="review-list mt-4">
      <h2 class="mb-3">Answer review</h2>
      ${result.questions.map((question, index) => `
        <article class="panel p-4 mb-3">
          <p class="eyebrow">Question ${index + 1} · ${e(question.subject)} ${question.isSample ? '· TESTING SAMPLE' : ''}</p>
          <p class="muted small">${questionMetadata(question)}</p>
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
          <p class="muted mb-0 question-explanation" lang="${questionLanguage(question)}">${e(question.explanation)}</p>
        </article>
      `).join('')}
    </section>`;
}

export async function mountExamSetup(container, questions, {
  isCurrent = () => true, admissions = DEFAULT_ADMISSIONS, scopeLabel = '', initialCount = 10, initialCollection = '',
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

  container.innerHTML = `
    <form class="panel exam-setup" id="exam-setup">
      <section class="exam-setup-section">
        <h2>Choose questions</h2>
        ${scopeLabel ? `<p class="muted mt-2">${e(scopeLabel)}</p>` : ''}
        <div id="exam-targets" class="mt-3"></div>
        <div class="form-grid mt-3">
          <div>
            <label class="form-label" for="exam-subject">Subject</label>
            <select id="exam-subject" class="form-select">
              <option value="">All subjects</option>${SUBJECTS.map(subject => `<option>${e(subject)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="form-label" for="exam-pattern">Examination pattern</label>
            <select class="form-select" id="exam-pattern"></select>
          </div>
        </div>
        <p class="form-text" id="exam-pattern-status">Custom settings are for personal practice.</p>
        <div id="exam-filters"></div>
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
