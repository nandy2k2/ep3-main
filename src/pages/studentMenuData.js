export const studentDefaultMenuGroups = [
  { group: "Dashboard", items: [{ path: "/studentdashboard", title: "Student Dashboard" }] },
  { group: "Profile", items: [
    { path: "/studentprofiledynamic", title: "Profile" },
    { path: "/userdocumentupload", title: "Upload documents" },
    { path: "/studentbankaccounts", title: "Bank account" },
    { path: "/student-profile-photo-upload", title: "Student photo upload" },
    { path: "/studentadmissionprofile", title: "Admission profile" },
    { path: "/studentdynamicprofile", title: "Dynamic profile" },
    { path: "/userprofileprint", title: "Profile print" },
    { path: "/studentmentoringdetails", title: "Mentoring details" },
    { path: "/studentprofilelayoutdisplay", title: "Rolewise profile print" },
    { path: "/userconsent", title: "Give consent" },
    { path: "/userconsentwithdraw", title: "Withdraw consent" }
  ] },
  { group: "Academics", items: [
    { path: "/dashmclassenr1stud", title: "My classes" },
    { path: "/dashmclassnewstud", title: "Ongoing classes" }
  ] },
  { group: "NEP LMS", items: [
    { path: "/studentneplmsworkspace", title: "My NEP LMS" },
    { path: "/studentsequentialcontent", title: "Sequential Content" },
    { path: "/studentsequentialcontentviewer", title: "Sequential Content Viewer" },
    { path: "/studentmyattendancesummary", title: "My Attendance Summary" },
    { path: "/studentneplmsotpattendance", title: "OTP Attendance" },
    { path: "/studentneplmslivequiz", title: "Live quiz" },
    { path: "/continuous-feedback-student", title: "Class feedback" },
    { path: "/studentelectiveapplication", title: "Elective Application" },
    { path: "/studentmyelectives", title: "My Electives" },
    { path: "/studentneplmsassessment", title: "Assessment" },
    { path: "/studentneplmsremedial", title: "Remedial" }
  ] },
  { group: "Onboarding", items: [{ path: "/student-homework", title: "My homework" }, { path: "/student-notices", title: "Notices and circulars" }] },
  { group: "Mentoring", items: [{ path: "/studentmentoringworkspace", title: "My mentoring" }] },
  { group: "Alumni interaction", items: [
    { path: "/student/jobs", title: "Job dashboard" },
    { path: "/student/materials", title: "Study material" }
  ] },
  { group: "Student data", items: [
    { path: "/student/profile", title: "My data" },
    { path: "/studentprofiledsoct18", title: "My data edit" }
  ] },
  { group: "Hostel leave application", items: [{ path: "/student-hostel-leave", title: "Apply and track hostel leave" }] },
  { group: "Hostel application", items: [{ path: "/student-hostel-application", title: "Apply and track hostel application" }] },
  { group: "Hostel", items: [
    { path: "/dashboardhostelpagestud", title: "Hostel dashboard" },
    { path: "/studenthostelbedapply", title: "Apply for hostel bed" }
  ] },
  { group: "Transport", items: [{ path: "/student-transport", title: "Find transport" }] },
  { group: "Fees payment", items: [
    { path: "/studentonlinefeepayment", title: "Pay fees online" },
    { path: "/studentonlinefeepayment2", title: "Pay fees online 2" },
    { path: '/student-online-fees-3', title: 'Online fees 3' },
    { path: '/student-online-fees-3a', title: 'Online fees 3a' },
    { path: "/studentonlinefeepayment3", title: "Pay fees online Cashfree" },
    { path: "/student-pay-fees-credit", title: "Pay fees online 2 with credit" },
    { path: "/student-pay-fees-cashfree-credit", title: "Pay fees Cashfree with credit" },
    { path: "/studentmyonlinepaymentreport", title: "My online payments" },
    { path: "/studentmyonlinepaymentreport2", title: "My online payments 2" },
    { path: "/studentinstallmentrequest", title: "Apply installment" }
  ] },
  { group: "Library New", items: [
    { path: "/student-library-issued", title: "My library books" },
    { path: "/student-library-opac", title: "Search library OPAC" }
  ] },
  { group: "Scholarship", items: [{ path: "/ApplyScholarshipDS", title: "Apply for scholarship" }] },
  { group: "Fees Ledger", items: [{ path: "/dashmledgerstudstud", title: "My Fees Ledger" }] },
  { group: "Certificates", items: [
    { path: "/studbonafide", title: "Bonafide certificate" },
    { path: "/studadmission", title: "Admission letter" }
  ] },
  { group: "Breakout rooms", items: [{ path: "/studentclassview", title: "My rooms" }] },
  { group: "Discussion Board", items: [{ path: "/studenttopicpageds", title: "Course Discussion" }] },
  { group: "Forum", items: [{ path: "/studenttopicpage1ds", title: "All Forum" }] },
  { group: "Examination", items: [
    { path: "/student-internal-marks-view", title: "Internal marks view" },
    { path: '/student-internal-marks-view-2', title: 'Internal Marks View 2' },
    { path: '/student-internal-marks-view-3', title: 'Internal Marks View 3' },
    // { path: "/student-exam-registration", title: "Exam registration" },
    { path: "/student-exam-dynamic-form", title: "Dynamic exam form" },
    { path: "/student-programwise-exam-form", title: "Programwise form" },
    { path: "/student-programwise-exam-form-2", title: "Programwise form 1a" },
    { path: "/student-programwise-exam-form-2a", title: "Programwise form 2" },
    { path: "/student-programwise-exam-form-2b", title: "Programwise form 2a" },
    { path: "/student-programwise-exam-form-2c", title: "Programwise form 2b" },
    { path: "/student-programwise-exam-form-2d", title: "Programwise form 2c" },
    { path: "/student-atkt-form", title: "ATKT form" },
    { path: "/preapproved-regular-form", title: "Preapproved regular form" },
    { path: "/preapproved-atkt-form", title: "Preapproved ATKT form" },
    // { path: "/examapply", title: "Apply for exam" },
    // { path: "/examapply1", title: "Apply for exam 1" },
    // { path: "/dashapplyadmitstud", title: "Student Registration form" },
    // { path: "/dashmexamadmitstud", title: "My registration" },
    { path: "/dashadmitdownload", title: "Download admit card" },
    { path: "/student-admit-card-new", title: "Admit card new" },
    { path: "/student-admit-card-4b", title: "Download admit card 4b" },
    { path: "/dashmarksheet", title: "Download mark sheet" }
  ] },
  { group: "Reevaluation", items: [
    { path: "/reevaluationapplicationds", title: "Apply" },
    { path: "/reevaluation-application-new", title: "Apply New" }
  ] },
  { group: "Placement", items: [
    { path: "/studentcv", title: "My CV" },
    { path: "/jobs-apply", title: "Apply for job" }
  ] },
  { group: "My data", items: [
    { path: "/dashmscholnewstud", title: "Scholarships" },
    { path: "/dashmstudawardsnewstud", title: "Student awards" }
  ] },
  { group: "Settings", items: [
    { path: "/dashmpasswordstud", title: "Change password" },
    { path: "/studentpolicies", title: "Policy" }
  ] },
  { group: "Virtual lab", items: [
    { path: "/codeeditor", title: "Code editor" },
    { path: "/subhalfadder1", title: "Half adder 1" },
    { path: "/basiclogicgateexpfirst", title: "Logic gate 1" },
    { path: "/basiclogicgateexpsecond", title: "Logic gate 2" },
    { path: "/halfsubtractor", title: "Half Subtractor" },
    { path: "/fullsubtractor", title: "Full Subtractor" },
    { path: "/arrayvisualization", title: "Array visualization" },
    { path: "/stackvisualization", title: "Stack visualization" },
    { path: "/binarysearch", title: "Binary search" }
  ] },
  { group: "Virtual Lab Games", items: [
    { path: "/skeletonpart2game", title: "Skeleton Games 2" },
    { path: "/getmoldgame", title: "Get Mold" },
    { path: "/opticalfibregame", title: "Optical Fibre Game" },
    { path: "/tetrisgame", title: "Tetris game" },
    { path: "/sudokugame", title: "Sudoku game" }
  ] }
];

