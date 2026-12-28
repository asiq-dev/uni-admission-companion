# Humanities past papers

Open **Practice → Past papers by year**, the matching link in **Question bank** or **Examinations**, or `#/past-papers` directly. Desktop also has a Past papers navigation item.

Choose NU or GST, then the examination calendar year. The catalogue spans **2017–2026** and shows academic sessions separately. The table lists the selections currently available.

Opening the module or changing university selects the newest year with saved questions or an available local selection, so an empty current-year slot does not hide the existing material. You can still select every year manually.

## Current coverage

No past-paper questions are bundled. The page links to papers on Satt Academy for NU 2025 and GST B unit 2023, 2025 and 2026. These links need internet, and the papers have not been compared with originals. Satt Academy's terms do not allow copying its content into this app.

Questions you import with an examination year appear under that year and work offline. You can then practise them or build a custom test.

## Year status

- **N saved**: questions already in this browser for the selected university/year.
- **online paper**: a link to the paper on the publisher's website.
- **Not collected**: no bundled paper for that year. This is not a claim that no examination occurred.
- **Not held**: a historical gap for this specific examination category. GST's combined system began with the 2020–21 session, in 2021; 2017–2020 are not GST examination years. NU regular affiliated-college honours admissions used SSC/HSC results during 2017–2024, with the test returning in 2025. This does not describe separate NU on-campus programmes or honours course examinations.

Historical references: [GST application launch, March 2021](https://www.dhakatribune.com/bangladesh/education/242655/uniform-admission-test-application-process-begins), [NU admission test return, June 2025](https://www.jagonews24.com/en/education/news/83693). Publisher listings are linked in the module. Links require internet; bundled metadata and saved questions work offline after **Ready for offline study**.

## Adding real papers

Use the JSON schema in [QUESTION_BANK.md](QUESTION_BANK.md). A question can have multiple `previousYears` entries. Each must include the exact `targetId` (`nu` or `gst`), `unit`, `group: "Humanities"`, numerical examination `examYear` and a real source. Existing question identities can be reused across occurrences without copying records. The module uses these explicit links to find questions for the chosen year. A claim conflicting with a historical gap is shown with a warning.

Publisher links are listed in `data/past-papers.json`. Do not fill missing years with generated questions or course-exam samples.

After an update, close all app tabs/windows and reopen; wait for **Ready for offline study**. Never clear site data to update. Download a full backup regularly. The catalogue does not change the IndexedDB schema or delete student data.
