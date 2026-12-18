# Form Input Responsiveness

- Every new menu group must have a relevant icon in its group heading. Choose an icon not already used by another group; check existing group icons before adding one. Preserve icons when rendering role-specific or renamed groups.

- Keep academic year separate from exam/appraisal-cycle selectors. Select the year first and cascade the relevant records; do not combine the year into a cycle or exam label as a substitute for a separate selection.

- Every bulk-upload feature must include a downloadable Excel template beside the upload control. Keep template headers, required fields and sample values aligned with the actual importer; add a regression test for that contract. Apply this to all future upload pages.

- After adding or renaming menu pages covered by AI Help, run `node scripts/updateAiHelpPages.js` from `../backend-main` and include the generated `services/aiHelpPages.json` change. Keep workflow guidance and read-only lookup fields aligned with the actual controllers/models.

- Add-source actions must open the source page in a modal with `embedded=1`, without its navigation menu. Do not open a new browser tab. Refresh source options when the modal closes.

- Keep controlled draft inputs in an isolated editor component, below the page shell, navigation, reports and result grids. Do not debounce the visible input value or move ordinary typing into mutable refs.
- Memoize expensive sibling controls and result grids with stable callbacks, columns and options. A keystroke must not re-render the menu, a populated grid or unrelated cascading dropdowns.
- Keep search input local; perform requests on explicit Load or debounce only the request, never the displayed text. Cancel obsolete remote option requests.
- Save must consume the latest draft immediately, including when clicked directly after typing. Edit and reset must keep controlled inputs synchronized.
- For new or substantially changed data-entry pages, add a responsiveness regression test with a populated result grid: typing must not re-render navigation/results or trigger unrelated requests. Verify latest-value save, edit and reset behavior.
- AdmissionScholarshipEditor.jsx and AdmissionScholarshipMasterPage.test.jsx provide the current pattern and regression checks.
