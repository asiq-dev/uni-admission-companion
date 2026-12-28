import { mountAdmissionControls } from './components/admission-controls.js';
import { DEFAULT_ADMISSIONS } from './services/admissions.js';
import { mountQuestionFilters, questionMetadata, questionLanguage } from './components/question-filters.js';
import { saveAttempt, put, remove } from './services/db.js';
import { icon } from './components/icons.js';
import { SUBJECTS, shuffled } from './services/questions.js';
import { escapeHTML as e, emptyState } from './components/ui.js';
import { digits, errorText, label, number } from './services/i18n.js';

export function mountPractice(container, data, mode = 'all', initialSubject = '', admissions = DEFAULT_ADMISSIONS, initialCollection = '') {
  const marked = new Set(data.bookmarks.map(item => item.id));
  const mistakes = new Set(data.progress.filter(item => item.needsReview).map(item => item.id));
  const pool = data.questions.filter(question => mode === 'mistakes' ? mistakes.has(question.id) : mode === 'bookmarks' ? marked.has(question.id) : true);
  container.innerHTML = `<section class="panel p-4"><form id="practice-setup"><div class="form-grid"><div><label class="form-label" for="practice-subject">বিষয়</label><select class="form-select" id="practice-subject"><option value="">সব বিষয়</option>${SUBJECTS.filter(subject => subject === initialSubject || pool.some(question => question.subject === subject)).map(subject => `<option value="${e(subject)}" ${subject === initialSubject ? 'selected' : ''}>${e(label(subject))}</option>`).join('')}</select></div><div><label class="form-label" for="practice-length">কয়টি প্রশ্ন</label><select class="form-select" id="practice-length"><option value="10">১০</option><option value="20" selected>২০</option><option value="50">৫০</option><option value="">সব</option></select></div></div><details class="more-options mt-3" ${initialCollection ? 'open' : ''}><summary>আরও অপশন: বিশ্ববিদ্যালয়, অধ্যায়, বিষয়বস্তু, ক্রম</summary><div id="practice-targets" class="mt-3"></div><div class="mt-3"><label class="form-label" for="practice-order">প্রশ্নের ক্রম</label><select class="form-select" id="practice-order"><option value="random">এলোমেলো</option><option value="original">প্রশ্নব্যাংকের ক্রমে</option></select></div><div id="practice-filters"></div></details><p class="muted mt-3" id="practice-count"></p><div id="practice-empty" class="feature-note mb-3" role="status" hidden></div><button class="btn btn-primary" id="start-practice">অনুশীলন শুরু করুন</button></form></section><section id="practice-session" class="mt-4" aria-live="polite"></section>`;
  const setup = container.querySelector('#practice-setup').closest('section');
  const subjectInput = container.querySelector('#practice-subject');
  const session = container.querySelector('#practice-session');
  const targets = mountAdmissionControls(container.querySelector('#practice-targets'),pool,admissions,'practice',() => updateCount());
  const filters = mountQuestionFilters(container.querySelector('#practice-filters'), pool, {prefix:'practice', onChange:() => updateCount()});
  const updateCount = () => {
    const count = filters.filter(targets.filter(pool)).filter(question => !subjectInput.value || question.subject === subjectInput.value).length;
    container.querySelector('#practice-count').textContent = `${mode === 'mistakes' ? 'আবার দেখার মতো ' : mode === 'bookmarks' ? 'বুকমার্কে ' : ''}${number(count)}টি প্রশ্ন আছে।`;
    container.querySelector('#start-practice').disabled = count === 0;
    const message = container.querySelector('#practice-empty');
    message.hidden = count > 0;
    if (count > 0) { message.replaceChildren(); return; }
    if (!data.questions.length) {
      message.innerHTML = '<div><strong>এই ব্রাউজারে কোনো প্রশ্ন নেই।</strong><p>প্রশ্নব্যাংক খুলে বাংলা, ইংরেজি, সাধারণ জ্ঞান ও মানবিকের সংগ্রহ লোড করুন, অথবা নিজের JSON ফাইল ইমপোর্ট করুন। অন্য ঠিকানা বা ব্রাউজারে সেভ করা প্রশ্ন এখানে দেখা যায় না।</p><a class="btn btn-outline-primary" href="#/bank">প্রশ্নব্যাংক খুলুন</a></div>';
    } else if (!pool.length) {
      message.innerHTML = `<div><strong>${mode === 'mistakes' ? 'এখন আবার দেখার মতো কোনো ভুল নেই।' : 'এখনো কোনো প্রশ্ন বুকমার্ক করেননি।'}</strong><p>প্রশ্নব্যাংকে ${number(data.questions.length)}টি প্রশ্ন আছে। সব অনুশীলন থেকে সেগুলো পড়তে পারবেন।</p><a class="btn btn-outline-primary" href="#/practice">সব অনুশীলন খুলুন</a></div>`;
    } else {
      message.innerHTML = `<div><strong>এই ফিল্টারে কোনো প্রশ্ন মেলেনি।</strong><p>এই ব্রাউজারে মোট ${number(data.questions.length)}টি প্রশ্ন আছে। NU বা GST বেছে নিলে শুধু সেই পরীক্ষার ও সাধারণ প্রশ্ন দেখা যায়। বিগত বছরের জন্য সূত্রসহ প্রশ্ন লাগে।</p><div class="button-row"><button type="button" class="btn btn-outline-primary" id="practice-reset-filters">${mode === 'all' ? 'সব প্রশ্ন দেখান' : 'ফিল্টার মুছুন'}</button><a class="text-link" href="#/bank">প্রশ্নের সংযোগ ঠিক করুন</a></div></div>`;
      message.querySelector('#practice-reset-filters').onclick = () => { targets.reset(); subjectInput.value=''; filters.update(pool); filters.reset(); updateCount(); };
    }
  };
  subjectInput.addEventListener('change', () => { filters.update(pool.filter(question => !subjectInput.value || question.subject === subjectInput.value)); updateCount(); });
  filters.update(pool.filter(question => !subjectInput.value || question.subject === subjectInput.value));
  const collection = container.querySelector('#practice-collection');
  if (Array.from(collection.options).some(option => option.value === initialCollection)) collection.value = initialCollection;
  updateCount();
  container.querySelector('#practice-setup').addEventListener('submit', event => {
    event.preventDefault();
    let questions = filters.filter(targets.filter(pool)).filter(question => !subjectInput.value || question.subject === subjectInput.value);
    if (!questions.length) return;
    if (container.querySelector('#practice-order').value === 'random') questions = shuffled(questions);
    const length = Number(container.querySelector('#practice-length').value);
    if (length) questions = questions.slice(0, length);
    setup.hidden = true;
    let done = 0;
    let correctCount = 0;
    const finish = () => {
      session.innerHTML = `<section class="panel">${done ? emptyState(`${digits(done)}টির মধ্যে ${digits(correctCount)}টি সঠিক`, correctCount < done ? 'আপনার উত্তর সেভ হয়েছে। ভুল হওয়া প্রশ্নগুলো ভুলের খাতায় আছে।' : 'আপনার উত্তর সেভ হয়েছে। দারুণ!', 'check', `<div class="button-row practice-done">${correctCount < done ? '<a class="btn btn-primary" href="#/mistakes">ভুলগুলো দেখুন</a> ' : ''}<button type="button" class="btn btn-outline-primary" id="practice-again">আরও অনুশীলন করুন</button> <a class="btn btn-outline-primary" href="#/examinations">পরীক্ষা দিন</a></div>`) : ''}</section>`;
      const again = () => { session.replaceChildren(); setup.hidden = false; updateCount(); subjectInput.focus(); };
      if (!done) { again(); return; }
      session.querySelector('#practice-again').addEventListener('click', again);
      session.querySelector('h3').tabIndex = -1;
      session.querySelector('h3').focus();
    };
    let index = 0;
    let answered = null;
    let busy = false;
    let attemptId = crypto.randomUUID();
    const show = () => {
      const question = questions[index];
      session.innerHTML = `<article class="panel question-panel"><div class="question-meta"><button type="button" class="text-link practice-end">${icon('arrow', 'exam-back-arrow')} অনুশীলন শেষ করুন</button><span>${e(label(question.subject))} · ${digits(index + 1)} / ${digits(questions.length)}</span>${question.isSample ? '<span class="pill">নমুনা প্রশ্ন · বিগত পরীক্ষার নয়</span>' : ''}<button type="button" class="btn btn-outline-primary bookmark-button" aria-pressed="${marked.has(question.id)}">${marked.has(question.id) ? 'বুকমার্ক করা ✓' : 'বুকমার্ক করুন'}</button></div><h2 lang="${questionLanguage(question)}" class="question-text" tabindex="-1">${e(question.question)}</h2><div class="answer-options" lang="${questionLanguage(question)}">${question.options.map((option, choice) => `<button type="button" class="answer-option ${answered !== null && choice === question.correctAnswer ? 'correct' : answered === choice ? 'incorrect' : ''}" data-choice="${choice}" ${answered !== null ? 'disabled' : ''}><span>${String.fromCharCode(65 + choice)}</span>${e(option)}${answered !== null && choice === question.correctAnswer ? ' ✓' : answered === choice ? ' ✕' : ''}</button>`).join('')}</div><div class="answer-feedback" role="status">${answered !== null ? `<strong>${answered === question.correctAnswer ? 'সঠিক হয়েছে, দারুণ!' : 'ভুল হয়েছে। চলুন, এখান থেকে শিখি।'}</strong><p>সঠিক উত্তর: ${e(question.options[question.correctAnswer])}</p><p class="question-explanation" lang="${questionLanguage(question)}">${e(question.explanation)}</p><details class="muted small mt-2"><summary>সূত্র ও বিস্তারিত</summary><p>${questionMetadata(question)}</p></details>` : 'একটি উত্তর বেছে নিলে সঠিক উত্তর ও ব্যাখ্যা দেখতে পাবেন।'}</div><div class="session-controls"><span class="muted small">${answered !== null ? 'উত্তর এই ডিভাইসে সেভ হয়েছে।' : 'কোনো সময়সীমা নেই। ভেবে উত্তর দিন।'}</span>${answered !== null ? `<button class="btn btn-primary next-question">${index + 1 === questions.length ? 'অনুশীলন শেষ করুন' : 'পরের প্রশ্ন →'}</button>` : ''}</div><p class="form-text save-error" role="alert"></p></article>`;
      session.querySelector('.practice-end').addEventListener('click', finish);
      session.querySelector('.bookmark-button').addEventListener('click', async event => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
          if (marked.has(question.id)) { await remove('bookmarks', question.id); marked.delete(question.id); }
          else { await put('bookmarks', {id:question.id, createdAt:Date.now()}); marked.add(question.id); }
          button.textContent = marked.has(question.id) ? 'বুকমার্ক করা ✓' : 'বুকমার্ক করুন';
          button.setAttribute('aria-pressed', String(marked.has(question.id)));
        } catch (error) { session.querySelector('.save-error').textContent = errorText(error); }
        finally { button.disabled = false; }
      });
      session.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', async () => {
        if (busy || answered !== null) return;
        busy = true;
        session.querySelectorAll('[data-choice]').forEach(option => { option.disabled = true; });
        const choice = Number(button.dataset.choice);
        try {
          await saveAttempt({id:attemptId, questionId:question.id, subject:question.subject, questionText:question.question, selected:choice,
            correct:choice === question.correctAnswer, source:'practice', createdAt:Date.now(), isSample:question.isSample});
          answered = choice;
          done++;
          if (choice === question.correctAnswer) correctCount++;
          show();
        } catch (error) {
          session.querySelector('.save-error').textContent = `উত্তর সেভ হয়নি। ${errorText(error)} আবার চেষ্টা করুন।`;
          session.querySelectorAll('[data-choice]').forEach(option => { option.disabled = false; });
        } finally { busy = false; }
      }));
      session.querySelector('.next-question')?.addEventListener('click', () => {
        index++;
        if (index === questions.length) {
          finish();
          return;
        }
        answered = null;
        attemptId = crypto.randomUUID();
        show();
        session.querySelector('.question-text').focus();
      });
    };
    show();
    session.querySelector('.question-text').focus();
  });
}
