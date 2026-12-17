export const COLLECTION_GROUPS = {
  language: 'Bangla and English',
  knowledge: 'General knowledge',
  subjects: 'Other subjects',
  admissions: 'Admission selections',
};

export const COLLECTIONS = [
  {
    id:'load-bd-ict', file:'bangladesh-hsc-ict', group:'subjects', title:'এইচএসসি আইসিটি · বাংলা অনুশীলন',
    count:108, note:'ছয় অধ্যায়ের প্রশ্ন, উত্তরব্যাখ্যা ও তথ্যসূত্র।',
    collection:'HSC ICT — বাংলা অনুশীলন',
  },
  {
    id:'load-bd-gk', file:'bangladesh-general-knowledge', group:'knowledge', title:'সাধারণ জ্ঞান · বাংলাদেশ',
    count:78, note:'বাংলাদেশের ভূগোল, ইতিহাস, সংবিধান, ঐতিহ্য ও আন্তর্জাতিক সম্পর্ক।',
    collection:'বাংলাদেশ — সাধারণ জ্ঞান অনুশীলন',
  },
  {
    id:'load-somaj', file:'somajgyaan-study', group:'knowledge', title:'Bangladesh studies and general knowledge',
    count:28, note:'SOMAJGYAAN questions with checked answers, Bangla explanations and references.',
    collection:'SOMAJGYAAN — reviewed Bangladesh studies and GK',
  },
  {
    id:'load-belebele', file:'belebele-reading', group:'language', title:'English comprehension',
    count:898, note:'Published Belebele passages and MCQs, with source keys and passage context.',
    collection:'Belebele — English comprehension',
  },
  {
    id:'load-bluck-bangla', file:'bluck-bangla', group:'language', title:'Published Bangla MCQs',
    count:1301, note:'BLUCK questions with source answer keys only.',
    collection:'BLUCK — published Bangla questions (key only)',
  },
  {
    id:'load-bd', file:'bangladesh-affairs', group:'knowledge', title:'Bangladesh affairs',
    count:785, note:'BLUCK questions with source answer keys only.',
    collection:'BLUCK — published Bangladesh affairs questions (key only)',
  },
  {
    id:'load-reading', file:'licensed-reading', group:'language', title:'Bangla reading comprehension',
    count:2875, note:'Licensed passage-based practice in Bangla.',
    collection:'Bangla-MCQ — licensed supplementary reading',
  },
  {
    id:'load-english', file:'english-vocabulary', group:'language', title:'English vocabulary',
    count:2000, note:'Supplementary vocabulary drills using WordNet.',
    collection:'WordNet — supplementary English vocabulary',
  },
  {
    id:'load-satt-humanities', file:'satt-humanities', group:'admissions', title:'NU and GST Humanities',
    count:12, note:'Selected Satt Academy excerpts. Exam and year claims remain unverified.',
    collection:'Satt Academy — selected Humanities excerpts',
  },
  {
    id:'load-sourced', file:'sourced-practice', group:'admissions', title:'Sourced admission practice',
    count:13, note:'Selected third-party NU and GST questions. Past-paper claims remain unverified.',
  },
  {
    id:'load-science', file:'science-practice', group:'subjects', title:'General science',
    count:3000, note:'Published SciQ questions in English with supporting text.',
    collection:'SciQ — published science practice',
  },
  {
    id:'load-arithmetic', file:'mental-arithmetic', group:'subjects', title:'Mental arithmetic',
    count:1500, note:'GSM8K word problems adapted to MCQs with worked answers.',
    collection:'GSM8K — published arithmetic foundations',
  },
  {
    id:'load-sociology', file:'sociology-practice', group:'subjects', title:'Sociology',
    count:166, note:'Published OpenStax questions and textbook context.',
    collection:'OpenStax — published Introduction to Sociology 3e practice',
  },
  {
    id:'load-ict', file:'ict-practice', group:'subjects', title:'ICT reference practice (English)',
    count:45, note:'Published OpenStax questions and textbook context.',
    collection:'OpenStax — published ICT practice',
  },
];
