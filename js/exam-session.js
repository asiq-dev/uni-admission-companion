import { finishExam, get, saveExamStep, setting } from './services/db.js';
import { questionLanguage, questionParts } from './components/question-filters.js';
import { icon } from './components/icons.js';
import { escapeHTML as e } from './components/ui.js';
import { digits, errorText, label } from './services/i18n.js';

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
          <h1>এখানে কোনো চলমান পরীক্ষা নেই</h1>
          <p class="muted mt-2">পরীক্ষা শুরু করতে বা চালিয়ে যেতে পরীক্ষা পাতাটি খুলুন।</p>
          <a class="btn btn-primary" href="#/examinations">পরীক্ষা পাতায় যান</a>
        </section>
      </div>`;
    return () => {};
  }

  const total = active.questions.length;
  const admission = active.admission;
  const context = admission && [
    admission.scopeLabel || (admission.targetId ? label(admission.targetName) : ''),
    admission.unit, label(admission.group), admission.patternId ? label(admission.patternName) : '',
  ].filter(Boolean).join(' · ');
  container.innerHTML = `
    <header class="exam-bar">
      <div class="exam-width exam-bar-inner">
        <div>
          <a class="exam-exit text-link" id="exam-exit" href="#/examinations" aria-describedby="exam-leave-note">
            ${icon('arrow')} বের হন
          </a>
          <h1>মডেল টেস্ট</h1>
        </div>
        <div class="exam-clock">
          ${icon('clock')}
          <div><span>সময় বাকি</span><strong id="exam-timer" role="timer" aria-label="বাকি সময়"></strong></div>
        </div>
        <p class="visually-hidden" id="exam-time-warning" role="status"></p>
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
            <p id="exam-status" role="status">একটি উত্তর বেছে নিন।</p>
            <div class="exam-answer-tools">
              <button class="text-link" type="button" id="flag-question" aria-pressed="false">${icon('flag')} <span>পরে দেখব</span></button>
              <button class="text-link" type="button" id="clear-answer">উত্তর মুছুন</button>
            </div>
          </div>
        </section>
        <aside class="panel exam-map" aria-label="প্রশ্নের তালিকা">
          <h2>প্রশ্নের তালিকা</h2>
          <button class="exam-map-toggle" id="exam-map-toggle" type="button" aria-expanded="false" aria-controls="exam-map-content">
            ${icon('exam')} সব প্রশ্ন <span>${digits(total)}</span>
          </button>
          <div class="exam-map-content" id="exam-map-content">
            <div class="exam-nav" role="group" aria-label="প্রশ্নে যান">
              ${active.questions.map((_, index) => `<button class="question-number" type="button" data-index="${index}">${digits(index + 1)}</button>`).join('')}
            </div>
            <div class="exam-map-key"><span>এখন যেটিতে আছেন</span><span class="key-answered">উত্তর দেওয়া</span><span class="key-flagged">পরে দেখব</span></div>
          </div>
        </aside>
      </div>
    </div>
    <footer class="exam-actions">
      <div class="exam-width exam-actions-inner">
        <div class="exam-move">
          <button class="btn btn-outline-primary" type="button" data-move="-1">${icon('arrow','exam-back-arrow')} আগের</button>
          <button class="btn btn-outline-primary" type="button" data-move="1"></button>
        </div>
        <p id="exam-leave-note">উত্তর নিজে থেকেই সেভ হয়। বের হলেও সময় থামে না।</p>
        <button class="btn btn-primary" type="button" id="exam-submit">পরীক্ষা জমা দিন</button>
      </div>
    </footer>
    <dialog class="exam-confirm" id="submit-confirm" aria-labelledby="exam-confirm-title" aria-describedby="exam-confirm-message">
      <h2 id="exam-confirm-title">পরীক্ষা জমা দেবেন?</h2>
      <p class="muted mt-2" id="exam-confirm-message"></p>
      <p class="exam-submit-error" id="exam-submit-error" role="alert"></p>
      <div class="button-row">
        <button class="btn btn-outline-primary" type="button" id="cancel-submit" autofocus></button>
        <button class="btn btn-primary" type="button" id="confirm-submit">এখনই জমা দিন</button>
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
  const flagButton = container.querySelector('#flag-question');
  const timeWarning = container.querySelector('#exam-time-warning');
  // Warn in the last five minutes, or the last minute of a short test.
  const warnAt = active.durationMinutes > 10 ? 300 : 60;
  const mapToggle = container.querySelector('#exam-map-toggle');
  const dialog = container.querySelector('#submit-confirm');
  const confirm = container.querySelector('#confirm-submit');
  const submitError = container.querySelector('#exam-submit-error');
  let busy = false;
  let submitting = false;
  let submitFailed = false;
  let reviewIndex = -1;

  function drawQuestion() {
    const question = active.questions[active.index];
    const {passage, prompt} = questionParts(question.question);
    const lang = questionLanguage(question);
    const mark = active.marking?.[active.index] || {correct:active.correctMarks ?? 1, wrong:active.negative};
    questionBody.innerHTML = `
      <div class="exam-question-meta">
        <div>
          <p class="exam-question-position">প্রশ্ন ${digits(active.index + 1)} <span>/ ${digits(total)}</span></p>
          <p class="exam-question-subject">${e(label(question.subject))}${question.isSample ? ' · নমুনা প্রশ্ন' : ''}</p>
        </div>
        <p class="exam-marking">সঠিক +${digits(mark.correct)}${mark.wrong ? ` / ভুল −${digits(mark.wrong)}` : ''}</p>
      </div>
      ${passage ? `<div class="exam-passage" lang="${lang}">${e(passage)}</div>` : ''}
      <h2 lang="${lang}" class="question-text" id="exam-question-text" tabindex="-1">${e(prompt)}</h2>
      <div class="answer-options exam-choices" lang="${lang}" role="group" aria-label="উত্তরের অপশন">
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
      if (previous && previous.answers[index] === answer && Boolean(previous.flags?.[index]) === Boolean(active.flags?.[index]) && index !== previous.index && index !== active.index) return;
      const button = steps[index];
      button.classList.toggle('answered', answer !== null);
      const flagged = Boolean(active.flags?.[index]);
      button.classList.toggle('flagged', flagged);
      button.classList.toggle('current', index === active.index);
      if (index === active.index) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      button.setAttribute('aria-label', `প্রশ্ন ${digits(index + 1)}, ${answer === null ? 'উত্তর দেওয়া হয়নি' : 'উত্তর দেওয়া হয়েছে'}${flagged ? ', পরে দেখব' : ''}`);
    });
    const selected = active.answers[active.index];
    for (const option of questionBody.querySelectorAll('[data-exam-choice]')) {
      const pressed = Number(option.dataset.examChoice) === selected;
      option.classList.toggle('selected', pressed);
      option.setAttribute('aria-pressed', String(pressed));
    }
    clearAnswer.disabled = selected === null;
    prevButton.disabled = active.index === 0;
    nextButton.innerHTML = active.index === total - 1 ? `শেষ করুন ${icon('check')}` : `পরের ${icon('arrow')}`;
    const flagged = Boolean(active.flags?.[active.index]);
    flagButton.setAttribute('aria-pressed', String(flagged));
    container.querySelector('#exam-progress-label').textContent = `${digits(total)}টির মধ্যে ${digits(answered)}টির উত্তর দিয়েছেন`;
    container.querySelector('#exam-progress').value = answered;
  }

  async function updateStep(index, answer, flagged) {
    if (!isCurrent() || busy || submitting) return;
    if (Date.now() >= active.deadline) { tick(); return; }
    busy = true;
    try {
      const saved = await saveExamStep(id, index, answer, flagged);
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
      if (answer !== undefined) status.textContent = active.answers[index] === null ? 'উত্তর মুছে ফেলা হয়েছে।' : 'উত্তর সেভ হয়েছে।';
      else if (flagged !== undefined) status.textContent = flagged ? 'পরে দেখার জন্য চিহ্ন দেওয়া হয়েছে।' : 'চিহ্ন সরানো হয়েছে।';
      else status.textContent = active.answers[active.index] === null ? 'একটি উত্তর বেছে নিন।' : 'উত্তর সেভ হয়েছে।';
      if (answer === null && !moved) questionBody.querySelector('[data-exam-choice]')?.focus({preventScroll:true});
      if (moved) {
        mapToggle.setAttribute('aria-expanded','false');
        window.scrollTo(0, 0);
        questionBody.querySelector('h2').focus({preventScroll:true});
      }
    } catch (error) {
      if (isCurrent()) status.textContent = `পরিবর্তনটি সেভ করা যায়নি। ${errorText(error)}`;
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
        const message = `সেভ করা উত্তর জমা দেওয়া যায়নি। ${errorText(error)} আবার জমা দিন।`;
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
    const displayed = digits(`${minutes}:${String(seconds % 60).padStart(2, '0')}`);
    if (timerText.textContent !== displayed) timerText.textContent = displayed;
    const urgent = seconds <= warnAt;
    if (urgent && !clock.classList.contains('exam-clock-urgent')) timeWarning.textContent = seconds > 60 ? 'আর ৫ মিনিটের কম বাকি।' : 'আর ১ মিনিটের কম বাকি।';
    clock.classList.toggle('exam-clock-urgent', urgent);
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
  nextButton.addEventListener('click', () => {
    if (active.index === total - 1) openSubmit(); else updateStep(active.index + 1);
  });
  flagButton.addEventListener('click', () => updateStep(active.index, undefined, !active.flags?.[active.index]));
  questionBody.addEventListener('click', event => {
    const button = event.target.closest('[data-exam-choice]');
    if (button) updateStep(active.index, Number(button.dataset.examChoice));
  });
  clearAnswer.addEventListener('click', () => updateStep(active.index, null));
  mapToggle.addEventListener('click', () => {
    mapToggle.setAttribute('aria-expanded', String(mapToggle.getAttribute('aria-expanded') === 'false'));
  });
  function openSubmit() {
    if (busy || submitting) return;
    const unanswered = active.answers.filter(answer => answer === null).length;
    const flagged = active.questions.filter((_, index) => active.flags?.[index]).length;
    // Offer the first question that still needs attention.
    reviewIndex = active.answers.indexOf(null);
    if (reviewIndex < 0 && flagged) reviewIndex = active.flags.indexOf(true);
    dialog.querySelector('#exam-confirm-message').textContent = [
      unanswered ? `${digits(unanswered)}টি প্রশ্নের উত্তর দেওয়া হয়নি।` : 'সব প্রশ্নের উত্তর দিয়েছেন।',
      flagged ? `${digits(flagged)}টি প্রশ্ন পরে দেখার জন্য রেখেছেন।` : '',
      'জমা দেওয়ার পর উত্তর বদলানো যাবে না।',
    ].filter(Boolean).join(' ');
    dialog.querySelector('#cancel-submit').textContent = reviewIndex < 0 ? 'আরও দেখে নিই' : `প্রশ্ন ${digits(reviewIndex + 1)}-এ যান`;
    submitError.textContent = '';
    dialog.showModal();
  }
  container.querySelector('#exam-submit').addEventListener('click', openSubmit);
  confirm.addEventListener('click', submit);
  dialog.querySelector('#cancel-submit').addEventListener('click', () => {
    dialog.close();
    if (reviewIndex >= 0 && reviewIndex !== active.index) updateStep(reviewIndex);
  });

  drawQuestion();
  updateControls();
  if (active.answers[active.index] !== null) status.textContent = 'উত্তর সেভ হয়েছে।';
  const interval = setInterval(tick, 500);
  document.addEventListener('visibilitychange', tick);
  tick();
  return () => {
    clearInterval(interval);
    document.removeEventListener('visibilitychange', tick);
    if (dialog.open) dialog.close();
  };
}
