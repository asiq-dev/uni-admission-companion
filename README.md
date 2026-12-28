# Admission Companion

A personal, frontend-only offline study app for one Bangladeshi university admission candidate with SSC and HSC Humanities backgrounds. No account, backend, remote database, API, npm install, or build step.

## Start studying

The app includes **586 original practice questions** for NU and GST Humanities: Bangla, English, Bangladesh and international affairs, civics, economics, history, geography, sociology, social work, logic and ICT. Every question has an explanation in Bangla. They were written by Claude, an AI model, and have not been reviewed by a teacher. [Coverage](SUBJECT_COVERAGE.md) · [Sources and checks](QUESTION_SOURCES.md)

**Past papers by year** links to NU and GST papers on their publisher's website. Papers you import yourself work offline. [Past papers](PAST_PAPERS.md)

1. Serve this folder over HTTP locally or HTTPS on an ordinary static host.
2. Open the app and wait for **Ready for offline study**. This confirms that the application files, fonts, icons, and question collections have been cached.
3. The bundled questions load by themselves the first time you open the app. [Subject coverage](SUBJECT_COVERAGE.md)
4. Choose **Take a test** for a ready-made test, or **Practise** to study without a time limit.
5. Open **How to use** (the **?** at the top) for a guide in Bangla or English.

### Interface language

All menus, buttons and messages are in Bangla. English test questions, their chapter names and the licence texts stay in English. The guide also has an English version. These documents use English names for the main controls:

| In this document | In the app |
| --- | --- |
| Take a test, Practise | পরীক্ষা দিন, অনুশীলন করুন |
| Question bank, Mistake book, Bookmarks | প্রশ্নব্যাংক, ভুলের খাতা, বুকমার্ক |
| Past papers by year | বিগত বছরের প্রশ্ন |
| Progress, Profile, Settings | অগ্রগতি, প্রোফাইল, সেটিংস |
| How to use | ব্যবহারের নিয়ম |
| Make your own test, More options | নিজের পরীক্ষা বানান, আরও অপশন |
| Ready for offline study | ইন্টারনেট ছাড়াই পড়া যাবে |
| Install on your phone, Install App | ফোনে ইনস্টল করুন, অ্যাপ ইনস্টল করুন |
| Request persistence | অনুরোধ করুন |
| Download full backup | সম্পূর্ণ ব্যাকআপ ডাউনলোড করুন |
| Restore a full backup, Validate backup | ব্যাকআপ ফিরিয়ে আনুন, ব্যাকআপ যাচাই করুন |
| Replace data and restore | হ্যাঁ, ফিরিয়ে আনুন |

Saved data and import files keep their original values, such as `English`, `ICT` and `Humanities`. `js/services/i18n.js` translates them for display.

A fresh dashboard shows zero attempts, zero completed tests, and an empty accuracy value. There are no fictional progress statistics.

After an app update downloads, close all app tabs and windows, then reopen online. New bundled questions load by themselves. Questions from the collections bundled before 28 December 2026 no longer appear in study screens. They stay in exports and full backups. Saved test results, bookmarks and progress stay in the local database. If a large export produces several parts, download and import each part. A hosted copy needs a new deployment of the static package. [Reuse notices](THIRD_PARTY_NOTICES.md)

## Run locally

Open a terminal **inside this folder**. With Python 3 installed:

```powershell
py -m http.server 8080 --bind 127.0.0.1
```

On macOS/Linux:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

On this Codex workstation, if `py` reports that Python is missing, the bundled runtime is also available:

```powershell
& "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe" -m http.server 8080 --bind 127.0.0.1
```

Visit **http://127.0.0.1:8080/**. Ctrl+C stops the static file server. You can also use VS Code's Live Server extension on `index.html`. This is only a static file server, not an application backend. Do not open the HTML using `file://`; JavaScript modules and service workers need an HTTP origin.

Use a consistent hostname and port: localhost, 127.0.0.1, a different port, and an HTTPS hostname each have separate local databases.

## Deploy to free HTTPS hosting

### GitHub Pages

This folder is the complete static site. Keep `index.html`, `manifest.json`, `service-worker.js` and `.nojekyll` at the repository root alongside `assets`, `css`, `data` and `js`.

