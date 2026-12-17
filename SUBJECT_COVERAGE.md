# Subject coverage and collections

Admission Companion prioritizes **National University (NU)** and **GST Humanities**. The static release includes **12,809 study questions and 16 testing samples**. Open **Question bank → Question collections** to see the number bundled and saved for each collection.

| Collection | Questions | Scope and answer support |
| --- | ---: | --- |
| এইচএসসি আইসিটি · বাংলা অনুশীলন | 108 | Original Bangla MCQs across the six NCTB HSC ICT chapters, each with an explanation and reference. |
| সাধারণ জ্ঞান · বাংলাদেশ | 78 | Original Bangla MCQs on Bangladesh's geography, liberation history, constitution, heritage and role in international organizations. |
| Bangladesh affairs | 785 | Published BLUCK questions with the supplied key. Detailed rationales and original papers were unavailable in the release. |
| Bangladesh studies and general knowledge | 28 | Reviewed SOMAJGYAAN questions with Bangla explanations and linked references. |
| Published Bangla MCQs | 1,301 | BLUCK Bangla language/literature with the supplied key. |
| Bangla reading comprehension | 2,875 | Bangla-MCQ passages with the supplied key and selected passage evidence. |
| English comprehension | 898 | Belebele passages, published keys and passage context. |
| English vocabulary | 2,000 | WordNet definition drills with comparisons of the options. |
| General science | 3,000 | Published SciQ questions in English with the supplied support. |
| Mental arithmetic | 1,500 | GSM8K arithmetic exercises adapted to MCQs with worked solutions. |
| Sociology | 166 | OpenStax questions with published keys and textbook context. |
| ICT reference practice (English) | 45 | Published OpenStax information systems questions with textbook context. |
| NU and GST Humanities | 12 | Limited Satt Academy excerpts with source keys and editorial explanations. Exam and year labels are publisher claims. |
| Sourced admission practice | 13 | Earlier NU and GST starter excerpts with source keys and editorial explanations. |
| Testing samples | 16 | Sample records in **Add your own questions**. |

All new practice questions are stored once with preparation links to both targets. The new ICT and general knowledge collections use subjects `ICT` and `সাধারণ জ্ঞান`. They have chapter and topic labels and appear in the preparation filters. Year-specific material is in [Past papers by year](PAST_PAPERS.md).

The broad world geography and U.S. history/government packs have been retired from the study library. Existing copies on a device remain in exports and full backups, with applicable [reuse notices](THIRD_PARTY_NOTICES.md). Older submitted tests and attempts are preserved.

## Sources and verification

- **ICT and Bangladesh general knowledge:** the source for each key is linked on the question. See the chapter outline and topic references in [Question sources](QUESTION_SOURCES.md). Run `python tools/build_bangladesh_study.py` to rebuild the two packs offline from the Bangla TSV files.
- **BLUCK:** [authors' repository](https://github.com/minhaj1403/bluck), commit `35f702db14eda56905049e214fc4dfa47d00e245`. The authors declare the dataset CC BY-SA 4.0 in their [paper](https://arxiv.org/html/2505.21092v2). The 2,086 included source-key rows exclude invalid rows and duplicate or conflicting answer groups.
- **SciQ:** [publisher release](https://allenai.org/data/sciq), CC BY-NC 3.0. Included rows have four choices and a supporting paragraph containing the published answer.
- **GSM8K:** [original release](https://github.com/openai/grade-school-math), MIT. Included rows have integer answers. The converter validates the arithmetic annotations, keeps the worked solutions and adds numeric options.
- **OpenStax:** [publisher repositories](https://github.com/openstax), CC BY-NC-SA 4.0 for the archived editions. Sociology and ICT use published key entries and matching textbook sections. Context selection is mechanical.

See [Question sources](QUESTION_SOURCES.md) for the reading, vocabulary, admission and reviewed Bangladesh collections. Difficulty is a study setting for choosing questions and has no measured admissions calibration.

## Study offline

1. After updating and reopening online, wait for **Ready for offline study**. Keep using the same website address and browser to retain local progress.
2. In **Question bank**, click **Load collection** beside the collection you want. Wait for the saved count. A second import reports duplicates.
3. Click **Browse → Practise collection** for randomized practice or **Browse → Create a test** for a timed test. Select **NU** or **GST** and keep the question category set to **Preparation + common questions**.
4. Use **Settings → Download full backup** to save questions and study progress together. A question-only export can provide multiple importable files.
