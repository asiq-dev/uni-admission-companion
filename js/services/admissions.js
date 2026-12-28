import { setting, transact } from './db.js';
import { digits, label } from './i18n.js';
import { SUBJECTS } from './subjects.js';

// Preparation categories only. No eligibility, unit names or exam rules are assumed.
export const DEFAULT_ADMISSIONS = {version:1, targets:[
  {id:'nu', name:'National University (NU)', units:[], groups:['Humanities','Science','Business Studies']},
  {id:'gst', name:'GST Integrated Admission System', units:[], groups:['Humanities','Science','Business Studies']},
], patterns:[]};
const priorityIds = DEFAULT_ADMISSIONS.targets.map(target => target.id);
const retiredNames = ['ju', 'jahangirnagar university', 'jahangirnagar university (ju)', 'জাবি', 'জাহাঙ্গীরনগর বিশ্ববিদ্যালয়'];
const retiredCollections = new Set([
  'Countries — supplementary world geography',
  'OpenStax — published U.S. History practice',
  'OpenStax — published American Government 3e practice',
  'HSC ICT — বাংলা অনুশীলন',
  'বাংলাদেশ — সাধারণ জ্ঞান অনুশীলন',
  'SOMAJGYAAN — reviewed Bangladesh studies and GK',
  'Belebele — English comprehension',
  'BLUCK — published Bangla questions (key only)',
  'BLUCK — published Bangladesh affairs questions (key only)',
  'Bangla-MCQ — licensed supplementary reading',
  'WordNet — supplementary English vocabulary',
  'Satt Academy — selected Humanities excerpts',
  'SciQ — published science practice',
  'GSM8K — published arithmetic foundations',
  'OpenStax — published Introduction to Sociology 3e practice',
  'OpenStax — published ICT practice',
]);
// Two early bundled packs had no collection label, so their source text identifies them.
const retiredSources = ['Satt Academy third-party listing;', 'Original app testing example;'];
const normalizedName = name => (name || '').trim().normalize('NFC').toLowerCase();
const isRetiredName = name => retiredNames.some(retired => normalizedName(retired) === normalizedName(name));

export const isRetiredTarget = id => id === 'ju';

