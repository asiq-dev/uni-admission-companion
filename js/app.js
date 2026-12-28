import { admissionConfig, isStudyQuestion } from './services/admissions.js';
import { renderNavigation } from './components/navigation.js';
import { icon } from './components/icons.js';
import { heading, emptyState, escapeHTML as e } from './components/ui.js';
import { currentTheme, setTheme, refreshThemeControls } from './services/theme.js';
import { openDB, all, get, setting, saveSetting } from './services/db.js';
import { summarize } from './services/analytics.js';
import { mountBank } from './bank.js';
import { mountPastPapers } from './past-papers.js';
import { mountPractice } from './practice.js';
import { mountGuide } from './guide.js';
import { loadBundledQuestions, recheckBundledQuestions } from './services/bundled.js';
import { mountExamSetup, mountReview } from './examinations.js';
import { examSessionURL, mountExamSession } from './exam-session.js';
import { refreshInstall } from './services/install.js';
import { digits, errorText, formatDate, label, number } from './services/i18n.js';
import { createBackup, validateBackup, restoreBackup, downloadBackup } from './services/backup.js';

const routes = {dashboard:'হোম', practice:'অনুশীলন', examinations:'পরীক্ষা', progress:'অগ্রগতি', profile:'প্রোফাইল', settings:'সেটিংস', bank:'প্রশ্নব্যাংক', mistakes:'ভুলের খাতা', bookmarks:'বুকমার্ক'};
routes['past-papers'] = 'বিগত বছরের প্রশ্ন';
routes.guide = 'ব্যবহারের নিয়ম';
routes.exam = 'মডেল টেস্ট';
routes['exam-result'] = 'পরীক্ষার ফল';
const main = document.querySelector('#main');
let cleanup = () => {};
let renderVersion = 0;
let toastTimeout;
function toast(message) {
  const element = document.querySelector('#toast');
  element.textContent = message;
  element.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => element.classList.remove('visible'), 4000);
}
function report(error) { toast(errorText(error)); }
function stat(title, value, glyph) { return `<article class="panel stat-card"><div class="stat-top"><span>${title}</span>${icon(glyph)}</div><strong>${typeof value === 'number' ? number(value) : value}</strong></article>`; }
const percent = value => value === null ? '—' : `${digits(value)}%`;
function subjectCards(stats) {
  return stats.subjects.filter(subject => subject.available || subject.total).map(subject => `<article class="panel subject-card"><div class="subject-top"><h3>${e(label(subject.subject))}</h3><span class="subject-percent">${percent(subject.accuracy)}</span></div><p>${number(subject.total)} বার উত্তর · ${number(subject.correct)}টি সঠিক</p><div class="progress" role="progressbar" aria-label="${e(label(subject.subject))}: কতটুকু প্রশ্ন দেখা হয়েছে" aria-valuenow="${subject.coverage}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar green" style="width:${subject.coverage}%"></div></div><div class="subject-bottom"><span>${number(subject.available)}টির মধ্যে ${number(subject.attempted)}টি চেষ্টা করেছেন</span><a href="#/practice?subject=${encodeURIComponent(subject.subject)}" aria-label="${e(label(subject.subject))} অনুশীলন করুন">${icon('arrow')}</a></div></article>`).join('');
}
function recentActivity(history) {
  return history.length ? [...history].sort((a,b) => b.createdAt - a.createdAt).slice(0,6).map(answer => `<div class="activity-row"><span class="stat-icon ${answer.correct ? 'green' : 'orange'}">${icon(answer.correct ? 'check' : 'book')}</span><div class="activity-copy"><h3>${e(label(answer.subject))} · ${answer.source === 'exam' ? 'মডেল টেস্ট' : 'অনুশীলন'}${answer.isSample ? ' · নমুনা প্রশ্ন' : ''}</h3><p>${e(answer.questionText.slice(0,90))}</p></div><div class="activity-result"><strong>${answer.correct ? 'সঠিক' : 'আবার দেখুন'}</strong><span>${formatDate(answer.createdAt, {dateStyle:'short'})}</span></div></div>`).join('') : emptyState('এখান থেকেই শুরু', 'প্রথম প্রশ্নের উত্তর দিলেই সেটি এখানে দেখা যাবে।', 'book', '<a class="btn btn-outline-primary" href="#/practice">অনুশীলন শুরু করুন</a>');
}
function nextStep(data, active) {
  if (active) return {
    title:'আপনার একটি পরীক্ষা চলছে', text:`${digits(active.questions.length)}টির মধ্যে ${digits(active.answers.filter(answer => answer !== null).length)}টি প্রশ্নের উত্তর দিয়েছেন। সময় এখনো চলছে।`,
    actions:`<a class="btn btn-primary" href="${examSessionURL(active.id)}">পরীক্ষা চালিয়ে যান →</a>`,
  };
  if (!data.questions.length) return {
    title:'প্রশ্ন এখনো লোড হয়নি', text:'ইন্টারনেট চালু করে আবার চেষ্টা করুন।',
    actions:'<button type="button" class="btn btn-primary" id="retry-questions">প্রশ্ন লোড করুন</button><a class="text-link" href="#/bank">প্রশ্নব্যাংক খুলুন</a>',
  };
  const mistakes = data.progress.filter(item => item.needsReview).length;
  return {
    title:data.history.length ? 'আজ কী করতে চান?' : 'শুরু করতে প্রস্তুত?',
    text:`${number(data.questions.length)}টি প্রশ্ন প্রস্তুত আছে। নিজের গতিতে অনুশীলন করুন, অথবা সময় ধরে পরীক্ষা দিন।`,
    actions:`<a class="btn btn-primary" href="#/examinations">পরীক্ষা দিন →</a><a class="btn btn-outline-primary" href="#/practice">অনুশীলন করুন</a>${mistakes ? `<a class="text-link" href="#/mistakes">ভুলের খাতা (${number(mistakes)})</a>` : ''}`,
  };
}
const FIRST_STEPS = `<section class="first-steps panel" aria-labelledby="first-steps-title"><div class="section-heading"><h2 id="first-steps-title">যেভাবে শুরু করবেন</h2><a class="text-link" href="#/guide">পুরো নির্দেশিকা</a></div><ol><li><strong>অনুশীলন করুন</strong><span>পছন্দের বিষয় বেছে নিন। প্রতিটি উত্তরের সঙ্গে ব্যাখ্যা পাবেন।</span></li><li><strong>পরীক্ষা দিন</strong><span>সময় ধরে নিজেকে যাচাই করুন। প্রথমে ছোট পরীক্ষা দিয়ে শুরু করুন।</span></li><li><strong>ভুলগুলো শুধরে নিন</strong><span>ভুল হওয়া প্রশ্নগুলো ভুলের খাতা থেকে আবার চেষ্টা করুন।</span></li></ol></section>`;
function renderDashboard(data, stats, profile, target, active) {
  const step = nextStep(data, active);
  const remaining = Math.max(0,target - stats.today);
  main.innerHTML = heading('একটি একটি করে প্রশ্ন', `স্বাগতম${profile.name ? ', ' + e(profile.name) : ''}।`, 'আজ একটু অনুশীলন, কাল আরও আত্মবিশ্বাস।') +
    `<section class="study-welcome panel"><div><h2>${step.title}</h2><p class="muted">${step.text}</p><div class="button-row">${step.actions}</div></div><div class="daily-goal"><strong>${number(stats.today)}<small> / ${number(target)}</small></strong><span>আজকের প্রশ্নের লক্ষ্য</span><p>${remaining ? `আর ${number(remaining)}টি বাকি। আপনি পারবেন।` : 'আজকের লক্ষ্য পূরণ হয়েছে। দারুণ!'}</p><a class="text-link" href="#/settings">লক্ষ্য বদলান</a></div></section>${data.history.length ? '' : FIRST_STEPS}<section class="stats-grid" aria-label="আপনার পড়ার অগ্রগতি">${stat('উত্তর দেওয়া প্রশ্ন',stats.total,'book')}${stat('সঠিক উত্তরের হার',percent(stats.accuracy),'target')}${stat('শেষ করা মডেল টেস্ট',stats.exams,'exam')}${stat('প্রশ্নব্যাংকে মোট প্রশ্ন',data.questions.length,'cap')}</section><section class="subject-section"><div class="section-heading"><div><h2>আপনার বিষয়গুলো</h2><p>শতকরা হার আপনার সঠিক উত্তরের; দাগটি দেখায় কতগুলো প্রশ্ন চেষ্টা করেছেন।</p></div><a href="#/progress" class="text-link">অগ্রগতি দেখুন →</a></div><div class="subject-grid">${subjectCards(stats)}</div></section><section class="panel"><div class="panel-heading"><h2>সাম্প্রতিক কাজ</h2><a class="text-link" href="#/bank">প্রশ্নব্যাংক দেখুন</a></div>${recentActivity(data.history)}</section>`;
  main.querySelector('#retry-questions')?.addEventListener('click', navigate);
}
function renderProgress(data, stats) {
  const weak = stats.subjects.filter(subject => subject.total > 0 && subject.accuracy < 60).sort((a,b) => a.accuracy - b.accuracy);
  main.innerHTML = heading('ছোট ছোট পদক্ষেপ', 'আপনার অগ্রগতি', 'প্রতিটি সংখ্যা এই ডিভাইসে সেভ করা উত্তর থেকে নেওয়া।') +
    `<section class="stats-grid">${stat('মোট উত্তর',stats.total,'book')}${stat('সঠিক উত্তর',stats.correct,'check')}${stat('সঠিক উত্তরের হার',percent(stats.accuracy),'target')}${stat('শেষ করা পরীক্ষা',stats.exams,'exam')}</section><section class="panel p-4 mb-4"><h2>কোন বিষয়ে জোর দেবেন</h2><p class="muted mt-2">যেসব বিষয়ে সঠিক উত্তরের হার ৬০%-এর নিচে। উত্তর কম হলে এটি শুধু প্রাথমিক ধারণা।</p>${weak.length ? `<div class="button-row">${weak.map(subject => `<a href="#/practice?subject=${encodeURIComponent(subject.subject)}" class="btn btn-outline-primary">${e(label(subject.subject))} · ${percent(subject.accuracy)} (${number(subject.total)}টি উত্তর)</a>`).join('')}</div>` : '<p class="muted mb-0">এখনো কোনো দুর্বল বিষয় পাওয়া যায়নি। আরও অনুশীলন করলে ধারণা স্পষ্ট হবে।</p>'}</section><section class="subject-section"><div class="section-heading"><h2>বিষয়ভিত্তিক ফল</h2></div><div class="subject-grid">${subjectCards(stats)}</div></section><section class="panel p-4"><h2>আগের মডেল টেস্ট</h2><div id="exam-history" class="mt-3">${data.exams.length ? [...data.exams].sort((a,b) => b.finishedAt - a.finishedAt).map(exam => `<button class="history-test" data-result="${e(exam.id)}"><span>${formatDate(exam.finishedAt, {dateStyle:'medium', timeStyle:'short'})}<small>সঠিক ${digits(exam.correct)} · ভুল ${digits(exam.incorrect)} · উত্তর দেননি ${digits(exam.unanswered)}</small></span><strong>${digits(exam.score)} / ${digits(exam.maxMarks ?? exam.total)} →</strong></button>`).join('') : emptyState('এখনো কোনো মডেল টেস্ট দেননি', 'একটি পরীক্ষা শেষ করলে নম্বর ও উত্তর এখানে দেখতে পাবেন।', 'exam', '<a class="btn btn-outline-primary" href="#/examinations">মডেল টেস্ট দিন</a>')}</div></section><div id="saved-review" class="mt-4"></div>`;
  main.querySelectorAll('[data-result]').forEach(button => button.addEventListener('click', () => {
    const view = main.querySelector('#saved-review');
    mountReview(view, data.exams.find(exam => exam.id === button.dataset.result));
    view.scrollIntoView({behavior:'instant',block:'start'});
  }));
}
function renderProfile(profile) {
  main.innerHTML = heading('আপনার জায়গা', 'আপনার প্রোফাইল', 'শুধু আপনার জন্য। কোনো অ্যাকাউন্ট বা সাইন ইন লাগে না।') + `<section class="panel p-4"><form id="profile-form"><label for="student-name" class="form-label">আপনার নাম</label><input id="student-name" class="form-control mb-4" maxlength="60" autocomplete="given-name" placeholder="আপনাকে কী নামে ডাকব?" value="${e(profile.name || '')}"><label for="university" class="form-label">স্বপ্নের বিশ্ববিদ্যালয় (ঐচ্ছিক)</label><input id="university" class="form-control mb-4" maxlength="120" value="${e(profile.university || '')}" placeholder="যেখানে পড়তে চান"><p class="muted">SSC ও HSC: মানবিক শাখা</p><button type="submit" class="btn btn-primary">প্রোফাইল সেভ করুন</button><p class="form-text" id="profile-status" role="status"></p></form></section><div class="button-row mt-4"><a class="btn btn-outline-primary" href="#/bank">প্রশ্নব্যাংক</a><a class="btn btn-outline-primary" href="#/mistakes">ভুলের খাতা</a><a class="btn btn-outline-primary" href="#/bookmarks">বুকমার্ক</a><a class="btn btn-outline-primary" href="#/settings">সেটিংস</a></div>`;
  main.querySelector('#profile-form').addEventListener('submit', async event => {
    event.preventDefault();
    const value = {name:main.querySelector('#student-name').value.trim(), university:main.querySelector('#university').value.trim()};
    const button = event.currentTarget.querySelector('button');
    button.disabled = true;
    try { await saveSetting('profile', value); document.querySelector('.topbar .avatar').textContent = Array.from(value.name || 'শ')[0]; main.querySelector('#profile-status').textContent = 'প্রোফাইল এই ডিভাইসে সেভ হয়েছে।'; }
    catch (error) { report(error); }
    finally { button.disabled = false; }
  });
}
function renderSettings(target) {
  main.innerHTML = heading('নিজের মতো পড়ুন', 'সেটিংস', 'আপনার সুবিধামতো অ্যাপটি সাজিয়ে নিন।') + `<section class="panel settings-panel"><div class="setting-row"><div><h3>থিম</h3><p>চোখের আরাম অনুযায়ী থিম বেছে নিন।</p></div><div class="theme-choice" role="group" aria-label="থিম"><button class="btn" data-set-theme="light">হালকা</button><button class="btn" data-set-theme="dark">গাঢ়</button></div></div><form class="setting-row" id="target-form"><div><label class="form-label" for="daily-target">প্রতিদিনের প্রশ্নের লক্ষ্য</label><p>অনুশীলন ও জমা দেওয়া পরীক্ষার সব উত্তর গোনা হয়, বাংলাদেশ সময় অনুযায়ী।</p></div><div class="target-controls"><input class="form-control" id="daily-target" type="number" min="1" max="500" required value="${target}"><button class="btn btn-primary">লক্ষ্য সেভ করুন</button></div></form><div class="setting-row"><div><h3>তথ্য কোথায় থাকে</h3><p>প্রশ্ন, উত্তর, বুকমার্ক, পরীক্ষা, অগ্রগতি ও সেটিংস শুধু এই ব্রাউজারে থাকে। ব্রাউজারের ডেটা মুছলে সব মুছে যাবে, তাই নিয়মিত সম্পূর্ণ ব্যাকআপ নিন।</p></div><a class="text-link" href="#/bank">প্রশ্নব্যাংক দেখুন →</a></div><div class="setting-row"><div><h3>তথ্য স্থায়ীভাবে রাখুন</h3><p>ব্রাউজার যেন নিজে থেকে তথ্য মুছে না ফেলে, সেই অনুরোধ করুন। অনুমতি দেবে কি না তা ব্রাউজার ঠিক করে। আপনি নিজে ডেটা মুছলে এটি রক্ষা করবে না।</p></div><button class="btn btn-outline-primary" id="persist-data">অনুরোধ করুন</button></div><p class="p-4 muted mb-0" id="storage-state" role="status"></p></section>`;
  main.innerHTML += `<section class="panel p-4 mt-4"><h2>ফোনে ইনস্টল করুন</h2><p class="muted mt-2" id="install-status" role="status"></p><button class="btn btn-outline-primary" id="install-app">অ্যাপ ইনস্টল করুন</button></section><section class="panel p-4 mt-4"><h2>ব্যাকআপ রাখা ও ফিরিয়ে আনা</h2><p class="muted mt-2">প্রশ্ন, অগ্রগতি, বুকমার্ক, পরীক্ষা ও সেটিংসের সম্পূর্ণ ব্যাকআপ ডাউনলোড করুন। ফাইলটি ব্রাউজারের বাইরে রাখুন, যেমন ফোনের Files-এ। প্রশ্নব্যাংক এক্সপোর্ট করলে শুধু প্রশ্ন থাকে।</p><button class="btn btn-outline-primary" id="backup-all">সম্পূর্ণ ব্যাকআপ ডাউনলোড করুন</button><hr><label class="form-label" for="backup-file">ব্যাকআপ ফিরিয়ে আনুন (.json, সর্বোচ্চ ৫০ MB)</label><input class="form-control" type="file" id="backup-file" accept=".json,application/json"><p class="muted mt-2">ফিরিয়ে আনলে এখনকার সব তথ্যের জায়গায় ব্যাকআপের তথ্য বসবে। আগে এখনকার তথ্যের ব্যাকআপ নিন এবং অ্যাপের অন্য ট্যাব বা উইন্ডো বন্ধ করুন। ব্যাকআপে চলমান পরীক্ষা থাকলে তার শেষ সময় বদলাবে না।</p><button class="btn btn-outline-primary" id="restore-all">ব্যাকআপ যাচাই করুন</button><div id="restore-confirm" class="mt-3"></div><p class="form-text" id="backup-status" role="status"></p></section>`;
  refreshInstall();
  const backupStatus = main.querySelector('#backup-status');
  const confirmation = main.querySelector('#restore-confirm');
  main.querySelector('#backup-all').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try { downloadBackup(await createBackup()); backupStatus.textContent = 'ব্যাকআপ ডাউনলোড শুরু হয়েছে। Downloads বা Files-এ দেখে ফাইলটি নিরাপদ জায়গায় রাখুন।'; }
    catch (error) { backupStatus.textContent = errorText(error); }
    finally { button.disabled = false; }
  });
  main.querySelector('#backup-file').addEventListener('change', () => { confirmation.replaceChildren(); backupStatus.textContent = ''; });
  main.querySelector('#restore-all').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    confirmation.replaceChildren();
    try {
      const file = main.querySelector('#backup-file').files[0];
      if (!file || file.size > 50 * 1024 * 1024) throw new Error('সর্বোচ্চ ৫০ MB-এর একটি সম্পূর্ণ ব্যাকআপ JSON ফাইল বেছে নিন।');
      const backup = await validateBackup(JSON.parse(await file.text()));
      backupStatus.textContent = `ব্যাকআপ ঠিক আছে: ${number(backup.stores.questions.length)}টি প্রশ্ন, ${number(backup.stores.history.length)}টি উত্তর, ${number(backup.stores.exams.length)}টি শেষ করা পরীক্ষা। এখনো কিছু বদলানো হয়নি।`;
      confirmation.innerHTML = '<p>এখনকার সব তথ্যের জায়গায় এই ব্যাকআপ বসাবেন? এখনকার তথ্যের ব্যাকআপ না থাকলে আর ফেরত পাবেন না।</p><button class="btn btn-primary" id="confirm-restore">হ্যাঁ, ফিরিয়ে আনুন</button> <button class="btn btn-outline-primary" id="cancel-restore">বাতিল</button>';
      confirmation.querySelector('#cancel-restore').onclick = () => { confirmation.replaceChildren(); backupStatus.textContent = 'বাতিল করা হয়েছে। এখনকার তথ্য আগের মতোই আছে।'; };
      confirmation.querySelector('#confirm-restore').onclick = async event => {
        event.currentTarget.disabled = true;
        try { await restoreBackup(backup); recheckBundledQuestions(); setTheme(await setting('theme','light')); await navigate(); toast('ব্যাকআপের সব তথ্য এই ডিভাইসে ফিরে এসেছে।'); }
        catch (error) { backupStatus.textContent = errorText(error); confirmation.replaceChildren(); }
      };
    } catch (error) { backupStatus.textContent = `ব্যাকআপ নেওয়া যায়নি: ${errorText(error)} এখনকার তথ্য আগের মতোই আছে।`; }
    finally { button.disabled = false; }
  });
  main.querySelector('#target-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    try { await saveSetting('target', Number(main.querySelector('#daily-target').value)); toast('প্রতিদিনের লক্ষ্য সেভ হয়েছে।'); } catch (error) { report(error); }
  });
  main.querySelector('#persist-data').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const allowed = await navigator.storage?.persist?.();
      main.querySelector('#storage-state').textContent = allowed ? 'তথ্য স্থায়ীভাবে রাখার অনুমতি পাওয়া গেছে।' : 'ব্রাউজার অনুমতি দেয়নি। তথ্য সেভ আছে, তবে নিয়মিত সম্পূর্ণ ব্যাকআপ নিন।';
    } catch (error) { report(error); } finally { button.disabled = false; }
  });
}
async function navigate() {
  const version = ++renderVersion;
  cleanup();
  cleanup = () => {};
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const route = path || 'dashboard';
  if (!Object.hasOwn(routes, route)) { location.replace('#/dashboard'); return; }
  const params = new URLSearchParams(query);
  const pageHash = location.hash;
  const isCurrent = () => version === renderVersion && location.hash === pageHash;
  document.body.classList.toggle('taking-exam', route === 'exam');
  renderNavigation(['bank','mistakes','bookmarks'].includes(route) ? 'practice' : route === 'exam-result' ? 'examinations' : route);
  document.querySelector('#current-page').textContent = routes[route];
  document.title = `${routes[route]} · Admission Companion`;
  main.setAttribute('aria-busy','true');
  try {
    if (route === 'exam') {
      main.replaceChildren();
      const stop = await mountExamSession(main, params.get('id'), isCurrent);
      if (isCurrent()) cleanup = stop; else stop();
      return;
    }
    if (route === 'exam-result') {
      const id = params.get('id');
      const result = id && await get('exams', id);
      if (!isCurrent()) return;
      main.innerHTML = `
        <div class="exam-result-heading">
          <div><h1>পরীক্ষার ফল</h1><p class="subtitle">${result ? formatDate(result.finishedAt, {dateStyle:'medium', timeStyle:'short'}) : ''}</p></div>
          <div class="button-row"><a class="btn btn-outline-primary" href="#/progress">আমার অগ্রগতি</a><a class="btn btn-primary" href="#/examinations">নতুন পরীক্ষা</a></div>
        </div>
        ${result ? `${result.expired ? '<p class="feature-note">সময় শেষ। সেভ করা উত্তরগুলো নিজে থেকেই জমা হয়েছে।</p>' : ''}<div id="result-view"></div>` :
        emptyState('ফলটি পাওয়া যায়নি', 'এই ডিভাইসে সেভ করা ফল দেখতে অগ্রগতি পাতাটি খুলুন।', 'exam')}`;
      if (result) mountReview(main.querySelector('#result-view'), result);
      refreshThemeControls();
      return;
    }
    if (route === 'guide') { mountGuide(main); return; }
    let [savedQuestions, history, savedBookmarks, exams, savedProgress, profile, target, admissions] = await Promise.all([
      all('questions'), all('history'), all('bookmarks'), all('exams'), all('progress'), setting('profile',{}), setting('target',50), admissionConfig(),
    ]);
    if (!isCurrent()) return;
    try {
      if (await loadBundledQuestions(savedQuestions)) savedQuestions = await all('questions');
    } catch (error) { report(error); }
    if (!isCurrent()) return;
    const questions = savedQuestions.filter(isStudyQuestion);
    const activeIds = new Set(questions.map(question => question.id));
    const bookmarks = savedBookmarks.filter(bookmark => activeIds.has(bookmark.id));
    const progress = savedProgress.filter(record => activeIds.has(record.id));
    const data = {questions,history,bookmarks,exams,progress};
    const stats = summarize(history,questions,exams);
    document.querySelector('.topbar .avatar').textContent = Array.from(profile.name || 'শ')[0];
    if (route === 'dashboard') {
      const active = await setting('activeExam', null);
      if (!isCurrent()) return;
      renderDashboard(data,stats,profile,target,active);
    }
    if (route === 'progress') renderProgress(data,stats);
    if (route === 'profile') renderProfile(profile);
    if (route === 'settings') renderSettings(target);
    if (route === 'past-papers') {
      main.innerHTML = heading('NU · GST মানবিক', 'বিগত বছরের প্রশ্ন', 'বিশ্ববিদ্যালয় ও পরীক্ষার বছর বেছে প্রশ্ন দেখুন।') + '<div id="papers-view"></div>';
      const stop = await mountPastPapers(main.querySelector('#papers-view'),data,admissions,() => version === renderVersion);
      if (version === renderVersion) cleanup = stop; else stop();
    }
    if (route === 'bank') {
      main.innerHTML = '<div class="exam-result-heading"><div><h1>প্রশ্নব্যাংক</h1><p class="subtitle">সংগ্রহগুলো দেখে কী অনুশীলন করবেন বেছে নিন।</p></div><a class="btn btn-outline-primary" href="#/past-papers">বিগত বছরের প্রশ্ন</a></div><div id="bank-view"></div>';
      mountBank(main.querySelector('#bank-view'), savedQuestions, admissions);
    }
    if (['practice','mistakes','bookmarks'].includes(route)) {
      const mode = route === 'mistakes' ? 'mistakes' : route === 'bookmarks' ? 'bookmarks' : 'all';
      const titles = {practice:'নিজের গতিতে অনুশীলন', mistakes:'ভুলের খাতা', bookmarks:'বুকমার্ক করা প্রশ্ন'};
      main.innerHTML = heading('প্রতিদিন একটু অনুশীলন',titles[route],mode === 'mistakes' ? 'যে প্রশ্নগুলো শেষবার ভুল হয়েছে। আবার সঠিক উত্তর দিলে প্রশ্নটি এখান থেকে সরে যায়।' : 'বিষয় বেছে শুরু করুন। প্রতিটি প্রশ্নের পর উত্তর ও ব্যাখ্যা দেখতে পাবেন।') + `<div class="study-tabs"><a href="#/practice" ${route === 'practice' ? 'aria-current="page"' : ''}>সব অনুশীলন</a><a href="#/mistakes" ${route === 'mistakes' ? 'aria-current="page"' : ''}>ভুলের খাতা (${number(progress.filter(item => item.needsReview).length)})</a><a href="#/bookmarks" ${route === 'bookmarks' ? 'aria-current="page"' : ''}>বুকমার্ক (${number(bookmarks.length)})</a><a href="#/bank">প্রশ্নব্যাংক</a><a href="#/past-papers">বিগত বছরের প্রশ্ন</a></div><div id="practice-view"></div>`;
      mountPractice(main.querySelector('#practice-view'),data,mode,params.get('subject') || '',admissions,params.get('collection') || '');
    }
    if (route === 'examinations') {
      main.innerHTML = '<div class="exam-result-heading"><div><h1>পরীক্ষা দিন</h1><p class="subtitle">একটি পরীক্ষা বেছে নিন। সময় শুরু হওয়ার আগে নিয়মগুলো দেখতে পাবেন।</p></div><div class="button-row"><a class="text-link" href="#/guide">ব্যবহারের নিয়ম</a><a class="btn btn-outline-primary" href="#/past-papers">বিগত বছরের প্রশ্ন</a></div></div><div id="exam-view"></div>';
      await mountExamSetup(main.querySelector('#exam-view'), questions, {isCurrent, admissions, presets:true, initialCollection:params.get('collection') || ''});
    }
    refreshThemeControls();
  } catch (error) {
    if (version !== renderVersion) return;
    main.innerHTML = emptyState('অ্যাপটি খোলা যায়নি', `${e(errorText(error))} ব্রাউজারে তথ্য সেভ করার অনুমতি আছে কি না দেখে আবার চেষ্টা করুন।`, 'info', '<button class="btn btn-primary" id="retry">আবার চেষ্টা করুন</button>');
    main.querySelector('#retry').addEventListener('click',navigate);
  } finally {
    if (version === renderVersion) { main.removeAttribute('aria-busy'); window.scrollTo(0,0); main.focus({preventScroll:true}); }
  }
}
document.addEventListener('click', async event => {
  const selection = event.target.closest('[data-set-theme]');
  if (selection || event.target.closest('[data-theme-toggle]')) {
    const theme = selection ? selection.dataset.setTheme : currentTheme() === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try { await saveSetting('theme',theme); toast(`${theme === 'dark' ? 'গাঢ়' : 'হালকা'} থিম সেভ হয়েছে।`); } catch (error) { report(error); }
  }
  const link = event.target.closest('a[href^="#/"]');
  if (link && link.getAttribute('href') === location.hash && !event.defaultPrevented) { event.preventDefault(); navigate(); }
});
window.addEventListener('hashchange',navigate);
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); main.focus(); });
async function initialize() {
  try { await openDB(); setTheme(await setting('theme',currentTheme())); await navigate(); }
  catch (error) { main.innerHTML = emptyState('তথ্য সেভ করা যাচ্ছে না', 'ব্রাউজারে এই সাইটের জন্য IndexedDB চালু করে পাতাটি আবার লোড করুন। ' + e(errorText(error)), 'info'); }
  setupOffline();
}
async function setupOffline() {
  const status = document.querySelector('#offline-status');
  let updateReady = false;
  const setStatus = message => {
    const visible = updateReady ? 'নতুন সংস্করণ এসেছে · অ্যাপ বন্ধ করে আবার খুলুন' : message;
    status.textContent = visible; document.querySelector('#mobile-offline-status').textContent = visible;
  };
  if (!('serviceWorker' in navigator) || !window.isSecureContext) { setStatus('ইন্টারনেট ছাড়া পড়তে HTTPS ঠিকানা ব্যবহার করুন'); return; }
  const update = async registration => {
    const worker = registration.active;
    if (!worker) { setStatus('ইন্টারনেট ছাড়া পড়ার প্রস্তুতি চলছে…'); return; }
    const channel = new MessageChannel();
    const timeout = setTimeout(() => { channel.port1.close(); setStatus('ইন্টারনেট চালু করে আবার খুলুন'); }, 5000);
    channel.port1.onmessage = event => {
      clearTimeout(timeout);
      channel.port1.close();
      status.title = event.data.version || '';
      setStatus(event.data.ready ? (navigator.onLine ? 'ইন্টারনেট ছাড়াই পড়া যাবে' : 'ইন্টারনেট নেই · তবু পড়া যাবে') : 'কিছু ফাইল নেই · ইন্টারনেট চালু করে আবার খুলুন');
    };
    worker.postMessage('OFFLINE_STATUS', [channel.port2]);
  };
  try {
    const registration = await navigator.serviceWorker.register('service-worker.js', {updateViaCache:'none'});
    const showUpdate = () => { updateReady = true; setStatus(''); toast('নতুন সংস্করণ ডাউনলোড হয়েছে। অ্যাপের সব উইন্ডো বন্ধ করে আবার খুলুন।'); };
    const watchInstall = worker => { if (worker) worker.addEventListener('statechange', () => { if (worker.state === 'redundant' && !registration.active) setStatus('প্রস্তুতি শেষ হয়নি · ইন্টারনেট চালু করে আবার খুলুন'); if (worker.state === 'installed' && registration.active) showUpdate(); }); };
    if (registration.waiting) showUpdate();
    watchInstall(registration.installing);
    registration.addEventListener('updatefound', () => watchInstall(registration.installing));
    await navigator.serviceWorker.ready;
    await update(registration);
    navigator.serviceWorker.addEventListener('controllerchange',() => { updateReady = Boolean(registration.waiting); update(registration); });
    window.addEventListener('online',() => update(registration));
    window.addEventListener('offline',() => update(registration));
  } catch { setStatus('প্রস্তুতি শেষ হয়নি · ইন্টারনেট চালু করে আবার খুলুন'); }
}
initialize();
