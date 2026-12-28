import { all } from './services/db.js';
import { importQuestions, validateQuestions } from './services/questions.js';
import { isStudyQuestion } from './services/admissions.js';
import { questionMetadata, questionLanguage } from './components/question-filters.js';
import { escapeHTML as e } from './components/ui.js';
import { digits, errorText, label, number } from './services/i18n.js';
import { mountPractice } from './practice.js';
import { mountExamSetup } from './examinations.js';

const external = (url,label) => /^https?:\/\//.test(url || '') ? `<a class="text-link" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)} ↗</a>` : '';

export async function mountPastPapers(container,data,admissions,isCurrent=()=>true) {
  const response=await fetch('data/past-papers.json');
  if(!response.ok) throw new Error('বিগত বছরের তালিকা পাওয়া যায়নি। ইন্টারনেট চালু করে অ্যাপটি আবার খুলুন।');
  const catalog=await response.json();
  if(!isCurrent())return ()=>{};
  let questions=data.questions,revision=0;
  container.innerHTML=`<section class="panel p-4"><p class="muted">জাতীয় বিশ্ববিদ্যালয় · গুচ্ছ — মানবিক</p><p class="mt-2">${digits(catalog.firstYear)}–${digits(catalog.lastYear)} সালের পরীক্ষা দেখুন। প্রশ্নপত্র প্রকাশকের ওয়েবসাইটে খোলে, তাই ইন্টারনেট লাগবে। পরীক্ষার বছরসহ নিজে ইমপোর্ট করা প্রশ্ন এখানে দেখা যায় এবং ইন্টারনেট ছাড়াই চলে।</p><div class="form-grid mt-3"><div><label class="form-label" for="papers-target">বিশ্ববিদ্যালয়</label><select class="form-select" id="papers-target">${catalog.targets.map(t=>`<option value="${e(t.id)}">${e(t.name)}</option>`).join('')}</select></div><div><label class="form-label" for="papers-year">পরীক্ষার বছর</label><select class="form-select" id="papers-year">${Array.from({length:catalog.lastYear-catalog.firstYear+1},(_,i)=>catalog.lastYear-i).map(y=>`<option value="${y}">${digits(y)}</option>`).join('')}</select></div></div><p class="form-text" id="papers-scope"></p><div class="button-row mt-3" id="papers-years" role="group" aria-label="দশ বছরের তালিকা"></div><p class="form-text">প্রশ্নের বছরটি সূত্রের দাবি; আলাদাভাবে যাচাই না হলে নিশ্চিত নয়। এক বছর বেছে নিলে অন্য বছরের প্রশ্ন দেখানো হয় না।</p></section><section class="panel p-4 mt-4" id="papers-results"></section><div id="papers-study" class="mt-4"></div>`;
  const target=container.querySelector('#papers-target'),year=container.querySelector('#papers-year');
  const results=container.querySelector('#papers-results'),study=container.querySelector('#papers-study');
  const selectedPapers=()=>catalog.papers.filter(p=>p.targetId===target.value&&p.examYear===Number(year.value));
  const gapFor=y=>catalog.gaps.find(g=>g.targetId===target.value&&y>=g.fromYear&&y<=g.toYear);
  const poolFor=y=>{
    const refs=new Set(catalog.papers.filter(p=>p.targetId===target.value&&p.examYear===y).flatMap(p=>p.questionIds));
    return questions.filter(q=>refs.has(q.id)||(q.previousYears||[]).some(link=>link.targetId===target.value&&link.examYear===y&&link.group==='Humanities'));
  };
  const render=()=>{
    revision++;study.replaceChildren();
    const t=catalog.targets.find(t=>t.id===target.value),papers=selectedPapers(),gap=gapFor(Number(year.value)),pool=poolFor(Number(year.value));
    container.querySelector('#papers-scope').textContent=t.scope;
    container.querySelector('#papers-years').innerHTML=Array.from({length:10},(_,i)=>catalog.lastYear-i).map(y=>{
      const count=poolFor(y).length,known=catalog.papers.filter(p=>p.targetId===target.value&&p.examYear===y).reduce((n,p)=>n+p.questionIds.length,0);
      const state=count?`${number(count)}টি সেভ আছে`:gapFor(y)?'পরীক্ষা হয়নি':known?`${number(known)}টি প্রশ্ন আছে`:catalog.papers.some(p=>p.targetId===target.value&&p.examYear===y)?'অনলাইনে আছে':'সংগ্রহে নেই';
      return `<button class="btn btn-outline-primary" type="button" data-paper-year="${y}" aria-pressed="${Number(year.value)===y}">${digits(y)} · ${e(state)}</button>`;
    }).join('');
    const imported=pool.filter(q=>(q.previousYears||[]).some(link=>link.targetId===target.value&&link.examYear===Number(year.value)&&link.group==='Humanities'));
    results.innerHTML=`<h2>${e(t.name)} · ${digits(year.value)}</h2><p class="mt-2" id="papers-count">এই বিশ্ববিদ্যালয় ও বছরের ${number(pool.length)}টি প্রশ্ন সেভ আছে।</p>${gap?`<div class="feature-note mt-3"><strong>এই বছর নিয়মিত পরীক্ষা হয়নি</strong><p>${e(gap.note)}</p>${external(gap.sourceURL,'তথ্যসূত্র')}${imported.length?'<p>এ বছর পরীক্ষা না হলেও ইমপোর্ট করা কিছু প্রশ্নে এই বছর লেখা আছে। সূত্র দেখে নিন; নিচে দেখানো মানে তথ্যটি নিশ্চিত নয়।</p>':''}</div>`:''}${papers.map(p=>`<article class="bank-question"><h3>${e(p.title)}</h3><p>শিক্ষাবর্ষ ${e(digits(p.session))} · ইউনিট ${e(label(p.unit))}${p.set?` · সেট ${e(p.set)}`:''} ${p.questionIds.length?` · <strong>আংশিক: ${number(p.questionIds.length)}টি প্রশ্ন</strong>`:''}</p><p class="form-text">প্রকাশকের দেওয়া তথ্য; আসল প্রশ্নপত্রের সঙ্গে আলাদাভাবে মেলানো হয়নি। ${e(p.note)}</p>${external(p.sourceURL,`${p.sourceName}-এ খুলুন`)}${p.questionIds.length?`<p class="form-text">${e(p.answerStatus)}</p><button type="button" class="btn btn-outline-primary" data-load-paper="${e(p.id)}">এই প্রশ্নগুলো লোড করুন (${number(p.questionIds.length)})</button><p class="form-text" data-paper-import-status="${e(p.id)}" role="status"></p>`:''}</article>`).join('')}${!papers.length&&!gap?'<div class="feature-note mt-3"><strong>এ বছরের প্রশ্নপত্র সংগ্রহে নেই।</strong><p>এর মানে এই নয় যে পরীক্ষা হয়নি। ফাঁকা জায়গা ভরতে কোনো প্রশ্ন বা উত্তর বানানো হয়নি।</p></div>':''}${imported.length?`<p class="form-text">ইমপোর্ট করা ${number(imported.length)}টি প্রশ্নে মানবিকের বিগত বছরের তথ্য আছে। প্রতিটি প্রশ্নে সূত্র দেখানো আছে; বছরটি আলাদাভাবে যাচাই করা হয়নি।</p>`:''}${pool.length?'<div class="button-row mt-3"><button id="papers-practice" class="btn btn-primary">এই বছরের প্রশ্ন অনুশীলন করুন</button><button id="papers-test" class="btn btn-outline-primary">এই বছরের প্রশ্নে পরীক্ষা দিন</button></div>':''}<details class="mt-3" ${pool.length?'':'hidden'}><summary>সেভ করা প্রশ্ন ও ব্যাখ্যা দেখুন (${number(pool.length)})</summary><div id="papers-question-list">${pool.slice(0,50).map(q=>`<details class="bank-question"><summary lang="${questionLanguage(q)}">${e(q.question)}</summary><p class="muted mt-3">${questionMetadata(q)}</p><ol type="A" lang="${questionLanguage(q)}">${q.options.map((o,i)=>`<li>${e(o)}${i===q.correctAnswer?' ✓':''}</li>`).join('')}</ol><p class="question-explanation" lang="${questionLanguage(q)}">${e(q.explanation)}</p></details>`).join('')}</div>${pool.length>50?'<p>এখানে প্রথম ৫০টি দেখানো হচ্ছে। অনুশীলন ও পরীক্ষায় এ বছরের সব প্রশ্ন থাকবে।</p>':''}</details><div class="button-row mt-4"><a href="#/bank" class="text-link">প্রশ্ন ইমপোর্ট করুন</a><a href="#/examinations" class="text-link">পরীক্ষা পাতায় যান</a>${catalog.sources.filter(s=>s.targetId===target.value).map(s=>external(s.url,s.name+' (অনলাইন)')).join('')}</div>`;
    results.querySelectorAll('[data-load-paper]').forEach(button=>button.onclick=async()=>{
      const p=papers.find(p=>p.id===button.dataset.loadPaper),status=results.querySelector(`[data-paper-import-status="${p.id}"]`),token=revision;
      button.disabled=true;status.textContent='প্রশ্নগুলো যাচাই ও সেভ করা হচ্ছে…';
      try{
        const r=await fetch(p.bundle);if(!r.ok)throw Error('প্রশ্নের ফাইল পাওয়া যায়নি। ইন্টারনেট চালু করে আবার চেষ্টা করুন।');
        const validated=await validateQuestions(await r.json());const ids=new Set(p.questionIds);const chosen=validated.filter(q=>ids.has(q.id));
        if(chosen.length!==ids.size)throw Error('প্রশ্নগুলো সূত্রের সঙ্গে মেলেনি। কিছুই ইমপোর্ট হয়নি।');
        const outcome=await importQuestions(chosen);questions=(await all('questions')).filter(isStudyQuestion);
        if(!isCurrent()||token!==revision)return;
        render();results.querySelector(`[data-paper-import-status="${p.id}"]`).textContent=`${number(outcome.imported)}টি ইমপোর্ট হয়েছে, একই প্রশ্ন বলে বাদ গেছে ${number(outcome.duplicates)}টি। আগের অগ্রগতি একই আছে।`;
      }catch(error){if(isCurrent()&&token===revision){status.textContent=errorText(error);button.disabled=false;}}
    });
    results.querySelector('#papers-practice')?.addEventListener('click',async()=>{
      const token=++revision;
      const [bookmarks,progress]=await Promise.all([all('bookmarks'),all('progress')]);
      if(token!==revision||!isCurrent())return;
      mountPractice(study,{...data,bookmarks,progress,questions:pool},'all','',admissions);study.scrollIntoView({behavior:'smooth',block:'start'});
    });
    results.querySelector('#papers-test')?.addEventListener('click',async()=>{
      const token=++revision;
      const inYear=()=>isCurrent()&&token===revision;
      await mountExamSetup(study,pool,{isCurrent:inYear,admissions,scopeLabel:`${t.name} · ${digits(year.value)}`,initialCount:20});
      if(inYear())study.scrollIntoView({behavior:'smooth',block:'start'});
    });
  };
  const chooseAvailableYear=()=>{
    const available=Array.from({length:catalog.lastYear-catalog.firstYear+1},(_,i)=>catalog.lastYear-i).find(y=>poolFor(y).length||catalog.papers.some(p=>p.targetId===target.value&&p.examYear===y));
    year.value=String(available??catalog.lastYear);
  };
  target.onchange=()=>{chooseAvailableYear();render();};year.onchange=render;
  container.querySelector('#papers-years').onclick=event=>{const button=event.target.closest('[data-paper-year]');if(button){year.value=button.dataset.paperYear;render();}};
  chooseAvailableYear();render();return ()=>{revision++;};
}
