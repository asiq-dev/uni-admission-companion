// The interface is written in Bangla. Saved data, imports and links keep their original values,
// so older questions, tests and backups still work. Translate those values only when showing them.
const LABELS = {
  'English':'ইংরেজি', 'ICT':'তথ্য ও যোগাযোগ প্রযুক্তি',
  'English — Grammar, Vocabulary and Reading':'ইংরেজি — ব্যাকরণ, শব্দভান্ডার ও পাঠ',
  'Humanities':'মানবিক', 'Science':'বিজ্ঞান', 'Business Studies':'ব্যবসায় শিক্ষা',
  'National University (NU)':'জাতীয় বিশ্ববিদ্যালয় (NU)', 'GST Integrated Admission System':'গুচ্ছ (GST) সমন্বিত ভর্তি',
  'All targets':'সব ভর্তি পরীক্ষা', 'Custom personal practice':'নিজের মতো অনুশীলন',
  // Names saved in tests taken before the interface was in Bangla.
  'Quick test':'ছোট পরীক্ষা', 'NU full test':'NU পূর্ণ পরীক্ষা', 'GST B unit full test':'GST B ইউনিট পূর্ণ পরীক্ষা',
  '2024–25 rules':'২০২৪–২৫ সালের নিয়ম', '2025–26 rules':'২০২৫–২৬ সালের নিয়ম',
  'Practice test built by this app; not an official paper':'এই অ্যাপের বানানো অনুশীলনী পরীক্ষা, আসল প্রশ্নপত্র নয়',
  easy:'সহজ', medium:'মাঝারি', hard:'কঠিন',
  bn:'বাংলা', en:'ইংরেজি', mixed:'বাংলা ও ইংরেজি',
};
const GROUPS = ['Humanities', 'Science', 'Business Studies'];

export const label = value => Object.hasOwn(LABELS, value) ? LABELS[value] : value;
// A group typed in Bangla must match the value saved in question links.
export const groupValue = text => GROUPS.find(group => LABELS[group] === text.normalize('NFC')) || text;
export const digits = value => String(value).replace(/\d/g, digit => '০১২৩৪৫৬৭৮৯'[digit]);
export const number = value => digits(Number(value).toLocaleString('en-IN'));
export const formatDate = (time, options) => new Intl.DateTimeFormat('bn-BD', {timeZone:'Asia/Dhaka', hourCycle:'h23', ...options}).format(time);
// Messages from the browser itself are in English, so introduce them in Bangla.
export const errorText = error => error instanceof SyntaxError ? 'ফাইলটি সঠিক JSON নয়।' :
  error instanceof TypeError && /fetch|network|load failed/i.test(error.message) ? 'ইন্টারনেট সংযোগ পাওয়া যায়নি।' :
  /[\u0980-\u09ff]/.test(error?.message || '') ? error.message :
  `একটি সমস্যা হয়েছে${error?.message ? ` (${error.message})` : ''}।`;
