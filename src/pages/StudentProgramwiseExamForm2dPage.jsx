import React from "react";
import MenuPageShell from "./MenuPageShell";
import { Form2bWorkspace } from "./StudentProgramwiseExamForm2bPage";

// Programwise form 2c (route 2d, because route 2c is Programwise form 2b). A copy of 2b; for remedial courses the fee is the
// supplementary fee of the same course in the selected exam and exam code.
export default function StudentProgramwiseExamForm2dPage() {
  return (
    <MenuPageShell title="Programwise form 2c" menuType="student">
      <Form2bWorkspace matched version="2c" />
    </MenuPageShell>
  );
}
