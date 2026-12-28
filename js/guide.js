import { icon } from './components/icons.js';

const KEY = 'admission-companion-guide-language';
let language;
export function guideLanguage() {
  if (!language) { try { language = localStorage.getItem(KEY); } catch { /* Storage may be blocked. */ } }
  return language === 'en' ? 'en' : 'bn';
}
function setGuideLanguage(value) {
  language = value;
  try { localStorage.setItem(KEY, value); } catch { /* The choice still applies until the app closes. */ }
}

const EXAM_RULES = {
  bn: [
    'একটি উত্তর বেছে নিতে সেটিতে চাপ দিন। উত্তর নিজে থেকেই সেভ হয়, আর যেকোনো সময় বদলানো যায়।',
    '<b>পরের</b> ও <b>আগের</b> বোতাম দিয়ে প্রশ্ন বদলান। <b>সব প্রশ্ন</b> থেকে যেকোনো প্রশ্নে সরাসরি যেতে পারবেন।',
    'নিশ্চিত না হলে <b>পরে দেখব</b> চাপুন, তারপর সময় পেলে ফিরে আসুন।',
    'শেষ হলে <b>পরীক্ষা জমা দিন</b> চাপুন। সময় ফুরিয়ে গেলে সেভ করা উত্তরগুলো নিজে থেকেই জমা হয়।',
    'অ্যাপ থেকে বের হলেও সময় চলতে থাকে।',
  ],
  en: [
    'Tap an answer to choose it. It saves by itself, and you can change it at any time.',
    'Use <b>পরের</b> (Next) and <b>আগের</b> (Previous) to move. Open <b>সব প্রশ্ন</b> (All questions) to jump to any question.',
    'Not sure? Tap <b>পরে দেখব</b> (Mark for review) and come back to it later.',
    'Tap <b>পরীক্ষা জমা দিন</b> (Submit test) when you finish. If time runs out, your saved answers are submitted for you.',
    'The clock keeps running if you leave the app.',
  ],
};

const GUIDE = {
  bn: {
    title:'অ্যাপটি যেভাবে ব্যবহার করবেন',
    intro:'তিনটি ধাপ: অনুশীলন করুন, পরীক্ষা দিন, ভুলগুলো আবার দেখুন।',
    steps: [
      ['book', 'অনুশীলন করুন', 'নিচের মেনু থেকে <b>অনুশীলন</b> খুলুন, বিষয় বেছে নিয়ে <b>অনুশীলন শুরু করুন</b> চাপুন। প্রতিটি উত্তরের পরই সঠিক উত্তর ও ব্যাখ্যা দেখা যায়। এখানে কোনো সময়সীমা নেই।', 'practice', 'অনুশীলন খুলুন'],
      ['exam', 'পরীক্ষা দিন', '<b>পরীক্ষা</b> খুলে একটি তৈরি পরীক্ষা বেছে নিন। প্রথমবার <b>ছোট পরীক্ষা</b> দিন: ১০টি প্রশ্ন, ১০ মিনিট। এরপর NU বা GST-এর ১০০ প্রশ্নের পূর্ণ পরীক্ষা দিতে পারেন।', 'examinations', 'পরীক্ষা খুলুন'],
      ['target', 'ভুলগুলো আবার দেখুন', 'ভুল হওয়া প্রশ্নগুলো নিজে থেকেই <b>ভুলের খাতায়</b> জমা হয়। আবার সঠিক উত্তর দিলে প্রশ্নটি সেখান থেকে সরে যায়।', 'mistakes', 'ভুলের খাতা খুলুন'],
      ['chart', 'অগ্রগতি দেখুন', '<b>অগ্রগতি</b> পাতায় প্রতিটি বিষয়ের ফল, দুর্বল বিষয় আর আগের সব পরীক্ষার উত্তর দেখতে পাবেন।', 'progress', 'অগ্রগতি খুলুন'],
    ],
    rules:'পরীক্ষা চলার সময়',
    faqTitle:'সাধারণ প্রশ্ন',
    faq: [
      ['পরীক্ষার মাঝখানে বের হয়ে গেলে কী হবে?', 'উত্তরগুলো সেভ থাকে। <b>পরীক্ষা</b> খুলে <b>পরীক্ষা চালিয়ে যান</b> চাপলে একই প্রশ্নে ফিরে যাবেন। তবে সময় থামে না।'],
      ['ভুল উত্তরে নম্বর কাটা যায়?', 'GST পরীক্ষায় প্রতিটি ভুলের জন্য ০.২৫ নম্বর কাটা যায়। NU পরীক্ষা ও ছোট পরীক্ষায় কাটা যায় না। পরীক্ষা শুরুর আগেই নিয়মটি দেখানো হয়।'],
      ['ইন্টারনেট ছাড়া চলবে?', 'হ্যাঁ। একবার অনলাইনে খুলে <b>ইন্টারনেট ছাড়াই পড়া যাবে</b> লেখাটি আসা পর্যন্ত অপেক্ষা করুন। এরপর ইন্টারনেট ছাড়াই অনুশীলন ও পরীক্ষা দেওয়া যাবে।'],
      ['নিজের মতো পরীক্ষা বানানো যায়?', '<b>পরীক্ষা</b> পাতার নিচে <b>নিজের পরীক্ষা বানান</b> খুলুন। বিষয়, প্রশ্নসংখ্যা, সময় ও নম্বর নিজে ঠিক করতে পারবেন।'],
      ['ফোন বদলালে আমার ফলাফল থাকবে?', 'সব তথ্য শুধু এই ফোন বা কম্পিউটারে থাকে। <b>সেটিংস → সম্পূর্ণ ব্যাকআপ ডাউনলোড করুন</b> চেপে ফাইলটি রাখুন, নতুন ফোনে সেখান থেকেই ফিরিয়ে আনুন।'],
      ['প্রশ্নগুলো কি আগের বছরের আসল প্রশ্ন?', 'না। এগুলো Claude নামের AI-এর লেখা অনুশীলনী প্রশ্ন, কোনো শিক্ষক যাচাই করেননি। আসল প্রশ্নপত্রের লিংক আছে <a href="#/past-papers">বিগত বছরের প্রশ্ন</a> পাতায়।'],
    ],
  },
  en: {
    title:'How to use this app',
    intro:'Three steps: practise, take a test, then go over your mistakes.',
    steps: [
      ['book', 'Practise', 'Open <b>অনুশীলন</b> (Practice) from the menu, choose a subject and tap <b>অনুশীলন শুরু করুন</b> (Start practice). You see the right answer and an explanation after each question. There is no time limit.', 'practice', 'Open Practice'],
      ['exam', 'Take a test', 'Open <b>পরীক্ষা</b> (Exams) and choose a ready-made test. Start with <b>ছোট পরীক্ষা</b> (Quick test): 10 questions in 10 minutes. Then try a full 100-question NU or GST test.', 'examinations', 'Open Exams'],
      ['target', 'Go over your mistakes', 'Questions you get wrong go into your <b>ভুলের খাতা</b> (Mistake book). Answer one correctly later and it leaves the book.', 'mistakes', 'Open Mistake book'],
      ['chart', 'See your progress', '<b>অগ্রগতি</b> (Progress) shows your results by subject, your weak subjects and the answers from every past test.', 'progress', 'Open Progress'],
    ],
    rules:'During a test',
    faqTitle:'Common questions',
    faq: [
      ['What if I leave in the middle of a test?', 'Your answers stay saved. Open <b>পরীক্ষা</b> (Exams) and tap <b>পরীক্ষা চালিয়ে যান</b> (Resume test) to return to the same question. The clock does not stop.'],
      ['Do I lose marks for wrong answers?', 'The GST test takes away 0.25 marks for each wrong answer. The NU test and Quick test do not. You see the rule before each test starts.'],
      ['Does it work without internet?', 'Yes. Open it online once and wait for <b>ইন্টারনেট ছাড়াই পড়া যাবে</b> (Ready for offline study). After that, practice and tests work offline.'],
      ['Can I make my own test?', 'Open <b>নিজের পরীক্ষা বানান</b> (Make your own test) at the bottom of <b>পরীক্ষা</b> (Exams). You choose the subject, number of questions, time and marks.'],
      ['Will I keep my results if I change phones?', 'Everything is stored only on this device. Use <b>সেটিংস → সম্পূর্ণ ব্যাকআপ ডাউনলোড করুন</b> (Settings → Download full backup), then restore that file on the new phone.'],
      ['Are these real past exam questions?', 'No. They are practice questions written by Claude, an AI model, and no teacher has reviewed them. Links to real papers are in <a href="#/past-papers">বিগত বছরের প্রশ্ন</a> (Past papers).'],
    ],
  },
};