export function isStudyQuestion(question) {
  if (retiredCollections.has(question.collection)) return false;
  if (!question.collection && retiredSources.some(source => question.source?.startsWith(source))) return false;
  const links = [...(question.admissionTargets || []), ...(question.previousYears || [])];
  if (question.common || links.some(link => !isRetiredTarget(link.targetId)) || legacyTarget(question, DEFAULT_ADMISSIONS)) return true;
  return !isRetiredName(question.university) && !links.some(link => isRetiredTarget(link.targetId));
}
const str = (value, max = 200) => typeof value === 'string' && value.length <= max;
const nonempty = value => str(value) && value.trim().length > 0;
const idOK = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(value);
const check = (condition, message) => { if (!condition) throw new Error(message); };
const marksOK = value => Number.isFinite(value) && value >= 0 && value <= 100;
export function validateMarking(exam) {
  check(marksOK(exam.negative) && (exam.correctMarks == null || marksOK(exam.correctMarks) && exam.correctMarks > 0), 'পরীক্ষার নম্বর দেওয়ার নিয়ম সঠিক নয়।');
  if (exam.marking != null) check(Array.isArray(exam.marking) && exam.marking.length === exam.questions.length && exam.marking.every(mark => mark && marksOK(mark.correct) && mark.correct > 0 && marksOK(mark.wrong)), 'প্রশ্নভিত্তিক নম্বরের নিয়ম সঠিক নয়।');
  if (exam.admission != null) check(exam.admission && ['targetId','targetName','unit','group','patternId','patternName','session','source'].every(key => str(exam.admission[key],key === 'source' ? 1000 : 200)), 'সেভ করা ভর্তি পরীক্ষার তথ্য সঠিক নয়।');
}
export function validateAdmissionConfig(config) {
  check(config?.version === 1 && Array.isArray(config.targets) && config.targets.length >= 2 && config.targets.length <= 50 && Array.isArray(config.patterns) && config.patterns.length <= 200, 'version 1, ২–৫০টি target ও সর্বোচ্চ ২০০টি pattern দিন।');
  check(new Set(config.targets.map(target => target?.id)).size === config.targets.length, 'প্রতিটি target-এর ID আলাদা হতে হবে।');
  for (const target of config.targets) check(target && idOK(target.id) && nonempty(target.name) && ['units','groups'].every(key => Array.isArray(target[key]) && target[key].length <= 100 && target[key].every(nonempty) && new Set(target[key]).size === target[key].length), 'প্রতিটি target-এ id, name, units[] ও groups[] লাগবে; মানগুলো আলাদা হবে এবং ফাঁকা রাখা যাবে না।');
  check(priorityIds.every(id => config.targets.some(target => target.id === id && !isRetiredName(target.name))), 'nu ও gst target ID রাখুন; দরকার হলে আরও target যোগ করুন।');
  check(new Set(config.patterns.map(pattern => pattern?.id)).size === config.patterns.length, 'প্রতিটি pattern-এর ID আলাদা হতে হবে।');
  for (const pattern of config.patterns) {
    const target = config.targets.find(target => target.id === pattern?.targetId);
    check(pattern && idOK(pattern.id) && nonempty(pattern.name) && target && str(pattern.unit) && str(pattern.group) && str(pattern.session) && str(pattern.source,1000) && pattern.source.trim(), 'প্রতিটি pattern-এ id, name, targetId, unit, group, session ও source লাগবে (নিজের বানানো pattern হলে source-এ তা লিখুন)।');
    check((!pattern.unit || target.units.includes(pattern.unit)) && (!pattern.group || target.groups.includes(pattern.group)), 'pattern-এর unit ও group তার target-এ থাকতে হবে।');
    check(Number.isInteger(pattern.durationMinutes) && pattern.durationMinutes >= 1 && pattern.durationMinutes <= 180 && marksOK(pattern.correctMarks) && pattern.correctMarks > 0 && marksOK(pattern.wrongPenalty), 'pattern-এর সময় ১–১৮০ মিনিট, correctMarks শূন্যের বেশি এবং wrongPenalty শূন্য বা তার বেশি হতে হবে (সর্বোচ্চ ১০০)।');
    check(Array.isArray(pattern.sections) && pattern.sections.length > 0 && pattern.sections.length <= 50, 'pattern-এ বিষয়ভিত্তিক sections লাগবে।');
    check(new Set(pattern.sections.map(section => section?.subject)).size === pattern.sections.length, 'প্রতিটি বিষয়ের জন্য একটি section দিন।');
    for (const section of pattern.sections) check(section && SUBJECTS.includes(section.subject) && Number.isInteger(section.count) && section.count > 0 && section.count <= 10000 && (section.correctMarks == null || marksOK(section.correctMarks) && section.correctMarks > 0) && (section.wrongPenalty == null || marksOK(section.wrongPenalty)), 'প্রতিটি section-এ সঠিক subject ও count লাগবে; আলাদা নম্বর দিলে তা সঠিক হতে হবে।');
    check(pattern.sections.reduce((sum, section) => sum + section.count,0) <= 10000, 'একটি pattern-এ সর্বোচ্চ ১০,০০০টি প্রশ্ন থাকতে পারে।');
  }
  // Older configurations remain valid. Only currently offered targets appear in setup.
  const targets = config.targets.filter(target => !isRetiredTarget(target.id) && !isRetiredName(target.name));
  const priorities = priorityIds.map(id => targets.find(target => target.id === id));
  return {
    ...config,
    targets:[...priorities, ...targets.filter(target => !priorityIds.includes(target.id))],
    patterns:config.patterns.filter(pattern => targets.some(target => target.id === pattern.targetId)),
  };
}
export const admissionConfig = async () => validateAdmissionConfig(await setting('admissionConfig', DEFAULT_ADMISSIONS));

