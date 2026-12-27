// Pages that moved to another menu group. Saved menu access rules still carry the old group, so they are read with the new
// one. A heading or title that somebody chose themselves is kept.
const FROM = { '/onboarding/course-assessment': ['Onboarding', 'Menu System', 'Subject Entry'], '/onboarding/teacher-subjects': ['Onboarding', 'Menu System'], '/onboarding/practical-batch-new': ['Onboarding', 'Menu Master'], '/onboarding/exam-duty': ['Onboarding', 'Menu Master'], '/syllabus-ayurveda': ['Academic Configuration', 'Menu Master', 'Syllabus entry new'] };
const low = v => String(v || '').trim().toLowerCase();
export function movedRule(rule) {
  const m = FROM[low(rule?.path)]; if (!m || low(rule.menugroup) !== low(m[0])) return rule;
  const own = rule.groupname && low(rule.groupname) !== low(m[0]); return { ...rule, menugroup: m[1], groupname: own ? rule.groupname : m[1], title: m[2] || rule.title };
}
