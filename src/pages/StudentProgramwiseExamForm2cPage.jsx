import React from "react";
import MenuPageShell from "./MenuPageShell";
import { Form2bWorkspace } from "./StudentProgramwiseExamForm2bPage";

// Programwise form 2b (route 2c, because 2a and 2b were already used by Programwise form 2 and 2a).
// Same steps as Programwise form 2a; the form is the one linked to the chosen exam and exam code.
export default function StudentProgramwiseExamForm2cPage() {
  return (
    <MenuPageShell title="Programwise form 2b" menuType="student">
      <Form2bWorkspace matched />
    </MenuPageShell>
  );
}