export function validateQuestionLinks(row) {
  check(row.common == null || typeof row.common === 'boolean', 'common-এর মান true বা false হতে হবে।');
  for (const field of ['admissionTargets','previousYears']) {
    check(row[field] == null || Array.isArray(row[field]) && row[field].length <= 100, `${field} একটি array হতে হবে, সর্বোচ্চ ১০০টি সংযোগসহ।`);
    for (const link of row[field] || []) {
      check(link && idOK(link.targetId) && (link.unit == null || str(link.unit)) && (link.group == null || str(link.group)), `${field}-এর প্রতিটি সংযোগে targetId লাগবে; unit ও group ঐচ্ছিক লেখা।`);
      if (field === 'previousYears') check(Number.isInteger(link.examYear) && link.examYear >= 1900 && link.examYear <= 2100 && str(link.source,1000) && link.source.trim() && row.isSample !== true, 'previousYears-এ examYear ও source লাগবে; নমুনা প্রশ্নকে বিগত বছরের প্রশ্ন বলা যাবে না।');
    }
  }
}
export const cleanLinks = (rows = [], previous = false) => [...new Map(rows.map(link => {
  const value = {targetId:link.targetId, unit:(link.unit || '').trim(), group:(link.group || '').trim(), ...(previous ? {examYear:link.examYear,source:link.source.trim()} : {})};
  return [JSON.stringify(value),value];
})).values()];
export function mergedLinks(original, incoming) {
  const result = {...original};
  for (const key of ['admissionTargets','previousYears']) if (incoming[key]?.length) result[key] = cleanLinks([...(original[key] || []),...incoming[key]], key === 'previousYears');
  if (incoming.common === true) result.common = true;
  validateQuestionLinks(result);
  return result;
}
const aliases = {gst:['gst','gst integrated admission system','গুচ্ছ'],nu:['nu','national university','জাতীয় বিশ্ববিদ্যালয়','জাতীয় বিশ্ববিদ্যালয়']};
export function legacyTarget(question, config) {
  const name = question.university?.normalize('NFC').trim().toLowerCase();
  return config.targets.find(target => target.name.normalize('NFC').toLowerCase() === name || aliases[target.id]?.some(alias => alias.normalize('NFC') === name))?.id;
}
export function questionOccurrences(question, config) {
  const result = (question.previousYears || []).filter(link => !isRetiredTarget(link.targetId));
  const targetId = legacyTarget(question,config);
  if (targetId && !question.isSample && question.examYear && question.source) result.push({targetId,unit:question.admissionUnit || '',group:'',examYear:question.examYear,source:question.source});
  return result;
}
export function targetMatches(question, selection, config) {
  const {targetId,unit='',group='',previousOnly=false,year=''} = selection;
  if (isRetiredTarget(targetId)) return false;
  if (!targetId && !previousOnly) return true; // Existing all-bank flows retain all legacy questions.
  const matches = (link, allowBlank) => (!targetId || link.targetId === targetId) && (!unit || link.unit === unit || allowBlank && !link.unit) && (!group || link.group === group || allowBlank && !link.group);
  if (previousOnly) return questionOccurrences(question,config).some(link => matches(link,false) && (!year || String(link.examYear) === year));
  if (question.common) return true;
  const links = [...(question.admissionTargets || []),...questionOccurrences(question,config)];
  const legacy = legacyTarget(question,config);
  if (legacy) links.push({targetId:legacy,unit:question.admissionUnit || '',group:''});
  return links.some(link => matches(link,true));
}
export async function assignQuestions(ids, link, common = false) {
  validateQuestionLinks({admissionTargets:link ? [link] : [], common});
  await transact(['questions'],'readwrite',tx => {
    const store = tx.objectStore('questions');
    for (const id of ids) {
      const request = store.get(id);
      request.onsuccess = () => { try { if (request.result) store.put(mergedLinks(request.result,{admissionTargets:link ? [link] : [],common})); } catch { tx.abort(); } };
    }
  });
}
// Fisher-Yates and IDs ensure selection without replacement, even across reusable links.
export function generatePattern(pool, pattern) {
  const unique = [...new Map(pool.map(question => [question.id,question])).values()];
  const questions = [], marking = [];
  for (const section of pattern.sections) {
    const choices = unique.filter(question => question.subject === section.subject);
    if (choices.length < section.count) throw new Error(`${label(section.subject)}: ${digits(section.count)}টি প্রশ্ন দরকার, মিলেছে মাত্র ${digits(choices.length)}টি। আরও প্রশ্ন যোগ করুন বা ফিল্টার বদলান। পরীক্ষা শুরু হয়নি।`);
    for (let i=choices.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [choices[i],choices[j]]=[choices[j],choices[i]]; }
    questions.push(...choices.slice(0,section.count));
    marking.push(...Array.from({length:section.count},() => ({correct:section.correctMarks ?? pattern.correctMarks,wrong:section.wrongPenalty ?? pattern.wrongPenalty})));
  }
  return {questions,marking};
}
