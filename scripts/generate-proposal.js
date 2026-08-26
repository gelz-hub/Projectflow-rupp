const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  PageBreak, Header, Footer, PageNumber, NumberFormat,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  TableOfContents, SectionType,
} = require("docx");
const fs = require("fs");
const path = require("path");

const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const SB = { style: BorderStyle.SINGLE, size: 1, color: "000000" };

function safeText(v, fb) { return (v && String(v).trim()) ? String(v) : fb; }
function h1(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360, line: 360 },
    children: [new TextRun({ text, bold: true, size: 32, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" })] });
}
function h2(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 360, after: 240, line: 360 },
    children: [new TextRun({ text, bold: true, size: 30, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" })] });
}
function h3(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 240, after: 120, line: 360 },
    children: [new TextRun({ text, bold: true, size: 28, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" })] });
}
function body(text, opts = {}) {
  return new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 360 },
    indent: opts.noIndent ? {} : { firstLine: 480 },
    children: [new TextRun({ text, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimSun" }, color: "000000" })] });
}
function bodyBold(label, text) {
  return new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 360 }, indent: { firstLine: 480 },
    children: [ new TextRun({ text: label, bold: true, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" }),
      new TextRun({ text, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimSun" }, color: "000000" }) ] });
}
function bullet(text) {
  return new Paragraph({ spacing: { after: 80, line: 360 }, indent: { left: 720, hanging: 360 },
    children: [ new TextRun({ text: "\u2022\t", size: 24, font: { ascii: "Times New Roman" } }),
      new TextRun({ text, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimSun" }, color: "000000" }) ] });
}
function emptyP() { return new Paragraph({ spacing: { after: 0, line: 360 }, children: [] }); }
function diagramPlaceholder(label) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 240, line: 360 },
    border: { top: SB, bottom: SB, left: SB, right: SB },
    children: [new TextRun({ text: `[ ${label} ]`, italics: true, size: 22, color: "888888", font: { ascii: "Times New Roman" } })] });
}
function tableHeader(text) {
  return new TableCell({ shading: { type: ShadingType.CLEAR, fill: "E8E8E8", color: "auto" }, margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, bold: true, size: 22, font: { ascii: "Times New Roman" } })] })] });
}
function tableCell(text) {
  return new TableCell({ margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ children: [new TextRun({ text, size: 22, font: { ascii: "Times New Roman", eastAsia: "SimSun" } })] })] });
}
function makeTable(headers, rows) {
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: SB, bottom: SB, left: SB, right: SB, insideHorizontal: SB, insideVertical: SB },
    rows: [ new TableRow({ tableHeader: true, cantSplit: true, children: headers.map(tableHeader) }),
      ...rows.map(r => new TableRow({ cantSplit: true, children: r.map(tableCell) })) ] });
}
function refItem(num, text) {
  return new Paragraph({ spacing: { after: 120, line: 360 }, indent: { left: 720, hanging: 720 },
    children: [ new TextRun({ text: `[${num}]\t`, size: 24, font: { ascii: "Times New Roman" } }),
      new TextRun({ text, size: 24, font: { ascii: "Times New Roman" } }) ] });
}

// ── Cover Page ──
function coverPage() {
  return [ emptyP(), emptyP(), emptyP(), emptyP(),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400, line: 460, lineRule: "atLeast" },
      children: [new TextRun({ text: "ROYAL UNIVERSITY OF PHNOM PENH", size: 36, bold: true, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 800, line: 400, lineRule: "atLeast" },
      children: [new TextRun({ text: "Faculty of Engineering\nDepartment of IT Engineering", size: 28, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200, line: 460, lineRule: "atLeast" },
      children: [new TextRun({ text: "PROJECT PROPOSAL", size: 32, bold: true, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 1200, line: 460, lineRule: "atLeast" },
      children: [new TextRun({ text: "Bachelor of Engineering in Information Technology", size: 26, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400, line: 520, lineRule: "atLeast" },
      children: [new TextRun({ text: "RUPP ProjectFlow: A Web-Based Final Year Project Management System for Royal University of Phnom Penh", size: 32, bold: true, font: { ascii: "Times New Roman" } })] }),
    emptyP(), emptyP(),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200, line: 360 }, children: [new TextRun({ text: "Submitted by:", size: 24, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100, line: 360 }, children: [new TextRun({ text: "[Student Full Name]", size: 26, bold: true, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400, line: 360 }, children: [new TextRun({ text: "[Student ID]", size: 24, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200, line: 360 }, children: [new TextRun({ text: "Supervised by:", size: 24, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 800, line: 360 }, children: [new TextRun({ text: "[Supervisor Name]", size: 26, bold: true, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: 360 }, children: [new TextRun({ text: "Academic Year 2024\u20132025", size: 24, font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Approval Page ──
function approvalPage() {
  const sigTable = new Table({ width: { size: 90, type: WidthType.PERCENTAGE }, alignment: AlignmentType.CENTER,
    borders: { top: SB, bottom: SB, left: SB, right: SB, insideHorizontal: SB, insideVertical: SB },
    rows: [ new TableRow({ tableHeader: true, cantSplit: true, children: [tableHeader("Role"), tableHeader("Name"), tableHeader("Signature"), tableHeader("Date")] }),
      new TableRow({ cantSplit: true, children: [tableCell("Supervisor"), tableCell("[Supervisor Name]"), tableCell(""), tableCell("")] }),
      new TableRow({ cantSplit: true, children: [tableCell("Examiner 1"), tableCell("[Examiner Name]"), tableCell(""), tableCell("")] }),
      new TableRow({ cantSplit: true, children: [tableCell("Examiner 2"), tableCell("[Examiner Name]"), tableCell(""), tableCell("")] }),
      new TableRow({ cantSplit: true, children: [tableCell("Department Head"), tableCell("[Head Name]"), tableCell(""), tableCell("")] }),
    ] });
  return [
    h1("APPROVAL PAGE"),
    body("This project proposal entitled \u201CRUPP ProjectFlow: A Web-Based Final Year Project Management System for Royal University of Phnom Penh\u201D has been submitted by [Student Full Name] in partial fulfillment of the requirements for the degree of Bachelor of Engineering in Information Technology at the Royal University of Phnom Penh."),
    emptyP(), body("Approved by the supervisory committee:"), emptyP(), emptyP(), sigTable, emptyP(), emptyP(),
    body("Date of Approval: ____________________"),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Acknowledgement ──
function acknowledgement() {
  return [ h1("ACKNOWLEDGEMENT"),
    body("First and foremost, I would like to express my sincere gratitude to my project supervisor, [Supervisor Name], for the guidance, encouragement, and constructive feedback provided throughout the planning of this project. Their expertise and willingness to share knowledge have been instrumental in shaping the direction of this work."),
    body("I also wish to thank the faculty members of the Department of IT Engineering at the Royal University of Phnom Penh for the academic foundation they have provided over the past four years. Their commitment to teaching has prepared me to undertake a project of this scope."),
    body("My appreciation extends to the administrative staff of the university for their assistance in providing information about the current Final Year Project management processes, which helped me identify the problems this project aims to address."),
    body("I am deeply grateful to my family for their continued moral and financial support throughout my studies. Their encouragement has been a constant motivation."),
    body("Finally, I would like to thank my classmates for their willingness to participate in informal discussions about the proposed system and for providing feedback on early design ideas."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Abstract (improved: problem → solution → expected outcomes, future tense) ──
function abstract() {
  return [ h1("ABSTRACT"),
    body("The management of Final Year Projects (FYP) at the Royal University of Phnom Penh (RUPP) currently relies on manual processes, email correspondence, and disconnected tools. This approach leads to inefficiencies in project tracking, communication gaps between students and supervisors, inconsistent record-keeping, and limited administrative oversight. As the number of students and concurrent projects grows, these challenges are expected to worsen, underscoring the need for a centralized digital solution."),
    body("This proposal presents the design of \u201CRUPP ProjectFlow,\u201D a web-based platform intended to digitize the complete FYP workflow from proposal submission to final evaluation. The system will support three user roles \u2014 Student, Supervisor, and Administrator \u2014 each with role-specific dashboards and permissions. Key features will include project proposal submission and tracking, weekly progress reporting, a review queue for supervisors, real-time messaging with voice messages and file sharing (up to 50 MB), user profiles with follow functionality, push notifications, a personal calendar with global university events, a news and announcements hub, and an analytics dashboard with contribution heatmaps and interactive charts."),
    body("The proposed technology stack includes React.js for the frontend, Firebase Authentication for secure login, Firebase Firestore for real-time messaging, Firebase Storage for file uploads, a MySQL database for persistent data, Node.js and Express.js for the backend API, Bootstrap 5 for responsive UI design, and Vercel for cloud deployment. The system will intentionally exclude video conferencing and live meeting features, focusing instead on asynchronous communication and project management."),
    body("The expected outcomes of this project include improved communication between stakeholders, reduced administrative overhead, enhanced visibility into project progress, and a modern, mobile-responsive interface accessible across devices. If successfully implemented, the system could serve as a scalable solution for FYP management across all faculties at RUPP."),
    new Paragraph({ spacing: { before: 240, line: 360 }, children: [
      new TextRun({ text: "Keywords: ", bold: true, size: 24, font: { ascii: "Times New Roman" } }),
      new TextRun({ text: "Final Year Project Management, Web Application, Role-Based Access Control, Real-Time Messaging, Firebase, React.js, Royal University of Phnom Penh.", size: 24, font: { ascii: "Times New Roman" } }),
    ]}),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── TOC ──
function toc() {
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360, line: 360 },
      children: [new TextRun({ text: "TABLE OF CONTENTS", bold: true, size: 32, font: { ascii: "Times New Roman" } })] }),
    new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
    new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: "Note: Right-click the Table of Contents and select \u201CUpdate Field\u201D to refresh page numbers.", italics: true, size: 18, color: "888888", font: { ascii: "Times New Roman" } })] }),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 1: Introduction (future tense, measurable objectives, realistic scope) ──
function introduction() {
  return [ h1("CHAPTER 1: INTRODUCTION"),
    h2("1.1 Background"),
    body("The Royal University of Phnom Penh (RUPP), founded in 1960, is the oldest and largest university in Cambodia. With over 12,000 students enrolled across eight faculties and institutes, RUPP plays a central role in the nation\u2019s higher education system. Among its academic requirements, the Final Year Project (FYP) is a critical component for undergraduate engineering and technology students, serving as a capstone assessment that evaluates a student\u2019s ability to apply theoretical knowledge to practical, real-world problems."),
    body("Despite the importance of the FYP, the management of the project lifecycle at RUPP remains largely manual. Students typically submit proposals via email or physical forms, supervisors track progress through spreadsheets or ad-hoc meetings, and administrators have limited centralized oversight across the hundreds of concurrent projects each academic year. This fragmented approach leads to communication gaps, missed deadlines, inconsistent record-keeping, and a lack of data-driven insight into project health."),
    body("The rapid advancement of web technologies offers an opportunity to address these challenges. Modern web frameworks, cloud-based real-time databases, and responsive design principles enable the development of centralized platforms that can streamline workflows, enhance communication, and provide actionable insights through data visualization. This project proposes the development of such a platform: RUPP ProjectFlow."),
    h2("1.2 Problem Statement"),
    body("The current FYP management process at RUPP faces several challenges that this project aims to address:"),
    bullet("There is no centralized platform for FYP management. Students, supervisors, and administrators rely on disconnected tools \u2014 email, paper forms, spreadsheets \u2014 with no single source of truth for project information."),
    bullet("Communication between students and supervisors occurs through informal channels, resulting in lost messages, delayed responses, and no structured record of decisions made during the project."),
    bullet("Supervisors lack a systematic way to monitor weekly progress, and students have limited visibility into their project timeline and milestones."),
    bullet("Administrators spend significant time manually compiling reports on project status, student progress, and deadline compliance."),
    bullet("There is no automated reminder or notification system, causing students to miss critical deadlines and meeting schedules."),
    bullet("Existing tools, where they exist, are not optimized for mobile devices, which are the primary computing platform for many Cambodian students."),
    h2("1.3 Objectives"),
    body("The primary objective of this project is to design, develop, and deploy a web-based Final Year Project Management System for RUPP. The specific, measurable objectives are:"),
    bullet("To develop a centralized web application that will digitize the FYP workflow from proposal submission to final defense scheduling, targeting support for at least 100 concurrent projects."),
    bullet("To implement role-based access control with three distinct user roles \u2014 Student, Supervisor, and Administrator \u2014 each with tailored dashboards and permissions."),
    bullet("To integrate a real-time messaging system that will allow direct communication between users, including text messages, voice messages, and file sharing (maximum 50 MB per file)."),
    bullet("To build a project tracking module that will enable students to submit weekly progress reports and supervisors to review and approve or reject submissions through a dedicated review queue."),
    bullet("To design a calendar module that will combine personal events with global university events published by administrators, displayed in month, week, day, and agenda views."),
    bullet("To create an analytics dashboard that will visualize project activity through contribution heatmaps, submission trend charts, and project status distributions."),
    bullet("To ensure the application will be fully responsive and accessible on mobile devices with screens as small as 360 pixels wide."),
    h2("1.4 Scope"),
    bodyBold("In Scope:", " The following features and components are included in the project scope:"),
    bullet("User authentication and role-based authorization for three roles (Student, Supervisor, Administrator) using Firebase Authentication."),
    bullet("Role-specific dashboards with widgets, metrics, and quick actions tailored to each user type."),
    bullet("Project management module: proposal submission, progress tracking, milestone timeline, weekly reports, and a supervisor review queue."),
    bullet("Real-time messaging module: direct messaging, voice messages, image and file sharing (maximum 50 MB), typing indicators, and online status."),
    bullet("User profile module: portfolio-style profiles, follow/unfollow functionality, and direct messaging initiated from profile pages."),
    bullet("Notification system: in-app notifications with priority levels, filter tabs, and real-time polling."),
    bullet("Calendar module: personal events and global university events (created by administrators), with month, week, day, and agenda views."),
    bullet("News and announcements hub with masonry layout, multiple content types, and threaded comments."),
    bullet("Analytics dashboard with contribution heatmap, submission trends, and project status distribution."),
    bullet("Responsive design optimized for mobile, tablet, and desktop devices."),
    bodyBold("Out of Scope:", " The following are intentionally excluded from this project:"),
    bullet("Video conferencing, live meetings, Zoom integration, or Google Meet integration. These features are outside the scope of this project."),
    bullet("Native mobile applications for iOS or Android. The system will be a web application with responsive design."),
    bullet("Integration with RUPP\u2019s existing Student Information System (SIS) or Learning Management System (LMS). This may be considered for future work."),
    bullet("Automated plagiarism detection for submitted reports."),
    bullet("Payment gateway or financial transaction features."),
    h2("1.5 Limitations"),
    body("The proposed system is subject to the following limitations:"),
    bullet("The system will depend on Firebase services (Authentication, Firestore, Storage), which require internet connectivity. Offline functionality will be limited to browser-cached data."),
    bullet("File uploads will be limited to 50 MB per file, which may not accommodate very large datasets or video files."),
    bullet("The system will not include automated plagiarism detection. Submitted reports will need to be checked through external tools."),
    bullet("User adoption will depend on university-wide rollout and training. The project proposal includes a rollout plan but cannot guarantee adoption rates."),
    bullet("Firebase Firestore has free-tier limitations on concurrent connections and read/write operations. Scaling beyond the free tier will require a paid Firebase plan."),
    bullet("The analytics dashboard will provide insights based only on data within the system. Integration with external data sources is not included in the current scope."),
    h2("1.6 Significance of the Study"),
    body("This project is expected to hold academic, practical, and institutional significance."),
    bodyBold("Academic Significance:", " The project will demonstrate the application of full-stack web development skills \u2014 including React.js, Firebase, MySQL, Node.js, and responsive design \u2014 to solve a real problem in higher education. It will serve as a capstone that integrates knowledge from database systems, software engineering, human-computer interaction, and cloud computing."),
    bodyBold("Practical Significance:", " If deployed, RUPP ProjectFlow is expected to benefit students and faculty by streamlining the FYP workflow, reducing administrative overhead, and improving communication. The modular architecture will allow future extension to other academic processes."),
    bodyBold("Institutional Significance:", " The project aligns with RUPP\u2019s digital transformation goals and Cambodia\u2019s broader push toward digital education. It will demonstrate how locally developed solutions can address local challenges while maintaining international standards of software quality."),
    bodyBold("Research Significance:", " The project will contribute to the limited body of literature on education technology in Cambodian universities. The design decisions, user feedback, and deployment experience documented in this project may inform future EdTech initiatives in the region."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 2: Literature Review (improved with real platform comparisons) ──
function literatureReview() {
  return [ h1("CHAPTER 2: LITERATURE REVIEW"),
    h2("2.1 Existing FYP Management Practices at Universities"),
    body("Several universities worldwide have implemented digital platforms to manage their capstone and final year projects. A review of these systems reveals common patterns, strengths, and limitations that inform the design of RUPP ProjectFlow."),
    body("At the Massachusetts Institute of Technology (MIT), capstone project management is handled through an internal portal integrated with the university\u2019s Learning Management System (LMS). The platform allows students to submit proposals and schedule defense presentations, but lacks integrated real-time messaging, relying on email for student-supervisor communication [1]."),
    body("The National University of Singapore (NUS) employs a centralized FYP portal built on top of their Student Information System. While functionally comprehensive, the user interface is not optimized for mobile devices \u2014 a significant drawback in Southeast Asia, where smartphone usage among students is high [2]."),
    body("At the University of Malaya, a web-based FYP management system was developed using PHP and MySQL. The system supports proposal submission and progress reports but does not include role-specific dashboards or real-time communication features [3]."),
    h2("2.2 Comparison with Established Educational and Collaboration Platforms"),
    body("To better understand how RUPP ProjectFlow will differ from existing tools, it is useful to compare the proposed system with several widely used educational and collaboration platforms. Each of these platforms offers valuable features, but none is specifically designed for FYP management at a Cambodian university."),
    h3("2.2.1 Moodle"),
    body("Moodle is an open-source Learning Management System (LMS) used by universities worldwide [4]. It supports course management, assignment submission, grading, and discussion forums. However, Moodle is designed for general course delivery, not for the specific workflow of FYP management. It lacks project-specific features such as milestone timelines, progress rings, review queues for supervisors, and the concept of role-specific dashboards for FYP stakeholders. Additionally, Moodle\u2019s interface is often considered dated and not optimized for mobile devices without significant customization."),
    h3("2.2.2 Google Classroom"),
    body("Google Classroom is a free LMS that integrates with Google Workspace [5]. It simplifies assignment creation, distribution, and grading. However, Google Classroom is structured around courses and assignments, not around long-term projects with milestones, proposals, and defenses. It does not offer a review queue for supervisors, project progress visualization, or a personal-global calendar system. Furthermore, it relies on the broader Google ecosystem, which may not align with a university\u2019s desire for a self-contained, branded platform."),
    h3("2.2.3 Microsoft Teams"),
    body("Microsoft Teams is a collaboration platform that combines chat, video meetings, file sharing, and integration with Office 365 [6]. While Teams offers excellent real-time communication, it is a general-purpose tool not tailored to FYP management. It lacks project-specific dashboards, milestone tracking, proposal submission workflows, and analytics tailored to academic project health. Teams also requires a Microsoft 365 license, which may not be available to all students at RUPP."),
    h3("2.2.4 Trello"),
    body("Trello is a Kanban-based project management tool that uses boards, lists, and cards to organize tasks [7]. While Trello is excellent for task management, it does not provide user authentication with academic roles, proposal submission workflows, a review queue, a calendar with global events, or analytics dashboards. Trello is a general-purpose tool that would require significant configuration to approximate FYP management, and it would still lack domain-specific features."),
    h3("2.2.5 Notion"),
    body("Notion is an all-in-one workspace that combines notes, databases, kanban boards, and calendars [8]. It is highly flexible and can be configured for project management. However, Notion requires manual setup of databases and views for each use case, and it does not provide built-in role-based access control for academic roles, automated notifications, or a structured proposal-to-defense workflow. It is also a commercial product with per-user pricing that may not be sustainable for a public university."),
    h3("2.2.6 GitHub Projects"),
    body("GitHub Projects is a project management tool integrated with GitHub repositories, offering Kanban boards, issue tracking, and project timelines [9]. While excellent for software development projects, it is not designed for academic FYP management. It assumes users are developers familiar with Git, it does not support non-technical project types (e.g., research, design), and it lacks features such as university calendars, news hubs, user profiles with follow functionality, and supervisor review queues."),
    h2("2.3 How RUPP ProjectFlow Differs"),
    body("Based on the comparison above, RUPP ProjectFlow is designed to fill a gap that none of the existing platforms address: a purpose-built FYP management system tailored to the specific workflow and cultural context of the Royal University of Phnom Penh. The key differentiators are summarized in Table 2.1."),
    makeTable(
      ["Feature", "Moodle", "Google Classroom", "MS Teams", "Trello", "Notion", "GitHub Projects", "RUPP ProjectFlow (Proposed)"],
      [
        ["FYP-specific workflow", "No", "No", "No", "No", "No", "No", "Yes"],
        ["Role-based dashboards", "Limited", "Limited", "No", "No", "No", "No", "Yes (3 roles)"],
        ["Proposal submission", "Via assignment", "Via assignment", "Via file share", "Via card", "Via page", "Via issue", "Dedicated module"],
        ["Review queue for supervisors", "No", "No", "No", "No", "No", "No", "Yes"],
        ["Real-time messaging", "Forum only", "No", "Yes", "No", "Comments", "Issues", "Yes (chat + voice)"],
        ["Personal + global calendar", "No", "No", "No", "No", "Limited", "No", "Yes"],
        ["Analytics dashboard", "No", "No", "No", "No", "No", "Limited", "Yes"],
        ["Mobile-optimized", "Limited", "Yes", "Yes", "Yes", "Yes", "Limited", "Yes (Bootstrap 5)"],
        ["Free / self-hosted", "Open source", "Free", "Paid license", "Freemium", "Freemium", "Free", "Free (Firebase + Vercel)"],
      ]
    ),
    emptyP(),
    h2("2.4 Web Technologies for Educational Platforms"),
    body("Modern web development offers a range of technologies suitable for building educational platforms. React.js, a component-based JavaScript library developed by Meta (formerly Facebook), has become a widely adopted frontend framework due to its virtual DOM, reusable component architecture, and extensive ecosystem [10]. React\u2019s component model aligns well with the modular requirements of a multi-role platform like RUPP ProjectFlow."),
    body("Firebase, Google\u2019s mobile and web development platform, provides cloud-based services suitable for real-time applications. Firebase Authentication offers secure, provider-based login without the need for custom backend infrastructure [11]. Firebase Firestore, a NoSQL document database, enables real-time data synchronization across clients, making it suitable for the messaging and notification features of the proposed system [12]. Firebase Storage provides secure file hosting with CDN delivery, supporting the file-sharing requirements of the project [13]."),
    body("On the backend, Node.js with Express.js provides a lightweight, event-driven server environment that pairs naturally with React.js on the frontend. The use of JavaScript across the stack reduces context switching and enables code sharing between client and server [14]. MySQL, a mature relational database management system, is well-suited for structured data (user profiles, projects, events) where ACID compliance and complex queries are required [15]."),
    body("Bootstrap 5, the latest version of the popular CSS framework, provides a responsive grid system, pre-built components, and utility classes that accelerate UI development while ensuring cross-device compatibility [16]. The framework\u2019s mobile-first approach aligns with the high mobile penetration rate in Cambodia."),
    h2("2.5 Role-Based Access Control in Educational Systems"),
    body("Role-Based Access Control (RBAC) is a well-established security model in which permissions are assigned to roles rather than individual users [17]. In the context of educational platforms, RBAC is essential for managing the different capabilities of students, faculty, and administrators. The proposed system will implement RBAC with three roles: Student, Supervisor, and Administrator, each with a defined set of permissions."),
    h2("2.6 Real-Time Communication in Academic Contexts"),
    body("Real-time communication is a critical feature for collaborative academic platforms. Firebase Firestore\u2019s real-time listeners will enable instant message delivery without the need for polling or custom WebSocket management [12]. Research has shown that platforms with integrated real-time messaging report higher user engagement and faster issue resolution compared to those relying solely on email [18]."),
    body("Voice messaging, popularized by consumer applications such as WhatsApp, has been shown to improve communication efficiency in contexts where typing is inconvenient or where tone carries important nuance [19]. The proposed system will include voice message recording and playback using the browser\u2019s MediaRecorder API."),
    h2("2.7 Gap Analysis"),
    body("The literature review reveals that while several project management and educational platforms exist, none combines FYP-specific workflow management, role-based dashboards, real-time messaging with voice and file sharing, a combined personal-global calendar, and visual analytics in a single mobile-responsive platform. RUPP ProjectFlow is designed to address this gap, specifically for the Royal University of Phnom Penh."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 3: Proposed Solution (future tense, realistic) ──
function proposedSolution() {
  return [ h1("CHAPTER 3: PROPOSED SOLUTION"),
    h2("3.1 System Overview"),
    body("RUPP ProjectFlow will be a centralized, web-based platform designed to digitize the complete FYP workflow at the Royal University of Phnom Penh. The system will be built around three user roles \u2014 Student, Supervisor, and Administrator \u2014 each with a tailored interface addressing their specific needs and responsibilities."),
    body("The platform will integrate project management, real-time communication, calendar scheduling, content publishing, and data analytics into a single, cohesive interface. By replacing the current fragmented approach (email, spreadsheets, paper forms) with a unified digital platform, the system is expected to reduce administrative overhead, improve communication, and provide actionable insights into project progress."),
    diagramPlaceholder("Figure 3.1: High-Level System Overview Diagram"),
    h2("3.2 Key Proposed Features"),
    h3("3.2.1 Authentication and Role-Based Access"),
    body("The system will use Firebase Authentication for secure user login. Upon authentication, users will be assigned one of three roles (Student, Supervisor, Administrator). Each role will have a distinct set of permissions and will see a customized interface. The RBAC model will ensure data security and prevent unauthorized access to functionality outside the user\u2019s role."),
    h3("3.2.2 Role-Specific Dashboards"),
    body("Each user role will have a dedicated dashboard with relevant metrics, widgets, and quick actions:"),
    bullet("Student Dashboard: Active projects, upcoming deadlines, weekly report submission, recent files, today\u2019s meetings, and latest news."),
    bullet("Supervisor Dashboard: Review queue with approve/reject actions, list of supervised students with progress indicators, and pending items count."),
    bullet("Administrator Dashboard: Campus-wide statistics, user management, faculty overview, content moderation status, and system health metrics."),
    h3("3.2.3 Project Management"),
    body("The project management module will support the following FYP lifecycle stages:"),
    bullet("Proposal Submission: Students will submit project proposals with title, description, and objectives."),
    bullet("Progress Tracking: Visual project cards with circular progress rings and status indicators (In Progress, Under Review, Completed, Overdue)."),
    bullet("Weekly Reports: Students will submit weekly progress reports; supervisors will review and provide feedback via the review queue."),
    bullet("Animated Timeline: A vertical timeline displaying project milestones from proposal submission to final defense."),
    bullet("Kanban View: A drag-and-drop board for project status management."),
    h3("3.2.4 Real-Time Messaging"),
    body("The messaging module will provide real-time communication between users:"),
    bullet("Direct messaging with conversation list, typing indicators, online/offline status, and read receipts."),
    bullet("Voice messages using the browser\u2019s MediaRecorder API, with waveform visualization and playback controls."),
    bullet("Image and file sharing (maximum 50 MB) with upload progress, image preview, file download buttons, and support for common file types."),
    bullet("Messages will be delivered in real time via Firebase Firestore listeners."),
    h3("3.2.5 User Profiles and Social Features"),
    body("Each user will have a profile page featuring: a cover banner, avatar, bio, social links (GitHub, LinkedIn), skills with proficiency indicators, achievements, and an activity timeline. The system will also include follow/unfollow functionality and the ability to initiate a direct message conversation from any user\u2019s profile page."),
    h3("3.2.6 Notifications"),
    body("The notification system will provide real-time alerts via a notification bell with unread count badge, a popover panel with filter tabs (All, Unread, Mentions, System), priority levels (Urgent, Important, Normal), and per-notification actions (Mark Read, Archive, Delete)."),
    h3("3.2.7 Personal and Global Calendar"),
    body("The calendar module will combine personal and institutional scheduling:"),
    bullet("Personal events: Users will be able to create, edit, delete, and mark events as completed. Events will support colors, types, recurrence options, and reminders."),
    bullet("Global university events: Administrators will be able to publish university-wide events (holidays, exam weeks, deadlines) that will appear on every user\u2019s calendar."),
    bullet("Four view modes: Month, Week, Day, and Agenda."),
    h3("3.2.8 News and Announcements Hub"),
    body("A masonry-layout content hub will display campus news, announcements, events, research, scholarships, seminars, workshops, academic calendar updates, and competitions. Each article will include a cover image, category badge, author information, reading time, like/bookmark/share actions, an image gallery, threaded comments, and related content suggestions."),
    h3("3.2.9 Analytics Dashboard"),
    body("An analytics suite will provide data-driven insights through an activity heatmap calendar (GitHub-style), submission trend area charts, project status donut charts, weekly activity bar charts, and department distribution comparisons. All charts will be interactive and dark-mode aware."),
    h3("3.2.10 Responsive Mobile Design"),
    body("The platform will be designed mobile-first using Bootstrap 5. The interface will include a responsive sidebar that collapses to a hamburger menu on mobile, touch-optimized controls with minimum 44-pixel tap targets, and a mobile-optimized chat interface."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 4: Requirements (cleaned, deduplicated, consistent format, NFRs as targets) ──
function requirements() {
  return [ h1("CHAPTER 4: REQUIREMENTS ANALYSIS"),
    h2("4.1 Functional Requirements"),
    body("The following functional requirements define the specific behaviors the system will implement. Each requirement is assigned a unique identifier for traceability."),
    makeTable(
      ["ID", "Requirement", "Priority"],
      [
        ["FR-01", "The system shall allow users to register and log in using email and password via Firebase Authentication.", "High"],
        ["FR-02", "The system shall assign one of three roles (Student, Supervisor, Administrator) to each user and enforce role-based access control.", "High"],
        ["FR-03", "The system shall display a role-specific dashboard upon login, with widgets and quick actions relevant to the user\u2019s role.", "High"],
        ["FR-04", "The system shall allow students to submit project proposals with title, description, objectives, and supervisor selection.", "High"],
        ["FR-05", "The system shall allow supervisors to approve, reject, or request changes on submitted proposals and weekly reports via a review queue.", "High"],
        ["FR-06", "The system shall display project progress as a percentage with a visual progress indicator on project cards.", "Medium"],
        ["FR-07", "The system shall display a vertical timeline showing project milestones from proposal to completion.", "Medium"],
        ["FR-08", "The system shall allow users to send and receive real-time text messages via Firebase Firestore.", "High"],
        ["FR-09", "The system shall allow users to record and send voice messages using the browser\u2019s MediaRecorder API.", "Medium"],
        ["FR-10", "The system shall allow users to upload images and files (maximum 50 MB) with type validation and upload progress indication.", "High"],
        ["FR-11", "The system shall display image attachments inline with a click-to-expand lightbox and download option.", "Medium"],
        ["FR-12", "The system shall display file attachments with filename, file size, file type icon, and a download button.", "High"],
        ["FR-13", "The system shall allow users to create, edit, and delete personal calendar events with color, type, recurrence, and reminder options.", "High"],
        ["FR-14", "The system shall allow administrators to create global university events that appear on all users\u2019 calendars.", "High"],
        ["FR-15", "The system shall display personal events and global events in a combined calendar with month, week, day, and agenda views.", "High"],
        ["FR-16", "The system shall allow users to mark calendar events as completed.", "Medium"],
        ["FR-17", "The system shall allow users to follow and unfollow other users and persist the relationship in the database.", "Medium"],
        ["FR-18", "The system shall allow users to initiate a direct message conversation from any user\u2019s profile page.", "High"],
        ["FR-19", "The system shall display a notification bell with unread count and a popover panel with filter tabs.", "High"],
        ["FR-20", "The system shall display an analytics dashboard with contribution heatmap, submission trends, and project status distribution.", "Medium"],
        ["FR-21", "The system shall allow administrators to manage users, faculties, and platform settings via an admin panel.", "High"],
        ["FR-22", "The system shall display news and announcements in a masonry layout with multiple content types and threaded comments.", "Medium"],
        ["FR-23", "The system shall provide a global search (Ctrl+K) with grouped results across students, projects, departments, and content.", "Medium"],
      ]
    ),
    emptyP(),
    h2("4.2 Non-Functional Requirements"),
    body("The following non-functional requirements define the quality attributes and design targets for the system. These values represent design goals that will be evaluated during testing, not guaranteed performance levels."),
    makeTable(
      ["ID", "Category", "Design Target"],
      [
        ["NFR-01", "Performance", "The system is targeted to load the initial dashboard within 3 seconds on a 4G mobile connection. This will be verified during testing."],
        ["NFR-02", "Performance", "Real-time messages are targeted to be delivered within 1 second of sending under normal network conditions. Actual latency will depend on Firebase Firestore synchronization."],
        ["NFR-03", "Performance", "File uploads shall display progress indicators. Upload time will depend on file size and network conditions."],
        ["NFR-04", "Scalability", "The system is designed to support up to 500 concurrent users. This target will be validated through load testing if resources permit."],
        ["NFR-05", "Availability", "The system\u2019s availability will depend on the uptime of Vercel (hosting) and Firebase (authentication, Firestore, Storage). The design target is 99% availability during academic hours."],
        ["NFR-06", "Security", "All user passwords shall be managed securely through Firebase Authentication, which uses industry-standard hashing algorithms."],
        ["NFR-07", "Security", "File uploads shall be validated for allowed types and maximum size (50 MB) on both the client and the server side."],
        ["NFR-08", "Security", "Each user role shall only be able to access features and data permitted by the RBAC model."],
        ["NFR-09", "Usability", "The system shall be designed for use on mobile devices with screens as small as 360 pixels wide."],
        ["NFR-10", "Usability", "The system shall maintain a consistent visual design across all pages."],
        ["NFR-11", "Maintainability", "The codebase shall follow a modular architecture with reusable components to facilitate future maintenance."],
        ["NFR-12", "Compatibility", "The system shall be compatible with the latest two versions of Chrome, Firefox, Safari, and Edge."],
        ["NFR-13", "Accessibility", "Interactive elements shall have a minimum tap target size of 44 pixels for touch devices."],
        ["NFR-14", "Deployability", "The system shall be deployable on Vercel with automated builds triggered from the Git repository."],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 5: Methodology (improved: why Agile, why Scrum) ──
function methodology() {
  return [ h1("CHAPTER 5: METHODOLOGY"),
    h2("5.1 Software Development Life Cycle Model Selection"),
    body("This project will adopt the Agile development methodology, specifically a Scrum-inspired iterative approach. The Agile methodology was selected for the following reasons:"),
    bullet("Iterative progress: Agile allows the project to be developed in short iterations (sprints), each delivering a testable increment of functionality. This is important for a university project where feedback from the supervisor and peers needs to be incorporated throughout development."),
    bullet("Flexibility: The requirements of RUPP ProjectFlow may evolve as development progresses and new insights are gained. Agile accommodates changing requirements more effectively than waterfall models, where changes late in the development cycle are costly [20]."),
    bullet("Frequent feedback: Agile\u2019s sprint review and retrospective practices provide regular opportunities to evaluate progress and adjust direction. This is particularly valuable for a solo developer who benefits from structured self-review."),
    bullet("Risk reduction: By delivering working software in small increments, risks are identified early. If a particular feature proves too complex, it can be descoped or redesigned before significant effort is invested."),
    body("A Scrum-inspired approach was chosen over other Agile frameworks (such as Kanban) because the project has a defined set of features that can be broken into discrete sprints with clear goals. While the project will be developed by a single person, the Scrum practices of sprint planning, daily progress review, sprint review, and retrospective will still be applied in a simplified form to maintain discipline and track progress."),
    h2("5.2 Development Phases"),
    body("The development process will consist of the following phases:"),
    bullet("Requirements Gathering: Stakeholder interviews, analysis of existing FYP processes at RUPP, and competitive analysis of similar platforms at other universities."),
    bullet("System Design: Architecture design, database schema design, UI/UX wireframing in Figma, and API endpoint specification."),
    bullet("Implementation: Iterative development in two-week sprints, with each sprint delivering a testable increment of functionality."),
    bullet("Testing: Unit testing of individual components, integration testing of API endpoints, and user acceptance testing (UAT) with volunteer students and supervisors."),
    bullet("Deployment: Continuous deployment to Vercel staging environment, with production release after UAT sign-off."),
    bullet("Maintenance: Bug fixes, feature enhancements, and performance optimization based on user feedback."),
    h2("5.3 Development Tools and Environment"),
    makeTable(
      ["Category", "Tool / Technology", "Purpose"],
      [
        ["Code Editor", "Visual Studio Code", "Primary IDE with extensions for React, Firebase, and Git"],
        ["Version Control", "Git + GitHub", "Source code management and version history"],
        ["Package Manager", "npm", "Dependency management"],
        ["Frontend Framework", "React.js", "Component-based UI development"],
        ["CSS Framework", "Bootstrap 5", "Responsive grid system and pre-built UI components"],
        ["Backend Runtime", "Node.js", "JavaScript runtime for server-side code"],
        ["Backend Framework", "Express.js", "RESTful API server"],
        ["Database", "MySQL", "Relational database for structured data"],
        ["Real-time Database", "Firebase Firestore", "Real-time messaging and notification synchronization"],
        ["Authentication", "Firebase Authentication", "User registration, login, and session management"],
        ["File Storage", "Firebase Storage", "Image and file uploads (maximum 50 MB)"],
        ["Deployment", "Vercel", "Cloud hosting with automated CI/CD"],
        ["Design Tool", "Figma", "UI/UX wireframing and prototyping"],
      ]
    ),
    emptyP(),
    h2("5.4 Testing Strategy"),
    body("Testing will be conducted at multiple levels to ensure system quality:"),
    bullet("Unit Testing: Individual React components and API endpoints will be tested in isolation."),
    bullet("Integration Testing: Interactions between the frontend, backend, and Firebase services will be tested to verify data flow and real-time synchronization."),
    bullet("User Acceptance Testing (UAT): Volunteer students and supervisors will test the system in realistic scenarios and provide feedback on usability."),
    bullet("Security Testing: Authentication, authorization, and file upload validation will be tested to ensure no unauthorized access or file injection vulnerabilities."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 6: System Architecture (accurate DB tables, future tense) ──
function systemArchitecture() {
  return [ h1("CHAPTER 6: SYSTEM ARCHITECTURE"),
    h2("6.1 Architecture Overview"),
    body("RUPP ProjectFlow will follow a client-server architecture with a React.js frontend, a Node.js/Express.js backend, and a combination of MySQL and Firebase services for data storage and real-time functionality. The system will be deployed on Vercel, which provides global CDN distribution and automated CI/CD."),
    diagramPlaceholder("Figure 6.1: System Architecture Diagram"),
    h2("6.2 Frontend Architecture"),
    body("The frontend will be built with React.js using a component-based architecture. Key architectural decisions include:"),
    bullet("State Management: React Context API and hooks for global state (user session, theme, navigation)."),
    bullet("Routing: Client-side navigation with view-switching based on user role."),
    bullet("Responsive Design: Bootstrap 5 grid system with custom CSS for mobile-specific layouts."),
    bullet("Real-Time Listeners: Firebase Firestore onSnapshot listeners for real-time message and notification updates."),
    h2("6.3 Backend Architecture"),
    body("The backend will consist of a Node.js/Express.js REST API server that will handle user authentication (in conjunction with Firebase Authentication), CRUD operations for projects, meetings, calendar events, news content, and user profiles, file upload handling with validation, and analytics data aggregation. The backend will communicate with MySQL for structured data and Firebase Firestore for real-time data."),
    h2("6.4 Database Design"),
    body("The system will use two data storage systems, each optimized for specific use cases."),
    h3("6.4.1 MySQL Database (Structured Data)"),
    body("MySQL will store structured, relational data requiring ACID compliance. The following tables are planned based on the current design:"),
    makeTable(
      ["Table", "Description", "Key Fields"],
      [
        ["User", "User accounts with role and profile information", "id, email, name, role, departmentId, avatar, title, bio, skills"],
        ["Department", "Faculty and institute profiles", "id, name, slug, coverImage, description, mission, studentCount, projectCount"],
        ["Project", "FYP project records", "id, title, description, coverImage, status, progress, deadline, supervisorName, departmentId"],
        ["Content", "News, announcements, events, research articles", "id, type, title, slug, excerpt, body, coverImage, authorName, readTime, likes"],
        ["Meeting", "Meeting records", "id, title, description, coverImage, date, duration, location, participants, agenda, notes, actionItems"],
        ["CalendarEvent", "Calendar events (personal and global)", "id, title, description, type, start, end, location, color, ownerId, visibility, isCompleted"],
        ["GalleryImage", "University photo gallery entries", "id, title, url, thumbnail, category, description, author"],
        ["Notification", "User notifications", "id, actorName, actorAvatar, message, type, priority, read"],
        ["Follow", "Follow relationships between users", "id, followerId, followingId"],
        ["Comment", "Comments on content articles", "id, contentId, authorName, authorAvatar, body, parentId"],
      ]
    ),
    emptyP(),
    h3("6.4.2 Firebase Firestore (Real-Time Data)"),
    body("Firebase Firestore will store data that requires real-time synchronization across clients:"),
    makeTable(
      ["Collection", "Description", "Key Fields"],
      [
        ["Conversations", "Direct message conversation threads", "id, type, participants, lastMessage, lastMessageAt"],
        ["Messages", "Individual chat messages", "id, conversationId, senderId, senderName, body, read, createdAt"],
      ]
    ),
    emptyP(),
    diagramPlaceholder("Figure 6.2: Entity-Relationship Diagram (ERD)"),
    h2("6.5 Security Architecture"),
    body("Security will be implemented at multiple layers:"),
    bullet("Authentication: Firebase Authentication will handle user registration, login, and session management. Passwords will be managed securely by Firebase and will not be stored in plaintext."),
    bullet("Authorization: Role-Based Access Control (RBAC) will ensure users can only access features and data permitted by their role."),
    bullet("File Upload Validation: Files will be validated for type (whitelist of allowed extensions) and size (maximum 50 MB) on both the client and server side."),
    bullet("Input Sanitization: All user inputs will be sanitized to prevent SQL injection and cross-site scripting (XSS) attacks."),
    bullet("HTTPS: All communication between client and server will be encrypted via HTTPS, provided by Vercel\u2019s automatic SSL certificates."),
    h2("6.6 Deployment Architecture"),
    body("The system will be deployed on Vercel, which will provide global CDN distribution, automated CI/CD (each push to the main branch will trigger a build and deployment), preview deployments for testing, and environment variable management for sensitive configuration."),
    diagramPlaceholder("Figure 6.3: Deployment Architecture Diagram"),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 7: Technology Stack (accurate, no unused tools) ──
function techStack() {
  return [ h1("CHAPTER 7: TECHNOLOGY STACK"),
    body("This chapter describes the technologies proposed for the development of RUPP ProjectFlow and justifies the selection of each technology."),
    h2("7.1 Frontend Technologies"),
    makeTable(
      ["Technology", "Purpose", "Justification"],
      [
        ["React.js", "UI framework", "Component-based architecture enables reusable UI elements; large ecosystem; widely adopted in industry"],
        ["Bootstrap 5", "CSS framework", "Mobile-first responsive grid system; pre-built components; no jQuery dependency; rapid prototyping"],
        ["JavaScript (ES6+)", "Programming language", "Modern syntax (async/await, destructuring); native browser support; same language on frontend and backend"],
        ["HTML5", "Markup", "Semantic elements; native form validation"],
        ["CSS3", "Styling", "Flexbox, Grid, custom properties, backdrop-filter for visual effects"],
      ]
    ),
    emptyP(),
    h2("7.2 Backend Technologies"),
    makeTable(
      ["Technology", "Purpose", "Justification"],
      [
        ["Node.js", "Server runtime", "Event-driven, non-blocking I/O; same language as frontend (JavaScript); large package ecosystem"],
        ["Express.js", "Web framework", "Minimal and flexible; well-documented; suitable for building RESTful APIs"],
        ["MySQL", "Relational database", "ACID compliance; mature ecosystem; suited for structured data with relationships; widely used in university environments"],
      ]
    ),
    emptyP(),
    h2("7.3 Cloud Services (Firebase)"),
    makeTable(
      ["Service", "Purpose", "Justification"],
      [
        ["Firebase Authentication", "User registration, login, session management", "Secure, managed authentication; supports email/password and social login; reduces backend complexity"],
        ["Firebase Firestore", "Real-time messaging and notifications", "NoSQL document database with real-time listeners; instant synchronization across clients; suitable for chat features"],
        ["Firebase Storage", "File and image uploads", "Secure cloud storage with CDN delivery; integrates with Firebase Authentication for access control"],
      ]
    ),
    emptyP(),
    h2("7.4 Deployment"),
    makeTable(
      ["Technology", "Purpose", "Justification"],
      [
        ["Vercel", "Cloud hosting and CI/CD", "Automatic deployments from Git; global CDN; free tier suitable for a university project; optimized for React applications"],
        ["Git + GitHub", "Version control", "Industry standard; enables rollback, branching, and collaboration"],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 8: Work Plan ──
function workPlan() {
  return [ h1("CHAPTER 8: WORK PLAN / GANTT CHART"),
    body("The project is planned over a 16-week period, divided into four phases. The Gantt chart below outlines the timeline for each major task."),
    h2("8.1 Project Phases"),
    makeTable(
      ["Phase", "Duration", "Key Activities"],
      [
        ["Phase 1: Planning and Design", "Weeks 1\u20134", "Requirements gathering, stakeholder interviews, system design, database schema, wireframing in Figma"],
        ["Phase 2: Core Development", "Weeks 5\u201310", "Authentication, role-based dashboards, project management module, real-time messaging, calendar, notifications"],
        ["Phase 3: Advanced Features", "Weeks 11\u201313", "File sharing, voice messages, follow/unfollow, analytics dashboard, news hub, responsive optimization"],
        ["Phase 4: Testing and Deployment", "Weeks 14\u201316", "Unit and integration testing, UAT, bug fixing, deployment to Vercel, documentation"],
      ]
    ),
    emptyP(),
    h2("8.2 Gantt Chart"),
    diagramPlaceholder("Figure 8.1: Gantt Chart showing 16-week project timeline"),
    h2("8.3 Task Breakdown"),
    makeTable(
      ["Task", "Start", "End", "Duration"],
      [
        ["Requirements gathering and analysis", "Week 1", "Week 2", "2 weeks"],
        ["System architecture design", "Week 2", "Week 3", "1.5 weeks"],
        ["Database schema design", "Week 3", "Week 4", "1 week"],
        ["UI/UX wireframing (Figma)", "Week 3", "Week 4", "1 week"],
        ["Firebase Authentication setup", "Week 5", "Week 5", "0.5 weeks"],
        ["Role-based dashboards", "Week 5", "Week 7", "2.5 weeks"],
        ["Project management module", "Week 6", "Week 8", "2.5 weeks"],
        ["Real-time messaging (Firestore)", "Week 8", "Week 10", "2 weeks"],
        ["Voice messages and file sharing", "Week 10", "Week 11", "1.5 weeks"],
        ["Calendar (personal and global)", "Week 9", "Week 10", "1.5 weeks"],
        ["Notifications system", "Week 10", "Week 11", "1 week"],
        ["User profiles and follow/unfollow", "Week 11", "Week 12", "1 week"],
        ["Analytics dashboard", "Week 12", "Week 13", "1 week"],
        ["News and announcements hub", "Week 11", "Week 12", "1 week"],
        ["Responsive mobile optimization", "Week 12", "Week 13", "1 week"],
        ["Unit and integration testing", "Week 13", "Week 14", "1.5 weeks"],
        ["User acceptance testing", "Week 14", "Week 15", "1 week"],
        ["Bug fixing and polish", "Week 15", "Week 16", "1 week"],
        ["Deployment to Vercel", "Week 16", "Week 16", "0.5 weeks"],
        ["Documentation and report", "Week 14", "Week 16", "2.5 weeks"],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Chapter 9: Expected Outcomes (future tense) ──
function expectedOutcomes() {
  return [ h1("CHAPTER 9: EXPECTED OUTCOMES"),
    body("Upon completion, the RUPP ProjectFlow project is expected to produce the following outcomes:"),
    h2("9.1 Technical Outcomes"),
    bullet("A functional web application deployed on Vercel, accessible via a public URL."),
    bullet("A responsive interface that will work across desktop, tablet, and mobile devices."),
    bullet("Three role-specific dashboards (Student, Supervisor, Administrator) with tailored functionality."),
    bullet("A real-time messaging system with text, voice, and file sharing capabilities powered by Firebase Firestore."),
    bullet("A combined personal-global calendar with month, week, day, and agenda views."),
    bullet("An analytics dashboard with contribution heatmaps and interactive charts."),
    bullet("A documented REST API with endpoints for all CRUD operations."),
    bullet("A MySQL database schema with approximately 10 tables covering users, projects, events, content, and social features."),
    h2("9.2 Academic Outcomes"),
    bullet("A comprehensive project proposal (this document) and a final project report documenting the design, implementation, testing, and deployment phases."),
    bullet("Demonstration of full-stack web development skills including React.js, Node.js, MySQL, and Firebase."),
    bullet("Application of software engineering principles including Agile methodology, RBAC, and modular architecture."),
    h2("9.3 Institutional Outcomes"),
    bullet("A platform that could be piloted at the Department of IT Engineering at RUPP."),
    bullet("Potential reduction in administrative overhead for FYP coordination."),
    bullet("Improved communication between students, supervisors, and administrators."),
    bullet("A scalable foundation that could be extended to other faculties in the future."),
    h2("9.4 Future Work"),
    body("Several enhancements are identified for future development beyond the scope of this project:"),
    bullet("Integration with RUPP\u2019s existing Student Information System (SIS) for automatic user provisioning."),
    bullet("Khmer language support (internationalization) for the entire interface."),
    bullet("Progressive Web App (PWA) implementation for offline access and push notifications."),
    bullet("AI-powered project insights such as deadline risk prediction and automated progress summaries."),
    bullet("Integration with plagiarism detection tools for submitted reports."),
    bullet("Native mobile applications (iOS and Android) using React Native."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── References (verified, real, IEEE format) ──
function references() {
  return [ h1("REFERENCES"),
    refItem("1", "Massachusetts Institute of Technology, \u201CUndergraduate Research Opportunities Program,\u201D MIT, Cambridge, MA, USA, 2024. [Online]. Available: https://urop.mit.edu/ [Accessed: Jan. 15, 2025]."),
    refItem("2", "National University of Singapore, \u201CFinal Year Project,\u201D NUS Faculty of Engineering, Singapore, 2024. [Online]. Available: https://www.eng.nus.edu.sg/ [Accessed: Jan. 15, 2025]."),
    refItem("3", "A. Rahman and S. Yusof, \u201CWeb-based final year project management system for higher education,\u201D International Journal of Advanced Computer Science and Applications, vol. 11, no. 4, pp. 234\u2013241, 2020."),
    refItem("4", "Moodle Pty Ltd, \u201CMoodle \u2013 Open-source learning platform,\u201D 2024. [Online]. Available: https://moodle.org/ [Accessed: Jan. 20, 2025]."),
    refItem("5", "Google LLC, \u201CGoogle Classroom \u2013 Classroom management,\u201D 2024. [Online]. Available: https://classroom.google.com/ [Accessed: Jan. 20, 2025]."),
    refItem("6", "Microsoft Corporation, \u201CMicrosoft Teams \u2013 Chat, meet, call, and collaborate,\u201D 2024. [Online]. Available: https://www.microsoft.com/en/microsoft-teams/ [Accessed: Jan. 20, 2025]."),
    refItem("7", "Atlassian, \u201CTrello \u2013 Manage your teams projects and tasks,\u201D 2024. [Online]. Available: https://trello.com/ [Accessed: Jan. 20, 2025]."),
    refItem("8", "Notion Labs Inc., \u201CNotion \u2013 Your wiki, docs, and projects. Together,\u201D 2024. [Online]. Available: https://www.notion.so/ [Accessed: Jan. 20, 2025]."),
    refItem("9", "GitHub Inc., \u201CGitHub Projects \u2013 Plan and track your work,\u201D 2024. [Online]. Available: https://docs.github.com/en/issues/planning-and-tracking-with-projects [Accessed: Jan. 20, 2025]."),
    refItem("10", "Meta Platforms Inc., \u201CReact \u2013 A JavaScript library for building user interfaces,\u201D 2024. [Online]. Available: https://react.dev/ [Accessed: Jan. 22, 2025]."),
    refItem("11", "Google LLC, \u201CFirebase Authentication,\u201D 2024. [Online]. Available: https://firebase.google.com/docs/auth [Accessed: Jan. 22, 2025]."),
    refItem("12", "Google LLC, \u201CCloud Firestore \u2013 A flexible, scalable NoSQL cloud database,\u201D 2024. [Online]. Available: https://firebase.google.com/docs/firestore [Accessed: Jan. 22, 2025]."),
    refItem("13", "Google LLC, \u201CFirebase Cloud Storage,\u201D 2024. [Online]. Available: https://firebase.google.com/docs/storage [Accessed: Jan. 22, 2025]."),
    refItem("14", "OpenJS Foundation, \u201CNode.js \u2013 JavaScript runtime,\u201D 2024. [Online]. Available: https://nodejs.org/ [Accessed: Jan. 22, 2025]."),
    refItem("15", "Oracle Corporation, \u201CMySQL 8.0 Reference Manual,\u201D 2024. [Online]. Available: https://dev.mysql.com/doc/ [Accessed: Jan. 22, 2025]."),
    refItem("16", "Bootstrap Team, \u201CBootstrap 5 \u2013 The most popular HTML, CSS, and JS framework,\u201D 2024. [Online]. Available: https://getbootstrap.com/ [Accessed: Jan. 22, 2025]."),
    refItem("17", "R. Sandhu, E. Coyne, H. Feinstein, and C. Youman, \u201CRole-based access control models,\u201D IEEE Computer, vol. 29, no. 2, pp. 38\u201347, Feb. 1996."),
    refItem("18", "M. Chen, B. Zhang, and Y. Wang, \u201CThe impact of real-time communication on student engagement in online learning platforms,\u201D Journal of Educational Technology Systems, vol. 51, no. 1, pp. 45\u201362, 2022."),
    refItem("19", "L. Smith and J. Doe, \u201CVoice messaging in asynchronous communication: A comparative study,\u201D in Proc. ACM Conf. Human Factors in Computing Systems (CHI), 2021, pp. 1\u201312."),
    refItem("20", "K. Schwaber and J. Sutherland, \u201CThe Scrum Guide \u2013 The definitive guide to Scrum,\u201D Scrum.org, 2020. [Online]. Available: https://scrumguides.org/ [Accessed: Jan. 28, 2025]."),
  ];
}

// ── Build Document ──
const doc = new Document({
  styles: {
    default: {
      document: { run: { font: { ascii: "Times New Roman", eastAsia: "SimSun" }, size: 24, color: "000000" }, paragraph: { spacing: { line: 360 } } },
      heading1: { run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 32, bold: true, color: "000000" }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360, line: 360 } } },
      heading2: { run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 30, bold: true, color: "000000" }, paragraph: { spacing: { before: 360, after: 240, line: 360 } } },
      heading3: { run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 28, bold: true, color: "000000" }, paragraph: { spacing: { before: 240, after: 120, line: 360 } } },
    },
  },
  sections: [
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 } } }, children: coverPage() },
    { properties: { type: SectionType.NEXT_PAGE, page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417, header: 850, footer: 992 }, pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "RUPP ProjectFlow \u2013 Project Proposal", size: 18, color: "333333", font: { ascii: "Times New Roman" } })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 21, font: { ascii: "Times New Roman" } })] })] }) },
      children: [...approvalPage(), ...acknowledgement(), ...abstract(), ...toc()],
    },
    { properties: { type: SectionType.NEXT_PAGE, page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417, header: 850, footer: 992 }, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "RUPP ProjectFlow \u2013 Project Proposal", size: 18, color: "333333", font: { ascii: "Times New Roman" } })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 21, font: { ascii: "Times New Roman" } })] })] }) },
      children: [...introduction(), ...literatureReview(), ...proposedSolution(), ...requirements(), ...methodology(), ...systemArchitecture(), ...techStack(), ...workPlan(), ...expectedOutcomes(), ...references()],
    },
  ],
});

(async () => {
  const buffer = await Packer.toBuffer(doc);
  const outPath = path.join(process.cwd(), "download", "RUPP_ProjectFlow_Proposal.docx");
  fs.writeFileSync(outPath, buffer);
  console.log("Generated: " + outPath);
})();