const languageSwitch = lang => `
  <div class="theme-choice guide-language" role="group" aria-label="নির্দেশিকার ভাষা">
    <button type="button" class="btn ${lang === 'bn' ? 'selected' : ''}" data-guide-language="bn" lang="bn" aria-pressed="${lang === 'bn'}">বাংলা</button>
    <button type="button" class="btn ${lang === 'en' ? 'selected' : ''}" data-guide-language="en" lang="en" aria-pressed="${lang === 'en'}">English</button>
  </div>`;

function bindLanguage(container, redraw) {
  for (const button of container.querySelectorAll('[data-guide-language]')) button.addEventListener('click', () => {
    setGuideLanguage(button.dataset.guideLanguage);
    redraw();
    container.querySelector(`[data-guide-language="${guideLanguage()}"]`).focus();
  });
}

export function mountExamRules(container) {
  const draw = () => {
    const lang = guideLanguage();
    container.innerHTML = `${languageSwitch(lang)}<ul class="exam-rules" lang="${lang}">${EXAM_RULES[lang].map(rule => `<li>${rule}</li>`).join('')}</ul>`;
    bindLanguage(container, draw);
  };
  draw();
}

export function mountGuide(container) {
  const draw = () => {
    const lang = guideLanguage();
    const guide = GUIDE[lang];
    container.innerHTML = `
      <div class="exam-result-heading">
        <div lang="${lang}"><h1>${guide.title}</h1><p class="subtitle">${guide.intro}</p></div>
        ${languageSwitch(lang)}
      </div>
      <div lang="${lang}">
        <ol class="guide-steps">
          ${guide.steps.map(([glyph, title, text, route, action]) => `
            <li class="panel guide-step">
              <span class="exam-resume-icon">${icon(glyph)}</span>
              <div><h2>${title}</h2><p>${text}</p><a class="text-link" href="#/${route}">${action} ${icon('arrow')}</a></div>
            </li>`).join('')}
        </ol>
        <section class="panel p-4 mt-4"><h2>${guide.rules}</h2><ul class="exam-rules">${EXAM_RULES[lang].map(rule => `<li>${rule}</li>`).join('')}</ul></section>
        <section class="panel p-4 mt-4 guide-faq"><h2>${guide.faqTitle}</h2>
          ${guide.faq.map(([question, answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join('')}
        </section>
      </div>`;
    bindLanguage(container, draw);
  };
  draw();
}
