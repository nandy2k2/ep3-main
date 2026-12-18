export const coordinatorSections = [
  { key: 'assessment', title: 'Assessment', description: 'Active component weightages must total exactly 100%.' },
  { key: 'workload', title: 'Workload', description: 'An active faculty assignment is required.' },
  { key: 'syllabus', title: 'Syllabus', description: 'At least one syllabus entry with content or a document is required.' },
  { key: 'material', title: 'Course material', description: 'At least one active course material entry is required.' },
  { key: 'lessonplan', title: 'Lesson plan', description: 'At least one active lesson plan is required.' },
  { key: 'sequence', title: 'Sequence', description: 'At least one active sequence item is required.' },
  { key: 'assignments', title: 'Assignments', description: 'At least one active assignment is required.' }
];
export function coordinatorProgress(course) {
  if (course.progress) return course.progress;
  const weight = (course.assessment || []).reduce((sum, row) => sum + (Number(row.weightage) || 0), 0);
  return Object.fromEntries(coordinatorSections.map(({ key }) => {
    const count = (course[key] || []).length;
    const percentage = key === 'assessment' ? Math.round(weight * 10000) / 100 : count ? 100 : 0;
    return [key, { value: percentage / 100, total: 1, percentage, count, complete: count > 0 && Math.abs(percentage - 100) < .0001, detail: key === 'assessment' ? `${percentage}% weightage` : `${count} ${count === 1 ? 'entry' : 'entries'}` }];
  }));
}