const additionalStudentGroups = [
  { group: 'Student leave', items: [
    { path: '/student-leave-application', title: 'My leave applications' }
  ] },
  { group: 'Credit Transfer', items: [
    { path: '/student-credit-transfer', title: 'Credit Transfer' }
  ] },
  { group: 'Anti Ragging', items: [
    { path: '/student-anti-ragging-undertaking', title: 'Anti-ragging undertaking' },
    { path: '/student-anti-ragging-requests', title: 'My anti-ragging requests' }
  ] },
  { group: 'No Dues Certificate', items: [
    { path: '/student-no-dues', title: 'Request no dues certificate' },
    { path: '/student-no-dues-certificates', title: 'My no dues certificates' }
  ] },
  { group: '360 degree feedback', items: [
    { path: '/student-feedback-360', title: '360 degree feedback' }
  ] },
  { group: 'Faculty feedback', items: [
    { path: '/faculty-feedback-student', title: 'Submit faculty feedback' }
  ] },
  {
    "group": "Central Ticketing",
    "items": [
      {
        "path": "/central-ticket-raise",
        "title": "Raise ticket"
      }
    ]
  },
  {
    "group": "Convocation New",
    "items": [
      {
        "path": "/convocation-new-student-dress",
        "title": "Convocation dress"
      },
      {
        "path": "/convocation-new-student-registration",
        "title": "Convocation registration"
      }
    ]
  },
  {
    "group": "Profile",
    "items": [
      {
        "path": "/student-signature-upload",
        "title": "Signature upload"
      },
      {
        "path": "/studentlocationpublish",
        "title": "Publish coordinates"
      },
      {
        "path": "/studentlocationsearch",
        "title": "Location search"
      }
    ]
  },
  {
    "group": "Seminars",
    "items": [
      {
        "path": "/student-seminars",
        "title": "My seminars"
      }
    ]
  },
  {
    "group": "Publications",
    "items": [
      {
        "path": "/student-publications",
        "title": "My publications"
      }
    ]
  },
  {
    "group": "NEP LMS",
    "items": [
      {
        "path": "/studentneplmscoursematerial",
        "title": "Course material"
      },
      {
        "path": "/neplms-ai-coding-platform",
        "title": "AI Coding platform"
      },
      {
        "path": "/studentneplmscoursegroupworkspace",
        "title": "Course group workspace"
      },
      {
        "path": "/studentneplmsmindmaps",
        "title": "Mind Maps"
      },
      {
        "path": "/student-event-attendance-request",
        "title": "Event attendance request"
      },
      {
        "path": "/studentneplmsenrollmentotpattendance",
        "title": "Enrollment OTP Attendance"
      },
      {
        "path": "/studentprereading",
        "title": "Pre reading material"
      }
    ]
  },
  {
    "group": "Online examination",
    "items": [
      {
        "path": "/student-online-exam",
        "title": "Online examination"
      },
      {
        "path": "/student-online-exam-2",
        "title": "Online exam 2"
      },
      {
        "path": "/student-online-exam-live-2",
        "title": "Online examination 2 live"
      },
      {
        "path": "/student-online-exam-marks-view",
        "title": "Marks view"
      },
      {
        "path": "/student-online-exam-marks-view-co-bloom",
        "title": "Marks view CO Bloom"
      },
      {
        "path": "/student-course-group-exam",
        "title": "Course group exam"
      }
    ]
  },
  {
    "group": "Sports and Cultural",
    "items": [
      {
        "path": "/studentculturalactivity",
        "title": "Cultural activity"
      },
      {
        "path": "/studentsportsactivity",
        "title": "Sports activity"
      },
      {
        "path": "/student-sports-ncc-nss-application",
        "title": "Sports NCC NSS application"
      }
    ]
  },
  {
    "group": "Alumni interaction",
    "items": [
      {
        "path": "/student-alumni-connect",
        "title": "Alumni connect"
      }
    ]
  },
  {
    "group": "Fees payment",
    "items": [
      {
        "path": "/student-late-fee-waiver",
        "title": "Late fee waiver"
      },
      {
        "path": "/studentdetailedledger",
        "title": "Detailed ledger"
      },
      {
        "path": "/studentcounterfee2receipt",
        "title": "Counter fee receipt"
      },
      {
        "path": "/studentfeesbalancereport",
        "title": "Fees balance report"
      }
    ]
  },
  {
    "group": "Scholarship",
    "items": [
      {
        "path": "/studentscholarshipsuggestion",
        "title": "Scholarship suggestion"
      }
    ]
  },
  {
    "group": "Placement new",
    "items": [
      {
        "path": "/student-placement-skills",
        "title": "My skills"
      },
      {
        "path": "/student-placement-sip-jobs",
        "title": "SIP jobs"
      },
      {
        "path": "/student-placement-jobs",
        "title": "Placement jobs"
      },
      {
        "path": "/student-placement-interest",
        "title": "Placement interest"
      },
      {
        "path": "/student-placement-internship-pool",
        "title": "Internship jobs"
      },
      {
        "path": "/student-placement-internship-noc",
        "title": "Internship NoC"
      },
      {
        "path": "/student-placement-internships",
        "title": "Internship projects"
      },
      {
        "path": "/student-placement-sip",
        "title": "My SIP"
      },
      {
        "path": "/student-placement-project-stages",
        "title": "Project stages"
      },
      {
        "path": "/student-placement-stage-details",
        "title": "Stage details"
      },
      {
        "path": "/student-placement-project-report",
        "title": "SIP report"
      },
      {
        "path": "/student-placement-practice-test",
        "title": "Placement Practice test"
      },
      {
        "path": "/student-psychometric-test",
        "title": "Psychometric test"
      }
    ]
  },
  {
    "group": "Skill development",
    "items": [
      {
        "path": "/student-skill-development-zone",
        "title": "Skill development"
      }
    ]
  },
  {
    "group": "Certificates",
    "items": [
      {
        "path": "/student-mooc-value-added-courses",
        "title": "Add on course certificates"
      }
    ]
  },
  {
    "group": "PhD",
    "items": [
      {
        "path": "/student-phd-thesis-assignment",
        "title": "Thesis assignment application"
      },
      {
        "path": "/student-phd-thesis",
        "title": "Thesis submission"
      },
      {
        "path": "/student-phd-progress-report",
        "title": "Progress report"
      },
      {
        "path": "/student-phd-guide-messaging",
        "title": "Guide messaging"
      },
      {
        "path": "/student-phd-noc",
        "title": "Download NoC"
      }
    ]
  },
  {
    "group": "Examination",
    "items": [
      {
        "path": "/student-exam-form-2",
        "title": "Exam form 2"
      },
      {
        "path": "/student-exam-form-3",
        "title": "Exam form 3"
      },
      {
        "path": "/student-programwise-mastercode",
        "title": "Programwise mastercode"
      },
      {
        "path": "/student-admit-card-3",
        "title": "Download admit card 3"
      }
    ]
  },
  {
    "group": "Appeal",
    "items": [
      {
        "path": "/student-exam-appeal",
        "title": "Exam appeal"
      }
    ]
  },
  {
    "group": "Settings",
    "items": [
      {
        "path": "/student-view-circular",
        "title": "Circulars"
      }
    ]
  },
  {
    "group": "Virtual lab",
    "items": [
      {
        "path": "/twobitadder",
        "title": "Two bit adder"
      },
      {
        "path": "/fourbitaddersubtractor",
        "title": "Four bit adder subtractor"
      },
      {
        "path": "/codl",
        "title": "Characterization of digital logic"
      },
      {
        "path": "/insertionsort",
        "title": "Insertion sort"
      },
      {
        "path": "/selectionsort",
        "title": "Selection sort"
      },
      {
        "path": "/binaryarith",
        "title": "Binary arithmetic"
      },
      {
        "path": "/queuevisual",
        "title": "Queue visualization"
      },
      {
        "path": "/binaryarithmetics",
        "title": "Binary arithmetic 2"
      },
      {
        "path": "/notgate",
        "title": "NOT gate 1"
      },
      {
        "path": "/notgate2",
        "title": "NOT gate 2"
      },
      {
        "path": "/andgate",
        "title": "AND gate"
      },
      {
        "path": "/andgate2",
        "title": "AND gate 2"
      },
      {
        "path": "/orgate",
        "title": "OR gate"
      },
      {
        "path": "/orgate2",
        "title": "OR gate 2"
      },
      {
        "path": "/nandgate",
        "title": "NAND gate"
      },
      {
        "path": "/nandgate2",
        "title": "NAND gate 2"
      },
      {
        "path": "/norgate",
        "title": "NOR gate"
      },
      {
        "path": "/norgate2",
        "title": "NOR gate 2"
      },
      {
        "path": "/xorgate",
        "title": "XOR gate"
      },
      {
        "path": "/halfsubtractorcircuit",
        "title": "Half subtractor circuit"
      },
      {
        "path": "/xnorgate",
        "title": "XNOR gate"
      },
      {
        "path": "/xnorgate2",
        "title": "XNOR gate 2"
      },
      {
        "path": "/xorgate2",
        "title": "XOR gate 2"
      },
      {
        "path": "/fullsubcircuitverify",
        "title": "Full subtractor circuit verify"
      },
      {
        "path": "/halfsubcircuitverify",
        "title": "Half subtractor circuit"
      },
      {
        "path": "/bcdtoexcessconverter",
        "title": "BCD to excess converter"
      },
      {
        "path": "/bitserial",
        "title": "Bit serial"
      },
      {
        "path": "/graytobinaryconverter",
        "title": "Gray to binary converter"
      },
      {
        "path": "/stephanslaw",
        "title": "Stephans law"
      },
      {
        "path": "/opticalfibre",
        "title": "Optical fibre"
      },
      {
        "path": "/transformeroilstrength",
        "title": "Transformer oil strength"
      },
      {
        "path": "/phasesequence",
        "title": "Phase sequence"
      },
      {
        "path": "/dcshuntmotor",
        "title": "DC Shunt motor simulation"
      },
      {
        "path": "/skeletonexp",
        "title": "Skeleton experiment 1"
      },
      {
        "path": "/titration",
        "title": "Titration"
      },
      {
        "path": "/skeletonpart2",
        "title": "Skeleton experiment 2"
      },
      {
        "path": "/infraredspectros",
        "title": "Infra red spectroscopy with Salt Plates"
      }
    ]
  },
  {
    "group": "Virtual Lab Games",
    "items": [
      {
        "path": "/infraredspectros",
        "title": "Infra red spectroscopy with Salt Plates"
      },
      {
        "path": "/digitaltriradiigame",
        "title": "Digital Triradii Game"
      },
      {
        "path": "/transformeroilgame",
        "title": "Transformer Oil Game"
      },
      {
        "path": "/titrationgame",
        "title": "Titration Game"
      },
      {
        "path": "/bcdtoexcessgames",
        "title": "BCD to Excess Converter Game"
      },
      {
        "path": "/halfsubcircuitverifygame",
        "title": "Half sub circuit Game"
      },
      {
        "path": "/fullsubcircuitverifygame",
        "title": "Full sub circuit verify Game"
      },
      {
        "path": "/fullsubtractorcircuitgame",
        "title": "Full subtractor circuit Game"
      },
      {
        "path": "/graytobinaryconvertedgame",
        "title": "Gray to Binary Converter Game"
      },
      {
        "path": "/halfsubtractorcircuitgame",
        "title": "Half subtractor circuit Game"
      },
      {
        "path": "/infraredgame",
        "title": "Infra Red Game"
      },
      {
        "path": "/andgategame",
        "title": "AND GATE Game"
      },
      {
        "path": "/bitserialgame",
        "title": "Bit Serial Game"
      },
      {
        "path": "/fingerprintpatterngames",
        "title": "Finger Print Pattern Game"
      },
      {
        "path": "/nandgategame",
        "title": "NAND Gate Game"
      },
      {
        "path": "/norgategame",
        "title": "NOR Gate Game"
      },
      {
        "path": "/notgategame",
        "title": "NOT Gate Game"
      },
      {
        "path": "/orgategame",
        "title": "OR Gate Game"
      },
      {
        "path": "/skeletonexpgame",
        "title": "Skeleton exp Game"
      },
      {
        "path": "/stefanslawgame",
        "title": "Stefan's law Game"
      },
      {
        "path": "/subhalfadder1game",
        "title": "Sub half adder Game"
      },
      {
        "path": "/xnorgategame",
        "title": "XNOR gate Game"
      },
      {
        "path": "/xorgategame",
        "title": "XOR gate Game"
      },
      {
        "path": "/finddiff",
        "title": "Difference game"
      },
      {
        "path": "/pacmangame",
        "title": "Pac man"
      },
      {
        "path": "/racegame",
        "title": "Race game"
      },
      {
        "path": "/wordguessing",
        "title": "Word guessing"
      },
      {
        "path": "/imgpuzzle",
        "title": "Image puzzle"
      },
      {
        "path": "/betteraimgame",
        "title": "Better aim game"
      },
      {
        "path": "/towerofhanoi",
        "title": "Tower of Hanoi"
      },
      {
        "path": "/ultimatebattlegame",
        "title": "Ultimate battle game"
      }
    ]
  }
];

for (const additional of additionalStudentGroups) {
  const existing = studentDefaultMenuGroups.find(group => group.group === additional.group);
  if (existing) {
    const paths = new Set(existing.items.map(item => item.path));
    existing.items.push(...additional.items.filter(item => !paths.has(item.path)));
  } else studentDefaultMenuGroups.push(additional);
}

export const studentMenuFlatItems = studentDefaultMenuGroups.flatMap((group, groupIndex) =>
  group.items.map((item, itemIndex) => ({
    ...item,
    menugroup: group.group,
    id: `${group.group}|${item.path}`,
    order: groupIndex * 100 + itemIndex
  }))
);

export function studentMenuTitle(path, title) {
  if(path==='/student-programwise-exam-form-2' && /^programwise form 2$/i.test(String(title || '').trim())) return 'Programwise form 1a';
  if(path==='/student-programwise-exam-form-2a' && /^programwise form 2a$/i.test(String(title || '').trim())) return 'Programwise form 2';
  return title;
}
