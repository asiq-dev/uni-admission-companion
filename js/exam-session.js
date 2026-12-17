import { finishExam, get, saveExamStep, setting } from './services/db.js';
import { questionLanguage, questionParts } from './components/question-filters.js';
import { icon } from './components/icons.js';
import { escapeHTML as e } from './components/ui.js';

export const examSessionURL = id => `#/exam?id=${encodeURIComponent(id)}`;
const examResultURL = id => `#/exam-result?id=${encodeURIComponent(id)}`;

export async function mountExamSession(container, requestedId, isCurrent) {
  let active = await setting('activeExam', null);
  const id = requestedId || active?.id;
  const result = id && await get('exams', id);
  if (!isCurrent()) return () => {};
  if (result) {
    location.replace(examResultURL(id));
    return () => {};
  }
  if (!id || active?.id !== id) {
    container.innerHTML = `
      <div class="exam-width exam-content">
        <section class="panel p-4">
          <h1>No active test here</h1>
          <p class="muted mt-2">Open Examinations to start or resume a model test.</p>
          <a class="btn btn-primary" href="#/examinations">Go to Examinations</a>
        </section>
      </div>`;
    return () => {};
  }

  const total = active.questions.length;
  const admission = active.admission;
  const context = admission && [
    admission.scopeLabel || (admission.targetId ? admission.targetName : ''),
    admission.unit, admission.group, admission.patternId ? admission.patternName : '',
  ].filter(Boolean).join(' · ');
  container.innerHTML = `
    <header class="exam-bar">
      <div class="exam-width exam-bar-inner">
        <div>
          <a class="exam-exit text-link" id="exam-exit" href="#/examinations" aria-describedby="exam-leave-note">
            ${icon('arrow')} Exit test
          </a>
          <h1>Model test</h1>
        </div>
        <div class="exam-clock">
          ${icon('clock')}
          <div><span>Time left</span><strong id="exam-timer" role="timer" aria-label="Time remaining"></strong></div>
        </div>
      </div>
    </header>
    <div class="exam-width exam-content">
      <div class="exam-overview">
        <div class="exam-progress-heading">
          ${context ? `<span class="exam-context">${e(context)}</span>` : ''}
          <strong id="exam-progress-label"></strong>
        </div>
        <progress id="exam-progress" aria-labelledby="exam-progress-label" max="${total}"></progress>
      </div>
      <div class="exam-grid">
        <section class="panel exam-question" aria-labelledby="exam-question-text">
          <div id="exam-question-body"></div>
          <div class="exam-answer-actions">
            <p id="exam-status" role="status">Select one answer.</p>
            <button class="text-link" type="button" id="clear-answer">Clear answer</button>
          </div>
        </section>
        <aside class="panel exam-map" aria-label="Question navigator">
          <h2>Question navigator</h2>
          <button class="exam-map-toggle" id="exam-map-toggle" type="button" aria-expanded="false" aria-controls="exam-map-content">
            ${icon('exam')} Questions <span>${total}</span>
          </button>
          <div class="exam-map-content" id="exam-map-content">
            <div class="exam-nav" role="group" aria-label="Go to question">
              ${active.questions.map((_, index) => `<button class="question-number" type="button" data-index="${index}">${index + 1}</button>`).join('')}
            </div>
            <div class="exam-map-key"><span>Current</span><span>Answered</span></div>
          </div>
        </aside>
      </div>
    </div>
    <footer class="exam-actions">
      <div class="exam-width exam-actions-inner">
        <div class="exam-move">
          <button class="btn btn-outline-primary" type="button" data-move="-1">${icon('arrow','exam-back-arrow')} Previous</button>
          <button class="btn btn-outline-primary" type="button" data-move="1">Next ${icon('arrow')}</button>
        </div>
        <p id="exam-leave-note">Answers are saved on this device. The timer keeps running if you leave.</p>
        <button class="btn btn-primary" type="button" id="exam-submit">Submit test</button>
      </div>
    </footer>
    <dialog class="exam-confirm" id="submit-confirm" aria-labelledby="exam-confirm-title" aria-describedby="exam-confirm-message">
      <h2 id="exam-confirm-title">Submit this test?</h2>
      <p class="muted mt-2" id="exam-confirm-message"></p>
      <p class="exam-submit-error" id="exam-submit-error" role="alert"></p>
      <div class="button-row">
        <button class="btn btn-outline-primary" type="button" id="cancel-submit" autofocus>Keep answering</button>
        <button class="btn btn-primary" type="button" id="confirm-submit">Submit now</button>
      </div>
    </dialog>`;

  const questionBody = container.querySelector('#exam-question-body');
  const status = container.querySelector('#exam-status');
  const clock = container.querySelector('.exam-clock');
  const timerText = container.querySelector('#exam-timer');
  const steps = [...container.querySelectorAll('[data-index]')];
  const prevButton = container.querySelector('[data-move="-1"]');
  const nextButton = container.querySelector('[data-move="1"]');
  const clearAnswer = container.querySelector('#clear-answer');
  const mapToggle = container.querySelector('#exam-map-toggle');
  const dialog = container.querySelector('#submit-confirm');
  const confirm = container.querySelector('#confirm-submit');
  const submitError = container.querySelector('#exam-submit-error');
  let busy = false;
  let submitting = false;
  let submitFailed = false;

  function drawQuestion() {
    const question = active.questions[active.index];
    const {passage, prompt} = questionParts(question.question);
    const lang = questionLanguage(question);
    const mark = active.marking?.[active.index] || {correct:active.correctMarks ?? 1, wrong:active.negative};
    questionBody.innerHTML = `
      <div class="exam-question-meta">
        <div>
          <p class="exam-question-position">Question ${active.index + 1} <span>of ${total}</span></p>
          <p class="exam-question-subject" lang="${questionLanguage(question)}">${e(question.subject)}${question.isSample ? ' · Testing sample' : ''}</p>
        </div>
        <p class="exam-marking">+${mark.correct} correct${mark.wrong ? ` / −${mark.wrong} wrong` : ''}</p>
      </div>
      ${passage ? `<div class="exam-passage" lang="${lang}">${e(passage)}</div>` : ''}
      <h2 lang="${lang}" class="question-text" id="exam-question-text" tabindex="-1">${e(prompt)}</h2>
      <div class="answer-options exam-choices" lang="${lang}" role="group" aria-label="Answer choices">
        ${question.options.map((option, index) => `
          <button class="answer-option" type="button" data-exam-choice="${index}" aria-pressed="false">
            <span class="exam-choice-letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span>
            <span class="exam-choice-copy">${e(option)}</span>
            <span class="exam-choice-indicator" aria-hidden="true"></span>
          </button>
        `).join('')}
      </div>`;
  }

  function updateControls(previous = null) {
    let answered = 0;
    active.answers.forEach((answer, index) => {
      if (answer !== null) answered++;
      if (previous && previous.answers[index] === answer && index !== previous.index && index !== active.index) return;
      const button = steps[index];
      button.classList.toggle('answered', answer !== null);
      button.classList.toggle('current', index === active.index);
      if (index === active.index) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      button.setAttribute('aria-label', `Question ${index + 1}, ${answer === null ? 'unanswered' : 'answered'}`);
    });
    const selected = active.answers[active.index];
    for (const option of questionBody.querySelectorAll('[data-exam-choice]')) {
      const pressed = Number(option.dataset.examChoice) === selected;
      option.classList.toggle('selected', pressed);
      option.setAttribute('aria-pressed', String(pressed));
    }
    clearAnswer.disabled = selected === null;
    prevButton.disabled = active.index === 0;
    nextButton.disabled = active.index === total - 1;
    container.querySelector('#exam-progress-label').textContent = `${answered} of ${total} answered`;
    container.querySelector('#exam-progress').value = answered;
  }

  async function updateStep(index, answer) {
    if (!isCurrent() || busy || submitting) return;
    if (Date.now() >= active.deadline) { tick(); return; }
    busy = true;
    try {
      const saved = await saveExamStep(id, index, answer);
      if (!isCurrent()) return;
      if (!saved) {
        const existing = await get('exams', id);
        if (isCurrent()) location.replace(existing ? examResultURL(id) : '#/examinations');
        return;
      }
      const previous = active;
      active = saved;
      const moved = previous.index !== active.index;
      if (moved) drawQuestion();
      updateControls(previous);
      if (answer !== undefined) status.textContent = active.answers[index] === null ? 'Answer cleared.' : 'Answer saved.';
      else status.textContent = active.answers[active.index] === null ? 'Select one answer.' : 'Answer saved.';
      if (answer === null && !moved) questionBody.querySelector('[data-exam-choice]')?.focus({preventScroll:true});
      if (moved) {
        mapToggle.setAttribute('aria-expanded','false');
        window.scrollTo(0, 0);
        questionBody.querySelector('h2').focus({preventScroll:true});
      }
    } catch (error) {
      if (isCurrent()) status.textContent = `Could not save your change. ${error.message}`;
    } finally {
      busy = false;
      tick();
    }
  }

  async function submit() {
    if (!isCurrent() || busy || submitting) return;
    submitting = true;
    confirm.disabled = true;
    submitError.textContent = '';
    try {
      const saved = await finishExam(id);
      if (isCurrent()) location.replace(saved ? examResultURL(id) : '#/examinations');
    } catch (error) {
      submitFailed = Date.now() >= active.deadline;
      if (isCurrent()) {
        const message = `Could not submit your saved answers. ${error.message} Try submitting again.`;
        status.textContent = message;
        if (dialog.open) submitError.textContent = message;
      }
    } finally {
      submitting = false;
      confirm.disabled = false;
    }
  }

  function tick() {
    if (!isCurrent()) return;
    const seconds = Math.max(0, Math.ceil((active.deadline - Date.now()) / 1000));
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    const displayed = `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
    if (timerText.textContent !== displayed) timerText.textContent = displayed;
    clock.classList.toggle('exam-clock-urgent', seconds <= 60);
    if (!seconds && !submitFailed) submit();
  }

  container.querySelector('.exam-nav').addEventListener('click', event => {
    const button = event.target.closest('[data-index]');
    if (!button) return;
    const index = Number(button.dataset.index);
    if (index !== active.index) updateStep(index);
    else { mapToggle.setAttribute('aria-expanded','false'); questionBody.querySelector('h2').focus(); }
  });
  prevButton.addEventListener('click', () => updateStep(active.index - 1));
  nextButton.addEventListener('click', () => updateStep(active.index + 1));
  questionBody.addEventListener('click', event => {
    const button = event.target.closest('[data-exam-choice]');
    if (button) updateStep(active.index, Number(button.dataset.examChoice));
  });
  clearAnswer.addEventListener('click', () => updateStep(active.index, null));
  mapToggle.addEventListener('click', () => {
    mapToggle.setAttribute('aria-expanded', String(mapToggle.getAttribute('aria-expanded') === 'false'));
  });
  container.querySelector('#exam-submit').addEventListener('click', () => {
    if (busy || submitting) return;
    const unanswered = active.answers.filter(answer => answer === null).length;
    dialog.querySelector('#exam-confirm-message').textContent = unanswered
      ? `${unanswered} unanswered question${unanswered === 1 ? '' : 's'}. You can review your answers and score after submitting.`
      : 'All questions are answered. You can review your answers and score after submitting.';
    submitError.textContent = '';
    dialog.showModal();
  });
  confirm.addEventListener('click', submit);
  dialog.querySelector('#cancel-submit').addEventListener('click', () => dialog.close());

  drawQuestion();
  updateControls();
  if (active.answers[active.index] !== null) status.textContent = 'Answer saved.';
  const interval = setInterval(tick, 500);
  document.addEventListener('visibilitychange', tick);
  tick();
  return () => {
    clearInterval(interval);
    document.removeEventListener('visibilitychange', tick);
    if (dialog.open) dialog.close();
  };
}
