export function ticketUserDetails(row){
 const u=row.ticketuser||{};
 return [u.name||row.raisedby,u.email||row.raisedbyemail,u.role||row.raisedbyrole,u.phone&&`Phone: ${u.phone}`,u.department&&`Department: ${u.department}`,u.designation&&`Designation: ${u.designation}`,u.regno&&`Regno: ${u.regno}`,[u.program,u.programcode].filter(Boolean).join(' / '),u.academicyear&&`Year: ${u.academicyear}`,u.semester&&`Semester: ${u.semester}`].filter(Boolean).join('\n');
}
