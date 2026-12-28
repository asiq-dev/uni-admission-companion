// Bump this name whenever app-shell files change. IndexedDB is not affected.
const CACHE = 'admission-companion-v21';
const FILES = [
  'data/past-papers.json', 'data/sample-questions.json',
  'data/bangla.json', 'data/english.json', 'data/bangladesh.json', 'data/international.json', 'data/civics.json', 'data/economics.json', 'data/history.json', 'data/geography.json', 'data/sociology.json', 'data/social-work.json', 'data/logic.json', 'data/ict.json',
  'css/exam.css', 'js/exam-session.js', 'js/guide.js', 'js/services/bundled.js', 'js/services/exam-presets.js', 'js/services/i18n.js',
  'js/components/bank-collections.js',
  'js/services/study-notices.js',
  'js/past-papers.js', 'PAST_PAPERS.md',
  './', 'index.html', 'QUESTION_BANK.md', 'ADMISSION_TARGETS.md', 'QUESTION_SOURCES.md', 'manifest.json', 'css/styles.css', 'css/study.css',
  'js/theme-init.js', 'js/app.js', 'js/practice.js', 'js/examinations.js', 'js/bank.js',
  'js/components/admission-controls.js', 'js/components/question-filters.js', 'js/components/icons.js', 'js/components/navigation.js', 'js/components/ui.js',
  'js/services/theme.js', 'js/services/db.js', 'js/services/questions.js', 'js/services/analytics.js', 'js/services/exams.js',
  'js/services/subjects.js', 'js/services/admissions.js', 'js/services/install.js', 'js/services/backup.js',
  'js/services/bank-notices.js', 'THIRD_PARTY_NOTICES.md',
  'js/services/subject-notices.js', 'js/services/question-export.js',
  'SUBJECT_COVERAGE.md',
  'assets/vendor/bootstrap.min.css', 'assets/fonts/Inter.ttf', 'assets/fonts/NotoSansBengali.ttf',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      // Installation fails as a whole if any required file cannot be cached.
      await cache.addAll(FILES.map(file => new Request(new URL(file, self.registration.scope), {cache:'reload'})));
      // Updates wait until all app windows close. Never swap code during a test.
    } catch (error) { await caches.delete(CACHE); throw error; }
  })());
});
self.addEventListener('message', event => {
  // Report readiness only from the active, fully installed worker (no version duplication in the UI).
  if (event.data === 'OFFLINE_STATUS') event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const files = await Promise.all(FILES.map(file => cache.match(new URL(file, self.registration.scope))));
    event.ports[0]?.postMessage({ready:files.every(Boolean), version:CACHE});
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('admission-companion-') && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (event.request.mode === 'navigate') return (await cache.match(new URL('index.html', self.registration.scope))) || fetch(event.request);
    return (await cache.match(event.request, {ignoreSearch:true})) || fetch(event.request);
  })());
});
