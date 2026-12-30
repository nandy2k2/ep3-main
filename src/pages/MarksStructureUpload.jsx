// Bulk upload of marks structures for Marks structures and General marks structures. One row for each sub-component; the
// columns are the same as in Academic coordinator dashboard 2, so one file works in both places.
import React, { memo } from 'react';
import templates from './onboardingTemplates.json';
import { BulkUpload, readUpload, saveTemplate } from './OnboardingKit';
import { KIND, pmSend } from './PharmacyMarksShared';

const FILE = 'ac-structures';
const top = { 'Structure Name': 'Sample B Pharm theory 100', Kind: 'Pharmacy', Description: 'External 75, internal 25', 'Full Marks': 100, 'Scaled Full Marks': 100, 'Round Off': 'Yes', 'Overall Pass Marks': 50, 'Fail In Any Component': 'No' };
const row = (Component, marks, max, Set, sub, full, scaled, Questions) => ({ ...top, Component, 'Component Marks': marks, 'Component Pass Marks': '', 'Remedial Max Marks': max, Set, 'Sub Component': sub, 'Sub Full Marks': full, 'Scaled Marks': scaled, Questions });
export const SAMPLES = {
  pharmacy: [row('E', 75, '', 'Regular', 'Theory paper', 75, 75, 10), row('I', 25, 15, 'Regular', 'Sessional 1', 30, 15, 5), row('I', 25, 15, 'Regular', 'Assignment', 10, 10, 1), row('I', 25, 15, 'Remedial', 'Improvement test', 30, 25, 5)],
  general: templates[FILE].samples
};
export const guide = kind => [
  ['Structure Name', 'Required. Repeat it on every row of the structure. It must be a new name.'],
  ['Kind', `${KIND[kind].label}, or leave it blank.`],
  ['Description', 'Optional.'],
  ['Full Marks', 'Required. The component marks must add up to this.'],
  ['Scaled Full Marks', 'What the final total is scaled to. Blank means the same as Full Marks.'],
  ['Round Off', 'Yes or No. Yes rounds off the final marks.'],
  ['Overall Pass Marks', 'Pass marks of the final marks (out of Scaled Full Marks). Blank means overall pass or fail is not checked.'],
  ['Fail In Any Component', 'Yes or No. Yes: the student fails if they fail overall or in any component with pass marks.'],
  ['Component', kind === 'pharmacy' ? 'Required. E, M, I or V.' : 'Required. Any name, up to 20 components in a structure.'],
  ['Component Marks', 'Required. Marks of the component, the same on each of its rows.'],
  ['Component Pass Marks', 'Pass marks of the component. Blank means pass or fail is not checked in it.'],
  ['Remedial Max Marks', 'Optional. The most a remedial student can get in the component.'],
  ['Set', 'Regular or Remedial. Blank means Regular.'],
  ['Sub Component', 'Required. Its name, once in each component and set.'],
  ['Sub Full Marks', 'Required. Full marks used while entering marks.'],
  ['Scaled Marks', 'What it counts for. For each component and set, these must add up to Component Marks. Blank means the same as Sub Full Marks.'],
  ['Questions', 'Number of questions, 1 to 100. Blank means 1.']
].map(([Column, What]) => ({ Column, 'How to fill': What }));

const COLUMNS = [['name', 'Structure'], ['overallpassmarks', 'Overall pass'], ['failinany', 'Fail in any'], ['component', 'Component'], ['componentpassmarks', 'Pass marks'], ['set', 'Set'], ['subcomponent', 'Sub-component'], ['subfullmarks', 'Full marks'], ['scaledmarks', 'Counts as'], ['questions', 'Questions']];
const RESULT = [['name', 'Structure'], ['component', 'Component'], ['subcomponent', 'Sub-component']];

export default memo(function MarksStructureUpload({ kind, onClose, onDone }) {
  const { label, color } = KIND[kind];
  const check = async file => { const raw = await readUpload(FILE, file), out = await pmSend('post', '/structures/upload-check', { kind, rows: raw }); return { rows: out.rows.map((r, i) => ({ ...r, raw: raw[i] })) }; };
  // Sent together: rows of one structure must not be divided between two requests.
  const save = async (rows, progress) => { const out = await pmSend('post', '/structures/upload', { kind, rows: rows.map(r => r.raw) }); progress(100); return out.results; };
  return <BulkUpload title={kind === 'general' ? 'Upload general marks structures' : 'Upload marks structures'} note="One row for each sub-component. Repeat the structure name on its rows." color={color} columns={COLUMNS} resultColumns={RESULT}
    onTemplate={() => saveTemplate(FILE, `${label.toLowerCase()}_marks_structures_template`, SAMPLES[kind], { 'How to fill': guide(kind) })} check={check} send={save} onClose={onClose} onDone={onDone} />;
});
