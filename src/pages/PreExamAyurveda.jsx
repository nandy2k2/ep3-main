import React from 'react';
import { Box } from '@mui/material';
import MenuPageShell from './MenuPageShell';
import { PreExamCreatePage, PreExamSchedulePage } from './PreExamAyurvedaSetup';
import { PreExamConfirmPage, PreExamFormEntryPage, PreExamFormPrintPage } from './PreExamAyurvedaStudents';
import { PreExamBarcodePage, PreExamSeatPage } from './PreExamAyurvedaSeats';
import { PreExamHallTicketPage } from './PreExamAyurvedaHallTicketPage';
import { PreExamApprovePage, PreExamCourseFilesPage, PreExamInvitePage, PreExamOrderPage } from './PreExamAyurvedaExaminers';
import { PreExamSelectionPage, PreExamSubmitPaperPage } from './PreExamAyurvedaPapers';
import { PreExamMarksPage } from './PreExamAyurvedaMarks';

// Pre Exam Ayurveda module: menu group "Pre Exam Ayurveda".
// /pre-exam-ayurveda/create-exam  Create exam (academic year, program, semester, dates, minimum attendance)
// /pre-exam-ayurveda/schedule     Exam schedule (course, type, date, time, percentage; Excel upload)
// /pre-exam-ayurveda/exam-form    Exam form entry (regular and remedial students into the exam roll)
// /pre-exam-ayurveda/form-print   Exam form print (photo, institution name, logo and address)
// /pre-exam-ayurveda/confirm      Confirm students for exam (attendance status, approve)
// /pre-exam-ayurveda/seat-numbers     Seat numbers (Seat numbers for approved students)
// /pre-exam-ayurveda/hall-ticket      Print hall tickets (Hall tickets of one or many exams as one PDF)
// /pre-exam-ayurveda/invite-examiner  Invite practical examiner (practical courses only)
// /pre-exam-ayurveda/invite-theory-examiner  Invite theory examiner (the same page, theory courses only)
// /pre-exam-ayurveda/approve-examiner Approve examiners (Approve or reject invites)
// /pre-exam-ayurveda/course-files     Syllabus and paper format (Upload syllabus and paper format per course)
// /pre-exam-ayurveda/setter-order     Paper setter order (Approved setters, files, exam dates, notification)
// /pre-exam-ayurveda/submit-paper     Submit paper (Paper setter writes the questionwise paper)
// /pre-exam-ayurveda/submit-paper-nursing  Submit paper - Nursing format (75 marks)
// /pre-exam-ayurveda/submit-paper-bca  Submit paper - BCA format (50 marks)
// /pre-exam-ayurveda/paper-selection  Paper selection (Accept or reject submitted papers)
// /pre-exam-ayurveda/barcodes         Answer book barcodes (Barcode labels per course as PDF)
// /pre-exam-ayurveda/internal-marks   Internal marks entry (Compulsory theory courses)
// /pre-exam-ayurveda/elective-marks   Elective marks entry (Elective theory courses)
// /pre-exam-ayurveda/practical-marks  Practical marks entry (Practical courses)
const Shell = ({ children }) => <MenuPageShell title="Pre Exam Ayurveda"><Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 1480, mx: 'auto' }}>{children}</Box></MenuPageShell>;
export const PreExamAyurvedaCreatePage = () => <Shell><PreExamCreatePage /></Shell>;
export const PreExamAyurvedaSchedulePage = () => <Shell><PreExamSchedulePage /></Shell>;
export const PreExamAyurvedaFormEntryPage = () => <Shell><PreExamFormEntryPage /></Shell>;
export const PreExamAyurvedaFormPrintPage = () => <Shell><PreExamFormPrintPage /></Shell>;
export const PreExamAyurvedaConfirmPage = () => <Shell><PreExamConfirmPage /></Shell>;
export const PreExamAyurvedaSeatPage = () => <Shell><PreExamSeatPage /></Shell>;
export const PreExamAyurvedaHallTicketPage = () => <Shell><PreExamHallTicketPage /></Shell>;
export const PreExamAyurvedaInvitePage = () => <Shell><PreExamInvitePage /></Shell>;
export const PreExamAyurvedaInviteTheoryPage = () => <Shell><PreExamInvitePage page="invite-theory-examiner" /></Shell>;
export const PreExamAyurvedaApprovePage = () => <Shell><PreExamApprovePage /></Shell>;
export const PreExamAyurvedaCourseFilesPage = () => <Shell><PreExamCourseFilesPage /></Shell>;
export const PreExamAyurvedaOrderPage = () => <Shell><PreExamOrderPage /></Shell>;
export const PreExamAyurvedaSubmitPaperPage = () => <Shell><PreExamSubmitPaperPage /></Shell>;
export const PreExamAyurvedaSubmitPaperNursingPage = () => <Shell><PreExamSubmitPaperPage page="submit-paper-nursing" /></Shell>;
export const PreExamAyurvedaSubmitPaperBcaPage = () => <Shell><PreExamSubmitPaperPage page="submit-paper-bca" /></Shell>;
export const PreExamAyurvedaSelectionPage = () => <Shell><PreExamSelectionPage /></Shell>;
export const PreExamAyurvedaBarcodePage = () => <Shell><PreExamBarcodePage /></Shell>;
export const PreExamAyurvedaInternalMarksPage = () => <Shell><PreExamMarksPage page="internal-marks" /></Shell>;
export const PreExamAyurvedaElectiveMarksPage = () => <Shell><PreExamMarksPage page="elective-marks" /></Shell>;
export const PreExamAyurvedaPracticalMarksPage = () => <Shell><PreExamMarksPage page="practical-marks" /></Shell>;
