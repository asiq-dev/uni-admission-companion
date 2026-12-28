import { targetMatches } from './admissions.js';
import { shuffled } from './questions.js';

const BANGLA = 'বাংলা';
const ENGLISH = 'English';
const GENERAL = ['বাংলাদেশ বিষয়াবলি', 'আন্তর্জাতিক বিষয়াবলি'];
const HUMANITIES = ['পৌরনীতি ও সুশাসন', 'অর্থনীতি', 'ইতিহাস', 'ভূগোল', 'সমাজবিজ্ঞান', 'সমাজকর্ম', 'যুক্তিবিদ্যা', 'ICT'];
const sections = (subjects, count) => subjects.map(subject => ({subject, count}));

// Subject totals and marking follow the rules recorded in SUBJECT_COVERAGE.md.
// The split inside general knowledge and the Humanities subjects is this app's own choice.
export const EXAM_PRESETS = [
  {
    id:'quick', title:'Quick test', targetId:'', durationMinutes:10, correctMarks:1, wrongPenalty:0,
    note:'A short mix of Bangla, English and general knowledge. Best for your first try.',
    sections:[...sections([BANGLA, ENGLISH], 3), ...sections(GENERAL, 2)],
  },
  {
    id:'nu', title:'NU full test', targetId:'nu', durationMinutes:60, correctMarks:1, wrongPenalty:0,
    session:'2024–25 rules',
    note:'Bangla 20, English 20, general knowledge 20, Humanities subjects 40.',
    sections:[...sections([BANGLA, ENGLISH], 20), ...sections(GENERAL, 10), ...sections(HUMANITIES, 5)],
  },
  {
    id:'gst', title:'GST B unit full test', targetId:'gst', durationMinutes:60, correctMarks:1, wrongPenalty:0.25,
    session:'2025–26 rules',
    note:'Bangla 35, English 35, general knowledge 30.',
    sections:[...sections([BANGLA, ENGLISH], 35), ...sections(GENERAL, 11), ...sections(HUMANITIES, 1)],
  },
];

export const presetTotal = preset => preset.sections.reduce((sum, section) => sum + section.count, 0);

export function subjectPreset(subject, available) {
  const count = Math.min(20, available);
  return {
    id:'subject', title:`${subject} test`, targetId:'', durationMinutes:count, correctMarks:1, wrongPenalty:0,
    note:`${subject} only.`, sections:[{subject, count}],
  };
}

export function presetPool(questions, preset, admissions) {
  return questions.filter(question => !question.isSample &&
    targetMatches(question, {targetId:preset.targetId, group:preset.targetId ? 'Humanities' : ''}, admissions));
}

export function presetReady(questions, preset, admissions) {
  const pool = presetPool(questions, preset, admissions);
  return preset.sections.every(({subject, count}) => pool.filter(question => question.subject === subject).length >= count);
}

export function buildPresetExam(questions, preset, admissions) {
  const pool = presetPool(questions, preset, admissions);
  const selected = preset.sections.flatMap(({subject, count}) =>
    shuffled(pool.filter(question => question.subject === subject)).slice(0, count));
  if (selected.length !== presetTotal(preset)) throw new Error('There are not enough saved questions for this test. Open Question bank to load them.');
  const startedAt = Date.now();
  return {
    id:crypto.randomUUID(), questions:selected, answers:Array(selected.length).fill(null), index:0,
    negative:preset.wrongPenalty, correctMarks:preset.correctMarks,
    admission:{
      targetId:preset.targetId, targetName:admissions.targets.find(target => target.id === preset.targetId)?.name || '',
      unit:'', group:preset.targetId ? 'Humanities' : '', patternId:`preset-${preset.id}`, patternName:preset.title,
      session:preset.session || '', source:'Practice test built by this app; not an official paper',
    },
    durationMinutes:preset.durationMinutes, startedAt, deadline:startedAt + preset.durationMinutes * 60000,
  };
}
