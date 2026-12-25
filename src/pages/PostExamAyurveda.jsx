import React from 'react';
import { Box } from '@mui/material';
import MenuPageShell from './MenuPageShell';
import { PostExamAttendancePage, PostExamAttendanceReportPage, PostExamUfmPage } from './PostExamStudents';
import { PostExamAnswerSheetsPage, PostExamAnswerViewPage, PostExamOmrPage, PostExamSolutionsPage } from './PostExamFiles';
import { PostExamOrderPage, PostExamRecheckPage } from './PostExamOrders';
import { EnterMarksBcaPage, EnterMarksNursingPage, EnterMarksPage, FinalizeMarksPage, RecheckMarksPage, MarksheetPage, MarksDashboardPage } from './PostExamMarks';
import { ApplyGracePage, GraceRulesPage } from './AyurvedaGrace';

// Menu group "Ayurveda Post Exam"
// /post-exam-ayurveda/attendance  Attendance
// /post-exam-ayurveda/attendance-report  Attendance report
// /post-exam-ayurveda/answer-sheets  Answer sheet upload
// /post-exam-ayurveda/answer-sheet-view  Answer sheet view
// /post-exam-ayurveda/omr  OMR upload
// /post-exam-ayurveda/solutions  Upload solution
// /post-exam-ayurveda/assessment-order  Assessment order
// /post-exam-ayurveda/recheck-allocation  Rechecking allocation
// /post-exam-ayurveda/ufm  Suspicious list (UFM cases)
// Menu group "Ayurveda Marks"
// /ayurveda-marks/enter-marks  Enter marks
// /ayurveda-marks/enter-marks-nursing  Enter marks - Nursing format
// /ayurveda-marks/enter-marks-bca  Enter marks - BCA format
// /ayurveda-marks/finalize  Finalize marks
// /ayurveda-marks/recheck-marks  Rechecking marks
// /ayurveda-marks/grace-rules  Grace marks rule
// /ayurveda-marks/apply-grace  Apply grace marks
// /ayurveda-marks/marksheet  Marksheet
// /ayurveda-marks/dashboard  Marks dashboard
const Shell = ({ title, children }) => <MenuPageShell title={title}><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}>{children}</Box></MenuPageShell>;
export const AyurvedaPostExamAttendancePage = () => <Shell title="Ayurveda Post Exam"><PostExamAttendancePage /></Shell>;
export const AyurvedaPostExamAttendanceReportPage = () => <Shell title="Ayurveda Post Exam"><PostExamAttendanceReportPage /></Shell>;
export const AyurvedaPostExamAnswerSheetsPage = () => <Shell title="Ayurveda Post Exam"><PostExamAnswerSheetsPage /></Shell>;
export const AyurvedaPostExamAnswerViewPage = () => <Shell title="Ayurveda Post Exam"><PostExamAnswerViewPage /></Shell>;
export const AyurvedaPostExamOmrPage = () => <Shell title="Ayurveda Post Exam"><PostExamOmrPage /></Shell>;
export const AyurvedaPostExamSolutionsPage = () => <Shell title="Ayurveda Post Exam"><PostExamSolutionsPage /></Shell>;
export const AyurvedaPostExamOrderPage = () => <Shell title="Ayurveda Post Exam"><PostExamOrderPage /></Shell>;
export const AyurvedaPostExamRecheckPage = () => <Shell title="Ayurveda Post Exam"><PostExamRecheckPage /></Shell>;
export const AyurvedaPostExamUfmPage = () => <Shell title="Ayurveda Post Exam"><PostExamUfmPage /></Shell>;
export const AyurvedaEnterMarksPage = () => <Shell title="Ayurveda Marks"><EnterMarksPage /></Shell>;
export const AyurvedaEnterMarksNursingPage = () => <Shell title="Ayurveda Marks"><EnterMarksNursingPage /></Shell>;
export const AyurvedaEnterMarksBcaPage = () => <Shell title="Ayurveda Marks"><EnterMarksBcaPage /></Shell>;
export const AyurvedaFinalizeMarksPage = () => <Shell title="Ayurveda Marks"><FinalizeMarksPage /></Shell>;
export const AyurvedaRecheckMarksPage = () => <Shell title="Ayurveda Marks"><RecheckMarksPage /></Shell>;
export const AyurvedaGraceRulesPage = () => <Shell title="Ayurveda Marks"><GraceRulesPage /></Shell>;
export const AyurvedaApplyGracePage = () => <Shell title="Ayurveda Marks"><ApplyGracePage /></Shell>;
export const AyurvedaMarksheetPage = () => <Shell title="Ayurveda Marks"><MarksheetPage /></Shell>;
export const AyurvedaMarksDashboardPage = () => <Shell title="Ayurveda Marks"><MarksDashboardPage /></Shell>;
