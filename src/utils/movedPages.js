// Pages that moved to another menu group. Saved menu access rules still carry the old group, so they are read with the new
// one. A heading or title that somebody chose themselves is kept.
const FROM = { '/onboarding/course-assessment': [['Onboarding', 'Menu System'], 'Menu Master', 'Subject Entry'], '/onboarding/teacher-subjects': [['Onboarding', 'Menu System'], 'Menu Master'], '/onboarding/practical-batch-new': ['Onboarding', 'Menu Master'], '/onboarding/exam-duty': ['Onboarding', 'Menu Master'], '/syllabus-ayurveda': ['Academic Configuration', 'Menu Master', 'Syllabus entry new'] };
for (const [group, pages] of [['Menu Students', ['students', 'fees-assign', 'student-gr', 'student-leave-request', 'student-remark', 'material-download', 'question-paper-view', 'question-bank-view', 'query']], ['Menu Teacher', ['homework-assign', 'homework-check', 'admin-attendance', 'question-paper-entry', 'social-detail', 'student-health-history', 'student-meeting', 'student-counselling', 'teacher-registration', 'material-upload', 'question-bank-entry', 'assign-mentorship']], ['Menu Utility', ['query-view']], ['Reports', ['admin-attendance-report']]]) for (const p of pages) FROM[`/onboarding/${p}`] = ['Onboarding', group];
const low = v => String(v || '').trim().toLowerCase();
export function movedRule(rule) {
  const m = FROM[low(rule?.path)]; const old = m ? [].concat(m[0]).map(low) : []; if (!old.includes(low(rule?.menugroup))) return rule;
  const own = rule.groupname && !old.includes(low(rule.groupname)); return { ...rule, menugroup: m[1], groupname: own ? rule.groupname : m[1], title: m[2] || rule.title };
}