1. Review and commit the changed files in this repository. Push the commit to the branch that publishes your existing Pages site.
2. For a first deployment, open **Settings → Pages** in GitHub, select **Deploy from a branch**, and select your branch and **/(root)**. [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. When deployment finishes, open your Pages address online. Once the update downloads, close all app tabs and installed windows, then reopen and wait for **Ready for offline study**.
4. Questions load by themselves on the first visit. When updating, keep the same Pages address and browser profile to keep your existing study data.

If you are moving from local testing to GitHub Pages, use **Settings → Download full backup** at the old address. At the new address use **Settings → Restore a full backup → Validate backup**. Restore replaces the current data at the new address, so back up any study there first.

### Netlify

Upload these static site files with [Netlify Drop](https://app.netlify.com/drop). Keep the app files at the top level and omit Git metadata. For updates, upload to the same site so returning students use the same browser storage. [Netlify manual deployment](https://docs.netlify.com/manage/projects/add-new-project/)

## Install on Android using Chrome

1. Open the production HTTPS address in regular **Chrome**, outside private/incognito mode or an in-app browser.
2. Stay online until **Ready for offline study** appears.
3. Open **Settings** using the gear, or **Profile → Settings**. Under **Install on your phone**, tap **Install App** and accept Chrome's installation dialog.
4. If Chrome has not supplied the prompt, follow the displayed instructions: **Chrome ⋮ menu → Add to Home screen → Install**. Wording varies; another browser may require its own Add to Home screen option. If the app is already installed, open its existing icon.
5. Open **Admission Companion** from the home screen. It should launch without the normal browser address bar and show the same questions/progress.
6. In Settings, tap **Request persistence**, then **Download full backup**. Confirm the backup exists in Downloads/Files and keep another copy somewhere safe.

Install dialogs are opened only after a deliberate tap; there are no automatic reminders or repeated prompts. A dismissed browser event is consumed once. Standalone launches and the browser's `appinstalled` event hide installation controls. Browsers cannot universally tell a normal tab whether an app was installed earlier; instructions remain available in that case. See [the browser installation API guidance](https://web.dev/learn/pwa/installation-prompt).

A plain HTTP LAN address (such as `http://192.168...`) does not enable Android service workers. Desktop localhost is allowed; localhost on the phone means the phone itself.

## Open and study offline

After the first successful online setup, enable airplane mode, **also turn Wi-Fi off**, close the app, and open its home-screen icon again. Check Dashboard, answer a practice question, and finish a short model test. Close/reopen and check the new progress. Practice sessions are temporary, but recorded answers persist; an active model test resumes with its original deadline.

All required scripts, styles, fonts, icons, and question collections are cached locally. Already imported questions, dashboard statistics, bookmarks, mistake retries, model tests, local-file imports, and backup/export/restore work offline. New deployments and initial installation require internet access. No external runtime requests are made.

## Full backup and restore

**Settings → Download full backup** saves one JSON file with the question bank, answer history, bookmarks, completed tests, per-question progress, profile/preferences, and any active test. Store it outside browser storage, and back up after significant study sessions and before updates or moving phones. Files are unencrypted; keep them private. Exports contain a format version and checksum to catch accidental corruption, not to authenticate a sender.

To restore, close other app windows/tabs, download a backup of the current data, choose the saved full-backup file in Settings, and tap **Validate backup**. Review the counts, then tap **Replace data and restore**. This replaces all current data with the backup, including its saved test deadline. Cancel leaves data unchanged. Invalid/unsupported files are rejected before writes; the replacement uses one transaction across all six stores, so a failed write rolls back. Restore accepts files up to 50 MB; keep backups within this limit. Very large histories still require device testing.

**Question bank → Export** saves questions only; it cannot restore progress. Original bank JSON files are imported through Question bank, not the full-backup restore control. Full backups can transfer records to a new phone/origin manually; there is no automatic sync.

## Question JSON format

Use a UTF-8 `.json` file containing an array, or an object with a `questions` array. Each question has four distinct options. **`correctAnswer` is a zero-based integer**: 0 is the first option and 3 is the fourth.

```json
{
  "questions": [
    {
      "subject": "English",
      "chapter": "Grammar",
      "topic": "Subject–verb agreement",
      "question": "Choose the correct sentence.",
      "options": ["She go home.", "She goes home.", "She going home.", "She gone home."],
      "correctAnswer": 1,
      "explanation": "The third-person singular subject takes goes in the simple present.",
      "university": "",
      "admissionUnit": "",
      "examYear": null,
      "difficulty": "easy",
      "isSample": true
    }
  ]
}
```

Required fields: `subject`, `question`, `options`, `correctAnswer`, `explanation`. Other fields above are supported and optional. `source` (reference text up to 1000 characters) and `language` (`bn`, `en`, `mixed`, or null) are also optional. See [QUESTION_BANK.md](QUESTION_BANK.md) for the complete format, five-question example, source rules, university-wise organization, and import reports. Omitted difficulty defaults to `medium`; omitted `isSample` defaults to `false`. Only add university/unit/year metadata when you know the question's source. Leave it blank or null for original exercises.

Supported subjects (copy these exact names):

- বাংলা
- English
- সাধারণ জ্ঞান
- বাংলাদেশ বিষয়াবলি
- আন্তর্জাতিক বিষয়াবলি
- সাধারণ বিজ্ঞান
- ICT
- মানসিক দক্ষতা
- সমাজবিজ্ঞান

Validation limits:

- Up to 20 MiB and 10,000 questions per import; split larger banks into files.
- Non-empty question (max 3000 characters), exactly four different non-empty option strings (max 1000 each), and non-empty explanation (max 5000).
- Chapter, topic, university, and admissionUnit: strings up to 200 characters.
- `examYear`: integer 1900–2100 or null. `difficulty`: `easy`, `medium`, or `hard`. `isSample`: boolean.
- All rows must validate before anything is imported. Validation reports row numbers; malformed files import nothing.
- Duplicate identity is SHA-256 of normalized **subject + question text**. Unicode NFC, case, and whitespace are normalized. Duplicates inside a file and existing-bank duplicates are skipped. Existing question content is not overwritten, even if options or explanations differ. Explicit target/provenance links may merge only when answer content matches; conflicts are reported. IDs are generated locally.

Question Bank supports subject/difficulty and chapter/topic/university/unit/year/language filters, text search including source references, expandable answer previews, and full-bank JSON export. Practice and model-test setup use the same additional filters. Import reports distinguish within-file/already-stored duplicates and conflicting answer content; existing content and legacy metadata are kept, while explicit admission links may be added to matching records. Export includes every stored question regardless of active filters and can be reimported. The bundled [sample file](data/sample-questions.json) is a complete format reference.

## Admission targets

NU and GST are the default Humanities preparation targets. Bank, Practice and Examinations expose target/group/unit selectors and support additional configured universities. Questions can serve multiple targets through links or common preparation. Sourced previous-year records use separate fields. Existing question IDs and student records are preserved.

See [ADMISSION_TARGETS.md](ADMISSION_TARGETS.md) for link/import fields, local configuration of units/groups and independent subject distributions/marking, and model-test generation. The ready-made NU and GST B tests follow the rules in SUBJECT_COVERAGE.md; the pattern configuration itself starts empty. See [QUESTION_SOURCES.md](QUESTION_SOURCES.md) for researched official portals and third-party question sources, including what could not be authenticated.

## Study features and calculations

**Practice:** Select a subject and how many questions you want. University, chapter, topic and order are under **More options**. Each session uses each selected question once. Selecting an option immediately saves one attempt, reveals the correct answer and explanation, and unlocks Next. Bookmarks can be toggled from the question. A practice session itself is temporary; recorded answers and bookmarks persist.

**Mistake Book:** Automatically includes any question whose latest saved attempt was incorrect, including submitted model-test attempts. A correct retry removes it from the active mistake book while preserving the full history. Review it from Practice, Home, or Profile. Bookmarks have a separate practice view.

**Model tests.** In **Examinations**, choose a ready-made test (Quick, NU, GST B unit or one subject), or open **Make your own test** to set the questions, time limit and marking. A ready-made test shows its rules before the clock starts. Use **Mark for review** to flag a question to return to. The test opens on a dedicated screen with a countdown, large answer choices, Previous and Next controls and a question navigator. Tap **Questions** to open the navigator on a phone. Answers and the current question are saved as you go. If you exit, **Resume test** in Examinations returns you to the saved question. The countdown uses the original deadline. Check your unanswered count before you submit, then view your score, results by subject, answers and explanations on the results page. You can show only wrong or unanswered questions. Each test keeps its original questions and marking rules.

One active test is saved with question snapshots, answers, and an absolute deadline. Reloading or navigating away does not reset or pause the timer. If time expires while the app is closed, reopening Exams submits it automatically. A unique result ID prevents duplicate results/history on repeated submissions. Use one app tab for an active test; simultaneous editing across tabs is not supported.

**Progress:** Total attempts and accuracy use saved practice answers plus answered questions from submitted tests; unanswered exam items are excluded from accuracy. Repeated attempts count separately. Subject bars show unique questions attempted / current bank questions, not syllabus mastery. Weak subjects are those below 60% on at least one attempt; small samples are labeled an early signal. Daily targets use Bangladesh time (Asia/Dhaka). Examination history opens the original stored review.

## Storage and privacy

All study data lives in IndexedDB database `admission-companion`:

| Store | Contents |
| --- | --- |
| questions | Validated question bank |
| history | Individual submitted answers |
| bookmarks | Saved question IDs |
| exams | Completed test scores and question/answer snapshots |
| progress | Per-question attempts, correct counts, and mistake status |
| settings | Name, university goal, daily target, theme, active test and admission configuration |

Writes are transactional and the UI reports success only after commit. Theme also has a localStorage mirror to apply it before page paint. Cache Storage holds application files, not study records. Data survives ordinary closes and restarts in the same browser profile/origin. Settings includes an optional persistent-storage request; the browser may decline it.

**Clearing site data, uninstall settings that clear storage, private browsing, or browser eviction can remove local records.** Keep full backups outside this browser and retain original question files. Ordinary application updates never clear IndexedDB or localStorage. This is a personal app, not an account service.

## Project structure

```text
admission-companion/
├── index.html
├── manifest.json
├── service-worker.js
├── css/
│   ├── styles.css                 # Shared theme and responsive foundation
│   └── study.css                  # Working practice/exam/bank interface
├── js/
│   ├── app.js                     # Routing, dashboard, progress, profile/settings
│   ├── practice.js
│   ├── examinations.js
│   ├── bank.js
│   ├── theme-init.js
│   ├── components/                # Shared navigation, icons, UI helpers
│   └── services/
│       ├── db.js                  # IndexedDB and atomic study writes
│       ├── questions.js           # Validation, duplicate identity, import/export
│       ├── analytics.js           # Derived real statistics
│       ├── exams.js               # Pure scoring calculation
│       └── theme.js
├── data/                          # Question collections and past-paper links
├── assets/
│   ├── fonts/                     # Inter, Noto Sans Bengali, licenses
│   ├── icons/                     # SVG and 192/512 PNG PWA icons
│   └── vendor/                    # Bootstrap 5.3.3 CSS and license
├── tests/                         # Browser flows and process-restart tests
├── README.md
├── QUESTION_BANK.md             # Authoring, exact JSON contract and examples
├── TESTING.md
├── THIRD_PARTY_NOTICES.md
└── preview-*.png
```

Views are rendered by small ES modules into the shared HTML shell. Hash routing works on static hosts without rewrite rules. Mistakes, bookmarks, and question bank are accessible under Practice/Profile, preserving the five main navigation destinations.

## Maintaining the offline cache

`service-worker.js` precaches every required application asset during installation. A failed asset prevents installation and displays a setup failure; no partial installation is presented as offline-ready. Application navigations and assets use the cached shell. Updates remain waiting while any app window/tab is open, avoiding a code change during practice or a test. Close all app windows/tabs and reopen to activate a downloaded update. Activation removes older application-file caches without deleting IndexedDB or localStorage. Initial installation claims the page so it can reopen offline.

When changing app files, bump `CACHE` in **service-worker.js** only. Reopen online to download the update, close all app windows/tabs, then reopen. There is no forced reload. Offline readiness is checked with the active worker; there is no duplicated UI cache version. Add newly required assets to `FILES`. Database schema changes need their own version upgrade in `db.js`. Never clear IndexedDB just to deploy an interface update.

## Tests and limits

See [TESTING.md](TESTING.md) for the actual browser checks, offline verification, and how to repeat them. The automated browser test is optional developer tooling; it is not an application dependency.

Automated desktop checks pass for the documented flows; the physical Android checklist in TESTING.md remains required before relying on the phone. Verification used desktop Microsoft Edge at mobile/desktop sizes, not a physical Android device or Safari/Firefox. The exam clock relies on the device clock; this is a personal study tool, not a proctored examination system. Screen-reader testing and a full accessibility audit have not been performed.
