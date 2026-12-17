# Question sources and verification

## Bangla HSC ICT and Bangladesh general knowledge

The app includes **108 original Bangla ICT MCQs** arranged by the six chapters in the [NCTB HSC ICT outline](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-nctb/2026/9/78491622-b852-466c-af8b-783718732428.pdf). Individual questions link references such as [the HTML specification](https://html.spec.whatwg.org/), [the GNU C manual](https://www.gnu.org/software/c-intro-and-ref/manual/c-intro-and-ref.html) and [SQLite](https://www.sqlite.org/lang_select.html).

The **78 original Bangla general knowledge MCQs** use references including the [Bangladesh national district list](https://bangladesh.gov.bd/views/district-list/), [Banglapedia](https://en.banglapedia.org/), the [Bangladesh Constitution](https://bdlaws.minlaw.gov.bd/act-367.html), [UNESCO's Bangladesh listings](https://whc.unesco.org/en/statesparties/BD/) and the [UN admission resolution](https://digitallibrary.un.org/record/189825).

Both collections are supplementary NU/GST Humanities preparation. Each MCQ includes a keyed answer, original Bangla explanation and linked reference. No university, unit or examination year is assigned to these questions as their provenance. Build the JSON files from the source TSVs with `python tools/build_bangladesh_study.py`.

## English comprehension and reviewed Bangla study collections (9 December 2026)

**Belebele — English comprehension** contains **898** published questions. Bandarkar and coauthors released the English split under CC BY-SA 4.0. The app retains the passages, prompts, options and answer keys, with the original passage link on each question. Two of the 900 source rows had duplicate choices and were omitted. Feedback shows the publisher's key and a passage excerpt chosen by text overlap. Answer from the displayed passage. [Author dataset release](https://huggingface.co/datasets/facebook/belebele) · [Licence and publication](https://github.com/facebookresearch/belebele#license)

**SOMAJGYAAN — reviewed Bangladesh studies and GK** contains **28** questions in Bangla from Shifa and coauthors' published dataset. It covers Bangladesh affairs, regional and international topics, and general science. Each preserved source key was checked against the linked reference and has a short Bangla explanation written for this app. The authors' dataset card declares the MIT licence. [Author dataset release](https://huggingface.co/datasets/farihashifa/SOMAJGYAAN) · [Research publication](https://aclanthology.org/2025.findings-ijcnlp.134/)

Both collections are supplementary preparation shared across NU and GST Humanities. Find **English comprehension** and **Bangladesh studies and general knowledge** in Question bank. Load a collection, choose **Browse**, and then **Practise collection** or **Create a test**.

Run `python tools/build_admission_study_collections.py` to rebuild the two banks offline from the pinned source snapshots. `tools/somajgyaan-review.json` records the reviewed source records, keys, references and explanations. Exports and backups retain attribution. See [reuse notices](THIRD_PARTY_NOTICES.md).

## Selected public Satt Humanities excerpts — 17 November 2026

`data/satt-humanities.json` adds **12 short questions: NU 3 and GST 9**. The pack is separately selectable as **Satt Academy — selected Humanities excerpts**. The questions cover Bangla language and literature and Bengal history. Bangla editorial explanations were written for this app; source explanations were not copied. Keys/options are retained from public individual question pages. Neither historical-paper authenticity nor independent expert verification is claimed. Difficulty defaults to medium and is not calibrated.

The fixed selection considered individual public pages linked by publicly indexed Humanities listings. Each included stem plus all four options contains at most 22 whitespace-delimited words. Six candidates failed the short-excerpt/four-distinct-options checks; five were already in the older sourced pack; three need further answer review; one contains a suspected book-title spelling problem and was excluded. **15 included + 15 excluded = 30 candidates.** This is a limited attributed personal-study excerpt selection, not a complete website bank, an open licence for Satt content or permission to bypass login/paywalls. No source explanation or full paper was reproduced. Source references and the exact review/audit trail remain available.

Inputs: `tools/satt-local-manifest.json`, `tools/satt-local-candidates.json`, `tools/satt-humanities-review.json`. The first two are collection/review snapshots; only the locked, selected editorial reviews become questions. Rebuild offline with `python tools/build_satt_humanities.py`; no runtime network or external API is used. `data/satt-humanities-audit.json` records every outcome, source content hash, source key and included question ID. The imported records carry source URLs, the publisher listing title, editorial/verification labels and target preparation links. University and year fields remain blank/null, and `previousYears` stays empty. GST B is a preparation-unit link from the reviewed source listing.

Load **Question bank → NU and GST Humanities → Load collection**, or choose `data/satt-humanities.json` through **Validate & import**. Then select your target, **Preparation + common questions**, and the collection in Practice or Examinations. NU has three questions in this selection, so use a three-question custom test or combine with other collections. Reimports skip duplicates and do not overwrite content/progress. This import is explicit on each device; app-file updates alone do not import it.

The current additional-subject collection is documented in [SUBJECT_COVERAGE.md](SUBJECT_COVERAGE.md): **6,880 published questions/problems** across Bangla, Bangladesh affairs, science, arithmetic, sociology, ICT and US-focused international history/government. BLUCK retains source keys with an explicit missing-rationale notice; no detailed explanations or original examination provenance were invented. Other packs preserve supplied support/worked solutions or label related textbook context. All source/verification limitations remain attached to records. The earlier research and collections below remain relevant; their historical counts refer to those particular packs.

No previous-year questions were generated, bulk copied or automatically imported. The references below are for deliberate source collection. A real publisher page is not proof that every question on it was asked in the claimed examination.

## Official sources for admission rules and original-paper verification

| Target | Primary source | Check result |
| --- | --- | --- |
| GST | [GST admissions](https://gstadmission.ac.bd/) | Portal and the indexed [prospectus URL](https://gstadmission.ac.bd/assets/pdf/docs/GST_Admission_Prospectus_2025_26.pdf) returned 403 to the research browser. Do not infer rules from inaccessible documents or similarly named unofficial domains. |
| NU | [National University](https://www.nu.ac.bd/) and [official admissions](https://www.nu.ac.bd/admissions/) | Official university notice listings were discoverable; admissions page exposed no readable content to the research browser. No official original-question archive was verified. |

Use the official current-session circular and any original paper released by the university/admission authority. The application deliberately includes **no prefilled official distribution/penalty** from these partially accessible sources.

## Question material found online

| Target/material | Source found | Status and use |
| --- | --- | --- |
| GST question collection | [Satt Academy GST collection](https://sattacademy.com/admission/gucch-biswbidzalygst) | Accessible third-party page with separate unit/session listings, including Humanities-labeled sets. Treat labels and solutions as claims until checked against the original paper. |
| NU question collection | [Satt Academy NU MCQ bank](https://sattacademy.com/ques-bank/national-university/mcq) | Accessible third-party collection covering different groups. The generic page can show non-Humanities material; filter carefully and verify each paper's identity. |
| NU Humanities original practice material | [Prothom Alo: Humanities model test 2](https://www.prothomalo.com/education/examination/3i9180wukm) | Publisher's own accessible model-test article, credited to lecturer Mahmud Bin Amin. This is identifiable authored practice material, **not a university previous-year paper or an official pattern**. The publication is a source for the model questions themselves. |

Satt Academy also advertises an AI explanation feature, so its explanations must not be treated as official university answer keys. No collection's claim of complete or accurate answers was independently verified. The original authored model-test page is the clearest publisher-attributed question source located in this search; it does not solve the separate task of authenticating historical papers.

## Curation workflow

1. Obtain the complete paper with its header showing university/system, unit, group (if applicable), session, date and shift/set. Check it against official notices or a reliable original scan. Do not confuse a coaching model test with an examination paper.
2. Keep a local copy and record its exact URL/title, page/question number and set/shift in source. Confirm the question and four options against the image; OCR can corrupt Bangla letters, punctuation and option order.
3. Check the answer using an official key when available; otherwise record the solution's author/reference and verify the explanation separately. Resolve disputed answers before import. Do not label a publisher's key official.
4. Add a previousYears record only after the actual occurrence is checked. Use admissionTargets for general preparation suitability and common for shared subject practice. Leave unknown university/year/source metadata blank instead of guessing.
5. Convert only checked material into the documented JSON format. Keep detailed explanations, use zero-based answer indexes, import a small batch, and review it in Bank/Practice before larger imports.
6. Retain source files and full student backups privately. The source websites are not runtime dependencies, and nothing is synchronized or fetched by the study app.

## First sourced practice pack — 17 November 2026

`data/sourced-practice.json` contains **13 selected short excerpts** from individual Satt Academy pages: seven NU and six GST preparation questions. It is a small starter collection, not a complete internet bank or an authenticated previous-year archive.

Use **Question bank → Sourced admission practice → Load collection**, or download/import the JSON. It appends questions; existing questions, bookmarks and progress are preserved. Practice already offers random question order. A target's normal Humanities preparation view includes that target's linked questions. Other general subject questions can be shared with the existing reuse controls.

The displayed question stems/options are short excerpts from the linked individual pages. Each excerpt is limited to 22 words across its stem and options. Options have been deterministically reordered and answer indexes recalculated. Website explanations were not copied. All explanations in this pack are **Admission Companion editorial explanations**, identified as such in each record. Structural checks and editorial key mapping do not certify a university's official answer key.

University/unit/year fields and previousYears are deliberately empty: source-site exam labels were not checked against original papers. Admission target links indicate preparation relevance only. `data/sourced-practice-audit.json` lists individual source URLs, retrieval date, excerpt counts, content hashes and inclusion/exclusion decisions. The overlapping prefix-meaning question was excluded. Passage-dependent questions without their passage, a spelling question without a correct option, and ambiguous sentence-choice items were not selected.

A complete copy of a commercial/copyrighted question-bank collection is not included. Further bulk expansion needs a reusable licensed export or source material the user is authorized to supply, with enough information to check answers and explanations. The one-time `tools/collect_source_candidates.py` only reads a fixed small review manifest, does not follow pagination, stops at sign-in/HTTP failures, and never runs inside the app. Its candidate output cannot be imported as a question bank before editorial review.

### Larger datasets investigated

- [BnMMLU](https://huggingface.co/datasets/samanjoy2/BnMMLU): a broad MCQ benchmark with a sign-in/acceptance gate; no file access was attempted around that gate. Its documented schema lacks detailed explanations and original exam provenance. It was not imported.
- [Hishab Bangla MMLU](https://huggingface.co/datasets/hishab/bangla-mmlu): mixed examination questions; the inspected metadata did not declare a dataset license, and the visible schema lacked detailed explanations/provenance. It was not imported.
- [SOMAJGYAAN](https://huggingface.co/datasets/farihashifa/SOMAJGYAAN): author metadata declares MIT, but the visible data has no explanations and contains apparent key issues (for example the Mughal-era name of Dhaka is keyed to a different city name). It was not bulk imported.
- [BanglaMedQA](https://huggingface.co/datasets/Oni279/BanglaMedQA): CC BY-SA 4.0 metadata and source exam labels/explanations, but the downloaded medical-admission CSV was biomedical rather than Humanities English/GK. It was inspected and not added to the brother's Humanities bank. The separate translated medical benchmark was not mistaken for authentic admission papers.

These findings explain why downloading thousands of rows blindly would not satisfy the earlier quality/provenance requirements. No gated dataset was accessed, no complete proprietary bank was copied, and no missing university/year/source or explanation was invented to inflate the bank.

## Larger licensed supplement — 17 November 2026

The app includes **2,875 licensed Bangla reading-comprehension exercises** in `data/licensed-reading.json` for shared NU/GST preparation.

### Source, permission and attribution

- Publisher: [Zenodo record 13764773](https://zenodo.org/records/13764773), DOI [10.5281/zenodo.13764773](https://doi.org/10.5281/zenodo.13764773).
- Creator names supplied by the publisher: **Shahriar-Hossain-Opu; Software-Machine-Intelligence-Lab**.
- Release: **Bangla-MCQ Dataset v-0.0.1**, published 15 September 2024, the archived repository release from the research project later described as NOIRBETTIK. The later repository/paper is not substituted for the pinned source.
- The publisher metadata declares **Creative Commons Attribution 4.0 International (CC BY 4.0)**: [license](https://creativecommons.org/licenses/by/4.0/). This is an openly downloadable release; no sign-in, CAPTCHA or access restriction was bypassed.
- Publisher archive checksum: `md5:22f53678baa2a5957d55309b2d8ff5bf`; verified against the downloaded file before processing.
- Raw archive and exact publisher metadata are retained under `data/source-material/`. The creator/license/changes notice is in `data/source-material/bangla-mcq-attribution.txt`, cached offline. Every imported question also retains attribution, license URL, release URL and worksheet row in its source field, so export/full backup preserve them.

The source corpus supplies passages and MCQs for supplementary reading practice.

### Selection and verification

Only the original Bangla worksheet is used. The parallel English translation is not counted again or added as independently verified English material. Of **3,818 nonblank source rows**, **2,875 unique records** are included and **943** are excluded. A further 971 formatted but empty worksheet rows are accounted for separately. Exclusions:

| Reason | Source rows |
| --- | ---: |
| Source-keyed answer text absent from passage | 142 |
| More than one answer option text found in passage | 361 |
| Conflicting duplicate question/answer records; all conflicting variants excluded | 34 |
| Duplicate answer options | 217 |
| Negative/ambiguous stem token requiring manual reasoning review | 175 |
| Missing required passage/question/option | 5 |
| Repeated identical record | 9 |
| **Nonblank rows excluded** | **943** |

The conversion preserves source passage, stem, option text and keys. It attaches the passage to each question so random practice remains self-contained, adds a supplementary label, and produces a deterministic editorial explanation quoting a passage sentence containing the keyed answer. No source questions or answer keys were generated or silently corrected. All four options must be distinct, and only the keyed option may match the passage. These checks are **structural/textual evidence checks, not independent expert semantic review**. A source key can still be wrong or the passage itself outdated; the per-question labels say so. The app's medium difficulty is a default, not an upstream difficulty assessment.

`data/licensed-reading-audit.json` accounts for every workbook row, with decisions and source hashes. `tools/build_licensed_reading_bank.py` reproduces the pack offline from the pinned archive and metadata. It verifies the publisher checksum and license declaration and rejects conflicting duplicates rather than guessing which key is correct. No runtime backend, external API or live scraping was added.

### Using the larger collection

1. Allow the application update to download online, close all its windows/tabs, and reopen.
2. Open Question bank and load **Bangla reading comprehension**. It appends records; existing questions, bookmarks, attempts and exam history remain.
3. In Practice, choose NU or GST and Humanities, expand the additional filters, and choose **Bangla-MCQ — licensed supplementary reading** under Question collection. Keep Random order and start.
4. The same collection filter is available in model-test setup. These are personal reading drills unless you deliberately select a separately configured pattern. No official university marks distribution is implied.

The question JSON is about 12 MiB, so the first offline-cache setup/update needs a larger download.

## English vocabulary and archived geography

**English vocabulary** contains **2,000** reusable, definition-based WordNet exercises with source-linked explanations. They use [Princeton WordNet 3.0](https://wordnet.princeton.edu/) under the [WordNet licence](https://wordnet.princeton.edu/license-and-commercial-use). The build matches keys to source senses and excludes known synonym distractors. Use the specific sense given in the question.

The previous 945-question geography pack has been retired in favor of Bangladesh general knowledge. Prior imports are kept in the device's data and in full backups and exports. Its [Countries snapshot](https://github.com/mledoze/countries/tree/fa4f62182d19ff4f8b325cde6387c9cd9d80955a) and adapted database remain under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Archive files, hashes and the offline converter are retained in the development workspace. See [reuse notices](THIRD_PARTY_NOTICES.md).
