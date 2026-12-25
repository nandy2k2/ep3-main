import React from 'react';
import { Box } from '@mui/material';
import MenuPageShell from './MenuPageShell';
import ExamAyurvedaDashboard from './AyurvedaExamDashboard';
import ExamAyurvedaMarksEntry from './AyurvedaExamMarks';
import ExamAyurvedaResults from './AyurvedaExamResults';
import ExamAyurvedaMarksheet from './AyurvedaExamMarksheet';

// Exam Ayurveda module: menu group "Exam Ayurveda".
// /exam-ayurveda/dashboard   Exams and examiners (create exams, assign courses and examiners 1-3)
// /exam-ayurveda/marks-entry My marks entry (only courses assigned to the signed-in examiner)
// /exam-ayurveda/results     Compare and final marks (rules, finalise, statement of marks PDF and Excel)
// /exam-ayurveda/marksheet   Student marksheets (print or PDF, one page per student)
const Shell = ({ children }) => <MenuPageShell title="Exam Ayurveda"><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}>{children}</Box></MenuPageShell>;
export const ExamAyurvedaDashboardPage = () => <Shell><ExamAyurvedaDashboard /></Shell>;
export const ExamAyurvedaMarksEntryPage = () => <Shell><ExamAyurvedaMarksEntry /></Shell>;
export const ExamAyurvedaResultsPage = () => <Shell><ExamAyurvedaResults /></Shell>;
export const ExamAyurvedaMarksheetPage = () => <Shell><ExamAyurvedaMarksheet /></Shell>;
