# Admission targets and examination configuration

The default targets are NU and GST, in that order. The group selector starts with Humanities. Use the current official circular for the intended session when configuring university units or marking rules. The built-in setup is for MCQ preparation.

## Select a target

Question Bank, Practice and Examinations have an **Admission target / university** selector with preparation group, unit, question category and year controls. Choose NU, GST or a custom target you previously configured. Unit choices come from your configuration and saved question links. **All targets** includes unassigned questions and turns off the unit/group filters.

Preparation includes questions linked to the selected target and questions marked as common preparation. Unassigned questions are available under **All targets**. A blank unit/group on a preparation link indicates broad study relevance.

Previous-year mode matches the target, unit, group and year of a recorded occurrence. Choose **All groups** or **All units** to include occurrences with unspecified fields. Legacy NU/GST records need a source and year to enter this mode, and testing samples are excluded. Earlier JU-only questions and patterns are hidden from study selectors. Existing test snapshots and grade history can still be reviewed, and full backups keep the original data.

## Share questions without duplicating records

In Bank, leave the target on All targets, tick the question checkboxes, and use **Reuse questions for admission targets**. Select the target, optional unit and preparation group, then click **Link selected to target**. Repeat for another target. Alternatively, **Mark selected as common preparation** makes that same stored question available across targets for general subject study. These actions add links only; they never assert a previous-year occurrence.

All links reference the original question ID. Its bookmarks, attempts, progress and saved exam snapshots keep working. Target counts may overlap; they are not additional records. Importing identical question/answer/explanation content can also merge explicit links. Conflicting options/answers/explanations reject link merging for that duplicate. Original content and legacy metadata are never overwritten. There is no automatic correction or removal of old provenance.

## Additional question JSON fields

The ordinary fields in QUESTION_BANK.md still apply. Add these optional fields to an existing question object:

```json
{
  "common": false,
  "admissionTargets": [
    {"targetId": "nu", "unit": "", "group": "Humanities"},
    {"targetId": "gst", "unit": "", "group": "Humanities"}
  ],
  "previousYears": []
}
```

This is metadata to add to a complete question, not a standalone importable question. `common` is a boolean (default false). Arrays default empty and accept at most 100 entries each. Target IDs must be 1–60 lowercase ASCII letters/digits/hyphens, beginning with a letter/digit. Unit/group are optional strings up to 200 characters. Trimmed empty values mean unspecified. Duplicate links are removed.

A `previousYears` entry has `targetId`, optional `unit` and `group`, integer `examYear` (1900–2100), and nonblank `source` (up to 1000 characters). Populate it **only after checking the actual paper**; preserve its year, unit, group, shift/set and question number in the citation. The source can include a URL plus page/question identifiers. Sample questions (`isSample: true`) cannot carry previous-year records. Never infer an examination year from a website publication/upload year. A question can carry several independently checked occurrences without duplicating its content.

Old single-source fields (`university`, `admissionUnit`, `examYear`, `source`) still export/restore unchanged. Advanced chapter/topic/source-field filters remain available and combine with the target controls. The new target/occurrence controls are the preferred way to organize shared questions.

## Configure units, groups and examination patterns

Open **Bank → Reuse questions for admission targets → Configure universities, units and examination patterns**. Export the configuration, edit the JSON file, then **Validate & save configuration**. This is entirely local, works offline, and is included in Settings full backups. Configuration imports are limited to 1 MiB. Reopen Examinations after saving. Keep all existing target IDs; add custom targets after the priority targets rather than reusing an ID for a different institution.

The ready-made NU and GST B tests are built into the app and are separate from this configuration. Configured patterns appear under **Make your own test → More options**.

Initial configuration:

```json
{
  "version": 1,
  "targets": [
    {"id":"nu","name":"National University (NU)","units":[],"groups":["Humanities","Science","Business Studies"]},
    {"id":"gst","name":"GST Integrated Admission System","units":[],"groups":["Humanities","Science","Business Studies"]}
  ],
  "patterns": []
}
```

Each target requires a unique ID, nonblank name, and `units` / `groups` arrays of unique nonblank strings up to 200 characters. Up to 50 targets and 100 units/groups per target are supported. Keep the built-in `nu` and `gst` IDs. Custom target IDs can follow them. Use unit names verified for the relevant session.

Each pattern requires:

| Field | Meaning |
| --- | --- |
| id, name | Unique stable pattern ID (same ID syntax as targets), human-readable name |
| targetId | Existing configuration target ID |
| unit, group | Strings; nonblank values must occur in that target's units/groups arrays |
| session | String, e.g. the actual session copied from a circular; blank if not applicable |
| source | Nonblank reference text up to 1000 characters; label personal patterns explicitly |
| durationMinutes | Integer 1–180 |
| correctMarks | Positive number up to 100 |
| wrongPenalty | Nonnegative number up to 100; absolute marks deducted per wrong answer |
| sections | Nonempty array of distinct subjects, each with positive integer count |

Section subject names must match the app's question subjects. A section can optionally override `correctMarks` and `wrongPenalty`; otherwise it inherits the pattern values. Total questions must be at most 10,000; up to 50 sections and 200 patterns are supported. A pattern must be MCQ-only. If a real pattern has features the app cannot represent, keep it as a personal practice approximation and state that in its name/source.

This example shows settings for a **personal NU practice drill**. Add it to `patterns` to use this drill.

```json
{
  "id": "personal-nu-practice",
  "name": "Personal short NU preparation drill",
  "targetId": "nu",
  "unit": "",
  "group": "Humanities",
  "session": "",
  "source": "Personal practice settings; not an official admission pattern",
  "durationMinutes": 10,
  "correctMarks": 1,
  "wrongPenalty": 0,
  "sections": [
    {"subject": "বাংলা", "count": 5},
    {"subject": "English", "count": 5}
  ]
}
```

In Examinations, choose the target/group/unit, then select a configured pattern. Its exact subject counts, duration and marking apply; selected chapter/difficulty/source filters may further restrict the candidate pool. Shortages stop generation; the app never silently fills from another target, repeats a question or changes the distribution. Each question is selected once, even if it has several target/provenance links. Common preparation questions are eligible for preparation-mode tests, but do not enter previous-year-only tests.

Without a configured pattern, **Custom practice test — personal settings** retains the existing workflow. Its defaults are ordinary app settings, not university rules. Changing targets resets pattern selection and personal marking defaults so another target's rules are not carried across accidentally. Scores use the saved per-question marks; unanswered questions earn zero. Results and active tests snapshot target, pattern, session, source, selected questions and marking. Editing configuration later never recalculates old scores or resets a running test.

## Sources and acceptance

See QUESTION_SOURCES.md for researched official portals, question-collection links, verification limits and a safe curation workflow. No website is queried by the application; links are references for you to open separately while online.

Automated tests cover NU/GST filtering, shared records, occurrence-level filtering, duplicate-link merging, configurable subject distributions and scoring, insufficient pools, configuration backup/restore and offline model tests. Physical Android layout, downloads and performance still need a check on the intended phone.
