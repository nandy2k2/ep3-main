import React from 'react';
import HelpGuide from './HelpGuide';
import feeAccounting from '../help/feeAccounting.json';
import electives from '../help/electives.json';
import purchaseNew from '../help/purchaseNew.json';
import pharmacyMarks from '../help/pharmacyMarks.json';
import crm2 from '../help/crm2.json';
import onboarding from '../help/onboarding.json';
import academicCoordinator from '../help/academicCoordinator.json';
import facultyDashboard from '../help/facultyDashboard.json';
import booking from '../help/booking.json';
import transport from '../help/transport.json';

const documents = { feeAccounting, electives, purchaseNew, pharmacyMarks, crm2, onboarding, academicCoordinator, facultyDashboard, booking, transport };
export default function OperationalHelpPage({ mode }) {
  const guide = documents[mode];
  return <HelpGuide guide={mode} title={guide.title} subtitle={guide.description} sections={guide.sections} download={guide.download} />;
}
