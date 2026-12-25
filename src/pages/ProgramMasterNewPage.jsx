// University setup > Program master new (/program-master-new): Program master without an academic year. Every program here
// belongs to 2026-27; the server sets the year, so the page never shows or sends another one.
import React from 'react';
import { Page } from './OnboardingKit';
import { ProgramMaster } from './AcademicSetup';
import { useRoot } from './academicCoordinatorModel';

export const ROOT = '/api/v2/program-master-new';
const FIXED = { root: ROOT, title: 'Program master new', note: 'Every program with its credits, length, seats and people.' };
const Shell = ({ title, note, icon, hero, actions, children }) => <Page group="University setup" title={title} subtitle={note} icon={icon} hero={hero} actions={actions}>{children}</Page>;
export default function ProgramMasterNewPage() {
  useRoot(ROOT);
  return <ProgramMaster year="2026-27" fixed={FIXED} Shell={Shell} />;
}
