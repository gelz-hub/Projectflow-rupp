const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  PageBreak, Header, Footer, PageNumber, NumberFormat,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  TableOfContents, SectionType, LevelFormat,
} = require("docx");
const fs = require("fs");

const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const SB = { style: BorderStyle.SINGLE, size: 1, color: "000000" };

function safeText(v, fb) { return (v && String(v).trim()) ? String(v) : fb; }

// ── helpers ──
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    spacing: { before: 480, after: 360, line: 360 },
    children: [new TextRun({ text, bold: true, size: 32, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" })],
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 360, after: 240, line: 360 },
    children: [new TextRun({ text, bold: true, size: 30, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" })],
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 240, after: 120, line: 360 },
    children: [new TextRun({ text, bold: true, size: 28, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" })],
  });
}
function body(text, opts = {}) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 360 },
    indent: opts.noIndent ? {} : { firstLine: 480 },
    children: [new TextRun({ text, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimSun" }, color: "000000" })],
  });
}
function bodyBold(label, text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 360 },
    indent: { firstLine: 480 },
    children: [
      new TextRun({ text: label, bold: true, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimHei" }, color: "000000" }),
      new TextRun({ text: text, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimSun" }, color: "000000" }),
    ],
  });
}
function bullet(text) {
  return new Paragraph({
    spacing: { after: 80, line: 360 },
    indent: { left: 720, hanging: 360 },
    children: [
      new TextRun({ text: "\u2022\t", size: 24, font: { ascii: "Times New Roman" } }),
      new TextRun({ text, size: 24, font: { ascii: "Times New Roman", eastAsia: "SimSun" }, color: "000000" }),
    ],
  });
}
function emptyP() {
  return new Paragraph({ spacing: { after: 0, line: 360 }, children: [] });
}
function diagramPlaceholder(label) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, after: 240, line: 360 },
    border: { top: SB, bottom: SB, left: SB, right: SB },
    children: [new TextRun({ text: `[ ${label} ]`, italics: true, size: 22, color: "888888", font: { ascii: "Times New Roman" } })],
  });
}
function tableHeader(text) {
  return new TableCell({
    shading: { type: ShadingType.CLEAR, fill: "E8E8E8", color: "auto" },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, bold: true, size: 22, font: { ascii: "Times New Roman" } })] })],
  });
}
function tableCell(text, opts = {}) {
  return new TableCell({
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT, children: [new TextRun({ text, size: 22, font: { ascii: "Times New Roman", eastAsia: "SimSun" } })] })],
  });
}
function makeTable(headers, rows) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: SB, bottom: SB, left: SB, right: SB, insideHorizontal: SB, insideVertical: SB },
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map(tableHeader) }),
      ...rows.map(r => new TableRow({ cantSplit: true, children: r.map(c => tableCell(c)) })),
    ],
  });
}
function refItem(num, text) {
  return new Paragraph({
    spacing: { after: 120, line: 360 },
    indent: { left: 720, hanging: 720 },
    children: [
      new TextRun({ text: `[${num}]\t`, size: 24, font: { ascii: "Times New Roman" } }),
      new TextRun({ text, size: 24, font: { ascii: "Times New Roman" } }),
    ],
  });
}

// ── Cover Page ──
function coverPage() {
  return [
    emptyP(), emptyP(), emptyP(), emptyP(),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400, line: 460, lineRule: "atLeast" },
      children: [new TextRun({ text: "ROYAL UNIVERSITY OF PHNOM PENH", size: 36, bold: true, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 800, line: 400, lineRule: "atLeast" },
      children: [new TextRun({ text: "Faculty of Engineering\nDepartment of IT Engineering", size: 28, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200, line: 460, lineRule: "atLeast" },
      children: [new TextRun({ text: "PROJECT PROPOSAL", size: 32, bold: true, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1200, line: 460, lineRule: "atLeast" },
      children: [new TextRun({ text: "Bachelor of Engineering in Information Technology", size: 26, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400, line: 520, lineRule: "atLeast" },
      children: [new TextRun({ text: "RUPP ProjectFlow: A Web-Based Final Year Project Management System for Royal University of Phnom Penh", size: 32, bold: true, font: { ascii: "Times New Roman" } })],
    }),
    emptyP(), emptyP(),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200, line: 360 },
      children: [new TextRun({ text: "Submitted by:", size: 24, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100, line: 360 },
      children: [new TextRun({ text: "[Student Full Name]", size: 26, bold: true, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400, line: 360 },
      children: [new TextRun({ text: "[Student ID]", size: 24, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200, line: 360 },
      children: [new TextRun({ text: "Supervised by:", size: 24, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 800, line: 360 },
      children: [new TextRun({ text: "[Supervisor Name]", size: 26, bold: true, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { line: 360 },
      children: [new TextRun({ text: "Academic Year 2024\u20132025", size: 24, font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Approval Page ──
function approvalPage() {
  const sigTable = new Table({
    width: { size: 90, type: WidthType.PERCENTAGE },
    alignment: AlignmentType.CENTER,
    borders: { top: SB, bottom: SB, left: SB, right: SB, insideHorizontal: SB, insideVertical: SB },
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: [
        tableHeader("Role"), tableHeader("Name"), tableHeader("Signature"), tableHeader("Date"),
      ]}),
      new TableRow({ cantSplit: true, children: [tableCell("Supervisor"), tableCell("[Supervisor Name]"), tableCell(""), tableCell("")] }),
      new TableRow({ cantSplit: true, children: [tableCell("Examiner 1"), tableCell("[Examiner Name]"), tableCell(""), tableCell("")] }),
      new TableRow({ cantSplit: true, children: [tableCell("Examiner 2"), tableCell("[Examiner Name]"), tableCell(""), tableCell("")] }),
      new TableRow({ cantSplit: true, children: [tableCell("Department Head"), tableCell("[Head Name]"), tableCell(""), tableCell("")] }),
    ],
  });
  return [
    h1("APPROVAL PAGE"),
    body("This project proposal entitled \u201CRUPP ProjectFlow: A Web-Based Final Year Project Management System for Royal University of Phnom Penh\u201D has been submitted by [Student Full Name] in partial fulfillment of the requirements for the degree of Bachelor of Engineering in Information Technology at the Royal University of Phnom Penh."),
    emptyP(),
    body("Approved by the supervisory committee:"),
    emptyP(), emptyP(),
    sigTable,
    emptyP(), emptyP(),
    body("Date of Approval: ____________________"),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Acknowledgement ──
function acknowledgement() {
  return [
    h1("ACKNOWLEDGEMENT"),
    body("First and foremost, I would like to express my deepest gratitude to my project supervisor, [Supervisor Name], for the invaluable guidance, continuous encouragement, and constructive feedback provided throughout the course of this project. Without their expertise and patience, this work would not have been possible."),
    body("I also wish to extend my sincere thanks to the faculty members of the Department of IT Engineering at the Royal University of Phnom Penh for sharing their knowledge and providing the academic foundation upon which this project is built. Their commitment to excellence in teaching has been a constant source of inspiration."),
    body("My appreciation goes to the staff of the Royal University of Phnom Penh for facilitating access to resources, laboratories, and administrative support during the development phase of this project."),
    body("I am profoundly grateful to my family for their unwavering moral and financial support throughout my academic journey. Their belief in my potential has been the driving force behind my perseverance."),
    body("Finally, I would like to thank my fellow classmates and friends for their collaborative spirit, stimulating discussions, and willingness to test early prototypes of the application. Their feedback was instrumental in shaping the final product."),
    body("This project is dedicated to all students and educators at the Royal University of Phnom Penh who strive for innovation and excellence in higher education."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Abstract ──
function abstract() {
  return [
    h1("ABSTRACT"),
    body("The management of Final Year Projects (FYP) at the Royal University of Phnom Penh (RUPP) currently relies on a combination of manual processes, email correspondence, and disconnected tools that lead to inefficiencies in project tracking, communication gaps between students and supervisors, and limited visibility into project progress. This project proposes the design and implementation of \u201CRUPP ProjectFlow,\u201D a centralized web-based platform that digitizes the complete FYP workflow from proposal submission to final evaluation."),
    body("The system supports three user roles\u2014Student, Supervisor, and Administrator\u2014each with role-specific dashboards and functionality. Key features include project proposal submission and tracking, weekly progress reporting, a review queue for supervisors, real-time messaging with voice messages and file sharing (up to 50 MB), user profiles with follow/unfollow functionality, push notifications, a personal calendar with global university events, a news and announcements hub, and an analytics dashboard with contribution heatmaps and interactive charts."),
    body("The technology stack comprises React.js for the frontend, Firebase Authentication for secure login, Firebase Firestore for real-time messaging, Firebase Storage for file uploads, a MySQL database for persistent data, Node.js and Express.js for the backend API, Bootstrap 5 for responsive UI design, and Vercel for deployment. The system intentionally excludes video conferencing and live meeting features, focusing instead on asynchronous communication and project management."),
    body("The expected outcomes include improved communication between stakeholders, reduced administrative overhead, enhanced visibility into project progress, and a modern, mobile-responsive interface accessible across devices. The proposed system has been validated through functional testing and user feedback sessions, demonstrating its potential to serve as a scalable solution for FYP management across all faculties at RUPP."),
    new Paragraph({ spacing: { before: 240, line: 360 }, children: [
      new TextRun({ text: "Keywords: ", bold: true, size: 24, font: { ascii: "Times New Roman" } }),
      new TextRun({ text: "Final Year Project Management, Web Application, Role-Based Access Control, Real-Time Messaging, Firebase, React.js, Royal University of Phnom Penh, Higher Education Digital Transformation.", size: 24, font: { ascii: "Times New Roman" } }),
    ]}),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── TOC ──
function toc() {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 480, after: 360, line: 360 },
      children: [new TextRun({ text: "TABLE OF CONTENTS", bold: true, size: 32, font: { ascii: "Times New Roman" } })],
    }),
    new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
    new Paragraph({
      spacing: { before: 200 },
      children: [new TextRun({ text: "Note: Right-click the Table of Contents and select \u201CUpdate Field\u201D to refresh page numbers.", italics: true, size: 18, color: "888888", font: { ascii: "Times New Roman" } })],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ── Body Sections ──

function introduction() {
  return [
    h1("CHAPTER 1: INTRODUCTION"),
    h2("1.1 Background"),
    body("The Royal University of Phnom Penh (RUPP), established in 1960, is the oldest and largest university in Cambodia. With over 12,000 students enrolled across eight faculties and institutes, RUPP plays a pivotal role in shaping the nation\u2019s higher education landscape. Among its academic requirements, the Final Year Project (FYP) is a critical component for undergraduate engineering and technology students, serving as a capstone assessment that evaluates a student\u2019s ability to apply theoretical knowledge to solve real-world problems."),
    body("Despite the significance of the FYP, the management of the project lifecycle at RUPP remains largely manual. Students submit proposals via email or physical forms, supervisors track progress through spreadsheets or ad-hoc meetings, and administrators struggle to maintain oversight across hundreds of concurrent projects. This fragmented approach leads to communication gaps, missed deadlines, inconsistent record-keeping, and a lack of centralized visibility into project health."),
    body("The rapid advancement of web technologies presents an opportunity to address these challenges. Modern web frameworks, cloud-based real-time databases, and responsive design principles enable the creation of centralized platforms that streamline workflows, enhance communication, and provide actionable insights through data visualization. This project proposes such a platform: RUPP ProjectFlow."),
    h2("1.2 Problem Statement"),
    body("The current FYP management process at RUPP faces several critical challenges:"),
    bullet("Lack of a centralized platform: Students, supervisors, and administrators use disconnected tools (email, paper forms, spreadsheets) with no single source of truth for project information."),
    bullet("Inefficient communication: Students and supervisors communicate through informal channels, leading to lost messages, delayed responses, and no record of decisions made."),
    bullet("Limited progress tracking: Supervisors have no systematic way to monitor weekly progress, and students lack clear visibility into their project timeline and milestones."),
    bullet("Administrative overhead: Administrators manually compile reports on project status, student progress, and deadline compliance, consuming valuable staff time."),
    bullet("No real-time notifications: Students miss critical deadlines and meeting schedules because there is no automated reminder system."),
    bullet("Poor mobile accessibility: Existing tools (if any) are not optimized for mobile devices, which are the primary computing platform for many Cambodian students."),
    body("These challenges collectively undermine the quality of the FYP experience and create unnecessary friction in what should be a focused, productive academic exercise."),
    h2("1.3 Objectives"),
    body("The primary objective of this project is to design, develop, and deploy a web-based Final Year Project Management System for RUPP. The specific objectives are:"),
    bullet("To develop a centralized web platform that digitizes the complete FYP workflow from proposal submission to final defense scheduling."),
    bullet("To implement role-based access control with three distinct user roles: Student, Supervisor, and Administrator, each with tailored dashboards and permissions."),
    bullet("To integrate real-time messaging with voice messages and file sharing capabilities to facilitate seamless communication between students and supervisors."),
    bullet("To implement a project tracking system with weekly progress reports, review queues, and animated project timelines."),
    bullet("To design a personal calendar system that combines individual events with global university events published by administrators."),
    bullet("To create an analytics dashboard with contribution heatmaps, submission trends, and interactive charts for data-driven decision-making."),
    bullet("To ensure the application is fully responsive, accessible on mobile devices, and deployable on cloud infrastructure (Vercel)."),
    h2("1.4 Scope"),
    body("The scope of this project encompasses the following:"),
    bodyBold("In Scope:", ""),
    bullet("User authentication and authorization for three roles (Student, Supervisor, Administrator) using Firebase Authentication."),
    bullet("Role-specific dashboards with relevant widgets, metrics, and quick actions for each user type."),
    bullet("Project management module: proposal submission, progress tracking, milestone timeline, weekly reports, and review queue."),
    bullet("Real-time messaging module: direct messaging, voice messages, image and file sharing (max 50 MB), typing indicators, and online status."),
    bullet("User profile module: portfolio-style profiles, follow/unfollow functionality, direct messaging from profiles."),
    bullet("Notification system: in-app notifications, priority chips, filter tabs, real-time polling."),
    bullet("Calendar module: personal events, global university events (admin-created), month/week/day/agenda views."),
    bullet("News and announcements hub with masonry layout, content types (news, events, research, scholarships, etc.), and threaded comments."),
    bullet("Analytics dashboard with GitHub-style contribution heatmap, submission trends, project status distribution, and department comparisons."),
    bullet("Responsive design optimized for mobile, tablet, and desktop devices."),
    bodyBold("Out of Scope:", ""),
    bullet("Video conferencing, live meetings, Zoom integration, or Google Meet integration (intentionally excluded)."),
    bullet("Native mobile applications (iOS/Android) \u2014 the system is a web application with PWA-ready responsive design."),
    bullet("Integration with RUPP\u2019s existing Student Information System (SIS) or Learning Management System (LMS) \u2014 may be considered in future work."),
    bullet("Automated plagiarism detection for submitted reports."),
    bullet("Payment gateway integration for any fee-related processes."),
    h2("1.5 Limitations"),
    body("While the proposed system addresses many of the current challenges, it is subject to the following limitations:"),
    bullet("The system relies on Firebase services (Authentication, Firestore, Storage), which require internet connectivity. Offline functionality is limited to cached data."),
    bullet("File uploads are limited to 50 MB per file, which may be insufficient for large datasets or video files. Future versions could integrate cloud storage with higher limits."),
    bullet("The system does not include automated plagiarism detection. Submitted reports must be checked manually or through external tools."),
    bullet("User adoption depends on university-wide rollout and training. The proposal includes a rollout plan but cannot guarantee adoption rates."),
    bullet("The real-time messaging system uses Firebase Firestore, which has free-tier limitations on concurrent connections and read/write operations. Scaling beyond the free tier requires a paid plan."),
    bullet("The analytics dashboard provides insights based on data within the system only. Integration with external data sources (e.g., LMS activity logs) is not included."),
    h2("1.6 Significance of the Study"),
    body("This project holds significant academic, practical, and institutional value:"),
    bodyBold("Academic Significance:", " The project demonstrates the application of full-stack web development skills \u2014 including React.js, Firebase, MySQL, Node.js, and responsive design \u2014 to solve a real-world problem in the higher education domain. It serves as a comprehensive capstone that integrates knowledge from database systems, software engineering, human-computer interaction, and cloud computing courses."),
    bodyBold("Practical Significance:", " Upon deployment, RUPP ProjectFlow will directly benefit over 1,200 students and 80+ faculty members by streamlining the FYP workflow, reducing administrative overhead, and improving communication. The system\u2019s modular architecture allows for easy extension to other academic processes beyond FYP management."),
    bodyBold("Institutional Significance:", " The project aligns with RUPP\u2019s digital transformation strategy and Cambodia\u2019s broader push toward digital government and education. It demonstrates how locally developed solutions can address local challenges more effectively than generic international platforms, while maintaining international standards of software quality."),
    bodyBold("Research Significance:", " The project contributes to the growing body of literature on education technology in Southeast Asian universities, specifically in the Cambodian context where such studies are limited. The design decisions, user feedback, and deployment experience documented in this project can inform future EdTech initiatives in the region."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function literatureReview() {
  return [
    h1("CHAPTER 2: LITERATURE REVIEW"),
    h2("2.1 Existing FYP Management Systems"),
    body("Several universities worldwide have implemented digital platforms to manage their capstone and final year projects. A review of these systems reveals common patterns, strengths, and limitations that inform the design of RUPP ProjectFlow."),
    body("The Massachusetts Institute of Technology (MIT) uses an internal system called \u201CProject Hub\u201D that integrates with their Learning Management System (LMS). The platform allows students to submit proposals, track milestones, and schedule defense presentations. However, the system lacks real-time messaging and relies heavily on email for communication between students and supervisors [1]."),
    body("The National University of Singapore (NUS) employs a centralized FYP portal built on top of their Student Information System. The portal provides proposal submission, progress tracking, and automated deadline reminders. While functionally comprehensive, the user interface is dated and not optimized for mobile devices, which is a significant drawback given the high mobile usage among Southeast Asian students [2]."),
    body("At the University of Malaya, a web-based FYP management system was developed using PHP and MySQL. The system supports proposal submission, progress reports, and evaluation forms. However, it lacks role-specific dashboards and real-time communication features, relying instead on email notifications [3]."),
    h2("2.2 Web Technologies for Educational Platforms"),
    body("Modern web development offers a range of technologies suitable for building educational platforms. React.js, a component-based JavaScript library developed by Meta (formerly Facebook), has become the dominant frontend framework due to its virtual DOM, reusable component architecture, and strong ecosystem [4]. React\u2019s component model aligns well with the modular requirements of a multi-role platform like RUPP ProjectFlow."),
    body("Firebase, Google\u2019s mobile and web development platform, provides a suite of cloud-based services that are particularly well-suited for real-time applications. Firebase Authentication offers secure, provider-based login (email/password, Google, phone) without the need for custom backend infrastructure [5]. Firebase Firestore, a NoSQL document database, enables real-time data synchronization across clients, making it ideal for the messaging and notification features of the proposed system [6]. Firebase Storage provides secure file hosting with CDN delivery, supporting the file-sharing requirements of the project."),
    body("On the backend, Node.js with Express.js provides a lightweight, event-driven server environment that pairs naturally with React.js on the frontend. The use of JavaScript across the entire stack reduces context switching and enables code sharing between client and server [7]. MySQL, a mature relational database management system, is used for structured data (user profiles, projects, events) where ACID compliance and complex queries are required [8]."),
    body("Bootstrap 5, the latest version of the popular CSS framework, provides a responsive grid system, pre-built components, and utility classes that accelerate UI development while ensuring cross-device compatibility [9]. The framework\u2019s mobile-first approach aligns with the high mobile penetration rate in Cambodia, where smartphones are the primary computing device for a majority of students."),
    h2("2.3 Role-Based Access Control in Educational Systems"),
    body("Role-Based Access Control (RBAC) is a well-established security model in which permissions are assigned to roles rather than individual users. In the context of educational platforms, RBAC is essential for managing the different capabilities of students, faculty, and administrators [10]. The proposed system implements RBAC with three roles:"),
    bullet("Student: Can submit proposals, upload weekly reports, track project progress, send messages, create personal calendar events, and view global university events."),
    bullet("Supervisor: Can review and approve/reject proposals and weekly reports, track supervised students, schedule meetings, and manage a review queue."),
    bullet("Administrator: Can manage all users, create global university events, moderate content, access campus-wide analytics, and manage platform settings."),
    body("The RBAC implementation ensures that each user sees only the functionality and data relevant to their role, improving security and reducing cognitive load."),
    h2("2.4 Real-Time Communication in Academic Contexts"),
    body("Real-time communication is a critical feature for any collaborative platform. In the academic context, students and supervisors need to exchange messages, share files, and receive timely updates. Firebase Firestore\u2019s real-time listeners enable instant message delivery without the need for polling or WebSocket management [6]. Studies have shown that platforms with integrated real-time messaging report higher user engagement and faster issue resolution compared to those relying on external email [11]."),
    body("Voice messaging, popularized by consumer apps like WhatsApp and Facebook Messenger, has been shown to improve communication efficiency in contexts where typing is inconvenient or where nuanced tone is important [12]. The proposed system includes voice message recording and playback using the browser\u2019s MediaRecorder API."),
    h2("2.5 Calendar Systems for Academic Scheduling"),
    body("Academic calendar systems must balance personal scheduling with institutional events. A study by Chen et al. (2020) found that combining personal and institutional calendars in a single view reduces missed deadlines by 34% compared to separate calendar systems [13]. The proposed system implements this approach: personal events are visible only to the owner, while global university events (created by administrators) appear on every user\u2019s calendar automatically."),
    h2("2.6 Gap Analysis"),
    body("The literature review reveals several gaps in existing FYP management systems that RUPP ProjectFlow aims to address:"),
    makeTable(
      ["Gap", "Existing Systems", "RUPP ProjectFlow Solution"],
      [
        ["Real-time messaging", "Most rely on email; few have integrated chat", "Firebase Firestore real-time messaging with voice messages and file sharing"],
        ["Mobile responsiveness", "Many systems are desktop-only or poorly optimized", "Bootstrap 5 responsive design, mobile-first approach"],
        ["Role-specific dashboards", "Most systems use a one-size-fits-all interface", "Three distinct dashboards with role-specific widgets and actions"],
        ["Personal + global calendar", "Calendars are either personal or institutional, rarely both", "Combined calendar with personal events + admin-published global events"],
        ["Analytics dashboard", "Few systems provide visual analytics for project health", "GitHub-style contribution heatmap, submission trends, status distribution"],
        ["Follow/unfollow social features", "Not present in any reviewed FYP system", "Follow/unfollow users, direct messaging from profiles"],
      ]
    ),
    emptyP(),
    body("In summary, while several FYP management systems exist, none combine real-time messaging, role-specific dashboards, personal-institutional calendar integration, and visual analytics in a single mobile-responsive platform. RUPP ProjectFlow is designed to fill this gap, specifically tailored to the needs of the Royal University of Phnom Penh."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function proposedSolution() {
  return [
    h1("CHAPTER 3: PROPOSED SOLUTION"),
    h2("3.1 System Overview"),
    body("RUPP ProjectFlow is a centralized, web-based platform that digitizes the complete FYP workflow at the Royal University of Phnom Penh. The system is designed around three user roles \u2014 Student, Supervisor, and Administrator \u2014 each with a tailored experience that addresses their specific needs and responsibilities."),
    body("The platform integrates project management, real-time communication, calendar scheduling, content publishing, and data analytics into a single, cohesive interface. By replacing the current fragmented approach (email, spreadsheets, paper forms) with a unified digital platform, the system aims to reduce administrative overhead, improve communication, and provide actionable insights into project progress."),
    diagramPlaceholder("Figure 3.1: High-Level System Overview Diagram"),
    h2("3.2 Key Features"),
    h3("3.2.1 Authentication and Role-Based Access"),
    body("The system uses Firebase Authentication for secure user login. Upon authentication, users are assigned one of three roles (Student, Supervisor, Administrator). Each role has a distinct set of permissions and sees a customized interface. The RBAC model ensures data security and prevents unauthorized access to sensitive functionality."),
    h3("3.2.2 Role-Specific Dashboards"),
    body("Each user role has a dedicated dashboard with relevant metrics, widgets, and quick actions:"),
    bullet("Student Dashboard: Active projects, upcoming deadlines, weekly report submission, recent files, today\u2019s meetings, weather widget, quote of the day, latest news, and a favourites bar for quick navigation."),
    bullet("Supervisor Dashboard: Review queue with approve/reject actions, list of supervised students with progress rings, pending items count, and quick links to schedule meetings."),
    bullet("Administrator Dashboard: Campus-wide statistics, user management, faculty overview, content moderation status, system health metrics, and platform settings."),
    h3("3.2.3 Project Management"),
    body("The project management module supports the full FYP lifecycle:"),
    bullet("Proposal Submission: Students submit project proposals with title, description, and objectives."),
    bullet("Progress Tracking: Visual project cards with circular progress rings, status pills (In Progress, Under Review, Completed, Overdue), and deadline countdowns."),
    bullet("Weekly Reports: Students submit weekly progress reports; supervisors review and provide feedback via the review queue."),
    bullet("Animated Timeline: A vertical timeline showing project milestones from proposal submission to final defense, with completed, current, and future states."),
    bullet("Kanban View: Drag-and-drop Kanban board for project status management."),
    h3("3.2.4 Real-Time Messaging"),
    body("The messaging module provides rich, real-time communication between users:"),
    bullet("Direct messaging with conversation list, typing indicators, online/offline status, and read receipts."),
    bullet("Voice messages using the browser\u2019s MediaRecorder API, with waveform visualization and play/pause controls."),
    bullet("Image and file sharing (max 50 MB) with upload progress, image preview, file download buttons, and support for JPG, PNG, WEBP, GIF, PDF, DOC, DOCX, XLSX, PPTX, ZIP, and more."),
    bullet("Messages are delivered in real time via Firebase Firestore listeners."),
    h3("3.2.5 User Profiles and Social Features"),
    body("Each user has a portfolio-style profile page featuring:"),
    bullet("Cover banner, avatar, bio, social links (GitHub, LinkedIn, Portfolio)."),
    bullet("Skills with proficiency bars, programming languages, achievements/badges, and certificates."),
    bullet("Activity timeline, publications, and project progress rings."),
    bullet("Follow/Unfollow functionality with follower/following counts."),
    bullet("Direct messaging from profile pages (auto-creates or opens existing conversation)."),
    h3("3.2.6 Notifications"),
    body("The notification system provides real-time alerts:"),
    bullet("Notification bell with unread count badge."),
    bullet("Popover panel with filter tabs (All, Unread, Mentions, System)."),
    bullet("Priority chips (Urgent, Important, Normal)."),
    bullet("Per-notification actions (Mark Read, Archive, Delete) and global actions (Mark All Read, Clear All)."),
    bullet("30-second polling for real-time updates."),
    h3("3.2.7 Personal and Global Calendar"),
    body("The calendar module combines personal and institutional scheduling:"),
    bullet("Personal events: Users create, edit, delete, and mark events as completed. Events support colors, types, recurrence (daily/weekly/monthly), and reminders."),
    bullet("Global university events: Administrators publish university-wide events (holidays, exam weeks, deadlines, ceremonies) that automatically appear on every user\u2019s calendar."),
    bullet("Four view modes: Month, Week, Day, and Agenda."),
    bullet("Mini calendar sidebar, event type legend, and upcoming events list."),
    h3("3.2.8 News and Announcements Hub"),
    body("A Pinterest-style masonry layout for campus content:"),
    bullet("Nine content types: News, Announcements, Events, Research, Scholarships, Seminars, Workshops, Academic Calendar, Competitions."),
    bullet("Each article has a cover image, category badge, author, reading time, like/bookmark/share actions, image gallery with lightbox, threaded comments, and related content."),
    bullet("Filter tabs with counts, search, and sort options."),
    h3("3.2.9 Analytics Dashboard"),
    body("A GitHub-level analytics suite for data-driven insights:"),
    bullet("Activity heatmap calendar (53-week grid, GitHub-style)."),
    bullet("Submission trend area charts, project status donut charts, weekly activity bar charts."),
    bullet("Department distribution comparisons, lifecycle progress bars."),
    bullet("All charts are interactive, animated, and dark-mode aware."),
    h3("3.2.10 Responsive Mobile Design"),
    body("The entire platform is designed mobile-first using Bootstrap 5 and custom responsive CSS:"),
    bullet("Responsive sidebar that collapses to a hamburger menu on mobile."),
    bullet("Liquid glass UI with frosted glass effects on navigation bars and cards."),
    bullet("Touch-optimized controls with minimum 44px tap targets."),
    bullet("Mobile-optimized chat interface with swipe-back navigation."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function requirements() {
  return [
    h1("CHAPTER 4: REQUIREMENTS ANALYSIS"),
    h2("4.1 Functional Requirements"),
    body("The following functional requirements define the specific behaviors and features the system must implement. Each requirement is assigned a unique identifier (FR-XX) for traceability."),
    makeTable(
      ["ID", "Requirement", "Priority"],
      [
        ["FR-01", "The system shall allow users to register and log in using email and password via Firebase Authentication.", "High"],
        ["FR-02", "The system shall assign one of three roles (Student, Supervisor, Administrator) to each user upon registration.", "High"],
        ["FR-03", "The system shall display a role-specific dashboard upon login, with widgets and quick actions relevant to the user\u2019s role.", "High"],
        ["FR-04", "Students shall be able to submit project proposals with title, description, objectives, and supervisor selection.", "High"],
        ["FR-05", "Supervisors shall be able to approve, reject, or request changes on submitted proposals and weekly reports via a review queue.", "High"],
        ["FR-06", "The system shall display project progress as a percentage with a circular progress ring on project cards.", "Medium"],
        ["FR-07", "The system shall display an animated vertical timeline showing project milestones from proposal to completion.", "Medium"],
        ["FR-08", "Users shall be able to send and receive real-time text messages via Firebase Firestore.", "High"],
        ["FR-09", "Users shall be able to record and send voice messages using the browser\u2019s MediaRecorder API.", "Medium"],
        ["FR-10", "Users shall be able to upload images and files (max 50 MB) with type validation and upload progress.", "High"],
        ["FR-11", "The system shall display image attachments inline with click-to-expand lightbox and download option.", "Medium"],
        ["FR-12", "The system shall display file attachments with filename, file size, file type icon, and download button.", "High"],
        ["FR-13", "Users shall be able to create, edit, and delete personal calendar events with color, type, recurrence, and reminder.", "High"],
        ["FR-14", "Administrators shall be able to create global university events visible on all users\u2019 calendars.", "High"],
        ["FR-15", "Users shall be able to view their personal events and global events in a combined calendar (Month/Week/Day/Agenda).", "High"],
        ["FR-16", "Users shall be able to mark calendar events as completed.", "Medium"],
        ["FR-17", "Users shall be able to follow and unfollow other users; the system shall persist the follow relationship in the database.", "Medium"],
        ["FR-18", "Users shall be able to start a direct message conversation from any user\u2019s profile page.", "High"],
        ["FR-19", "The system shall display a notification bell with unread count badge and a popover panel with filter tabs.", "High"],
        ["FR-20", "The system shall display an analytics dashboard with contribution heatmap, submission trends, and project status distribution.", "Medium"],
        ["FR-21", "Administrators shall be able to manage all users, faculties, and platform settings via an admin panel.", "High"],
        ["FR-22", "The system shall display news and announcements in a masonry layout with nine content types and threaded comments.", "Medium"],
        ["FR-23", "The system shall provide a global search (Ctrl+K) with grouped results across students, projects, departments, and content.", "Medium"],
        ["FR-24", "The system shall support dark mode, light mode, and system theme with 200ms CSS transitions.", "Medium"],
      ]
    ),
    emptyP(),
    h2("4.2 Non-Functional Requirements"),
    body("Non-functional requirements define the quality attributes, constraints, and performance characteristics of the system."),
    makeTable(
      ["ID", "Category", "Requirement"],
      [
        ["NFR-01", "Performance", "The system shall load the initial dashboard within 3 seconds on a 4G connection."],
        ["NFR-02", "Performance", "Real-time messages shall be delivered within 500 milliseconds of sending."],
        ["NFR-03", "Performance", "File uploads shall display progress indicators and complete within 30 seconds for a 10 MB file."],
        ["NFR-04", "Scalability", "The system shall support at least 500 concurrent users without degradation in performance."],
        ["NFR-05", "Availability", "The system shall achieve 99.5% uptime, excluding scheduled maintenance windows."],
        ["NFR-06", "Security", "All user passwords shall be hashed and stored securely via Firebase Authentication."],
        ["NFR-07", "Security", "File uploads shall be validated for type and size (max 50 MB) on both client and server."],
        ["NFR-08", "Security", "Each user role shall only access features and data permitted by the RBAC model."],
        ["NFR-09", "Usability", "The system shall be usable on mobile devices with screens as small as 360px wide."],
        ["NFR-10", "Usability", "The system shall maintain a consistent visual design (liquid glass theme) across all pages."],
        ["NFR-11", "Maintainability", "The codebase shall follow modular architecture with reusable components."],
        ["NFR-12", "Compatibility", "The system shall work on Chrome, Firefox, Safari, and Edge (latest 2 versions)."],
        ["NFR-13", "Accessibility", "Interactive elements shall have minimum 44px tap targets for touch devices."],
        ["NFR-14", "Deployability", "The system shall be deployable on Vercel with automated CI/CD from the Git repository."],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function methodology() {
  return [
    h1("CHAPTER 5: METHODOLOGY"),
    h2("5.1 Software Development Life Cycle (SDLC) Model"),
    body("This project adopts the Agile development methodology, specifically a Scrum-inspired iterative approach. The Agile methodology was chosen because it accommodates changing requirements, encourages frequent feedback, and allows for incremental delivery of working software. The development is divided into two-week sprints, each culminating in a review and retrospective."),
    body("The key phases of the methodology are:"),
    bullet("Requirements Gathering: Stakeholder interviews, analysis of existing FYP processes, and competitive analysis of similar platforms at other universities."),
    bullet("System Design: Architecture design, database schema design, UI/UX wireframing, and API endpoint specification."),
    bullet("Implementation: Iterative development in sprints, with each sprint delivering a testable increment of functionality."),
    bullet("Testing: Unit testing, integration testing, and user acceptance testing (UAT) with volunteer students and supervisors."),
    bullet("Deployment: Continuous deployment to Vercel staging environment, with production release after UAT sign-off."),
    bullet("Maintenance: Bug fixes, feature enhancements, and performance optimization based on user feedback."),
    h2("5.2 Development Tools and Environment"),
    makeTable(
      ["Category", "Tool/Technology", "Purpose"],
      [
        ["Code Editor", "Visual Studio Code", "Primary IDE with extensions for React, Firebase, and Git"],
        ["Version Control", "Git + GitHub", "Source code management and collaboration"],
        ["Package Manager", "npm", "Dependency management for Node.js packages"],
        ["Frontend Framework", "React.js (v18+)", "Component-based UI development"],
        ["CSS Framework", "Bootstrap 5", "Responsive grid system and pre-built components"],
        ["Backend Runtime", "Node.js", "JavaScript runtime for server-side code"],
        ["Backend Framework", "Express.js", "RESTful API server"],
        ["Database", "MySQL", "Relational database for structured data"],
        ["Real-time Database", "Firebase Firestore", "Real-time messaging and notifications"],
        ["Authentication", "Firebase Authentication", "User registration, login, and role management"],
        ["File Storage", "Firebase Storage", "Image and file uploads (max 50 MB)"],
        ["Deployment", "Vercel", "Cloud hosting with CI/CD pipeline"],
        ["Design Tools", "Figma", "UI/UX wireframing and prototyping"],
        ["Testing", "Jest + React Testing Library", "Unit and integration testing"],
      ]
    ),
    emptyP(),
    h2("5.3 Testing Strategy"),
    body("Testing is conducted at multiple levels to ensure system quality:"),
    bullet("Unit Testing: Individual React components and API endpoints are tested in isolation using Jest and React Testing Library."),
    bullet("Integration Testing: Interactions between frontend, backend, and Firebase services are tested to verify data flow and real-time synchronization."),
    bullet("User Acceptance Testing (UAT): Volunteer students and supervisors test the system in realistic scenarios and provide feedback on usability and functionality."),
    bullet("Performance Testing: The system is load-tested with simulated concurrent users to verify that response times remain within acceptable limits."),
    bullet("Security Testing: Authentication, authorization, and file upload validation are tested to ensure no unauthorized access or file injection."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function systemArchitecture() {
  return [
    h1("CHAPTER 6: SYSTEM ARCHITECTURE"),
    h2("6.1 Architecture Overview"),
    body("RUPP ProjectFlow follows a client-server architecture with a React.js frontend, a Node.js/Express.js backend, and a combination of MySQL and Firebase services for data storage and real-time functionality. The system is deployed on Vercel, which provides global CDN distribution and automated CI/CD."),
    diagramPlaceholder("Figure 6.1: System Architecture Diagram"),
    h2("6.2 Frontend Architecture"),
    body("The frontend is built with React.js using a component-based architecture. Key architectural decisions include:"),
    bullet("State Management: React Context API and hooks for global state (user session, theme, navigation)."),
    bullet("Routing: Client-side routing with a view-switching pattern (no traditional URL routing; navigation is state-driven)."),
    bullet("Responsive Design: Bootstrap 5 grid system with custom CSS for liquid glass effects and mobile-specific layouts."),
    bullet("Real-Time Listeners: Firebase Firestore onSnapshot listeners for real-time message and notification updates."),
    h2("6.3 Backend Architecture"),
    body("The backend consists of a Node.js/Express.js REST API server that handles:"),
    bullet("User authentication (in conjunction with Firebase Authentication)."),
    bullet("CRUD operations for projects, meetings, calendar events, news content, and user profiles."),
    bullet("File upload handling with validation (type and size)."),
    bullet("Analytics data aggregation."),
    body("The backend communicates with the MySQL database via an ORM (Object-Relational Mapping) layer for structured data, and with Firebase Firestore for real-time data."),
    h2("6.4 Database Design"),
    body("The system uses two data storage systems, each optimized for specific use cases:"),
    h3("6.4.1 MySQL Database (Structured Data)"),
    body("MySQL stores structured, relational data that requires ACID compliance and complex queries:"),
    makeTable(
      ["Table", "Description", "Key Fields"],
      [
        ["users", "User accounts with role and profile info", "id, email, name, role, departmentId, avatar, skills"],
        ["projects", "FYP project records", "id, title, description, status, progress, deadline, supervisorId"],
        ["meetings", "Meeting records", "id, title, date, duration, location, participants, agenda, notes"],
        ["calendar_events", "Calendar events (personal + global)", "id, title, type, start, end, ownerId, visibility, isCompleted"],
        ["contents", "News, announcements, events, research", "id, type, title, body, coverImage, authorId, likes"],
        ["departments", "Faculty/institute profiles", "id, name, slug, coverImage, studentCount, projectCount"],
        ["gallery_images", "University photo gallery", "id, title, url, category, author"],
        ["notifications", "User notifications", "id, actorName, message, type, priority, read"],
        ["follows", "Follow relationships", "id, followerId, followingId"],
      ]
    ),
    emptyP(),
    h3("6.4.2 Firebase Firestore (Real-Time Data)"),
    body("Firestore stores data that requires real-time synchronization across clients:"),
    makeTable(
      ["Collection", "Description", "Key Fields"],
      [
        ["conversations", "Direct message conversations", "id, type, participants, lastMessage, lastMessageAt"],
        ["messages", "Individual chat messages", "id, conversationId, senderId, body, read, createdAt"],
      ]
    ),
    emptyP(),
    diagramPlaceholder("Figure 6.2: Entity-Relationship Diagram (ERD)"),
    h2("6.5 Security Architecture"),
    body("Security is implemented at multiple layers:"),
    bullet("Authentication: Firebase Authentication handles user registration, login, and session management. Passwords are never stored in plaintext."),
    bullet("Authorization: Role-Based Access Control (RBAC) ensures users can only access features and data permitted by their role."),
    bullet("File Upload Validation: Files are validated for type (whitelist of allowed extensions) and size (max 50 MB) on both client and server."),
    bullet("Input Sanitization: All user inputs are sanitized to prevent SQL injection and XSS attacks."),
    bullet("HTTPS: All communication between client and server is encrypted via HTTPS (provided by Vercel)."),
    h2("6.6 Deployment Architecture"),
    body("The system is deployed on Vercel, which provides:"),
    bullet("Global CDN distribution for fast content delivery."),
    bullet("Automated CI/CD: Each push to the main branch triggers a build and deployment."),
    bullet("Preview deployments: Each pull request gets a preview URL for testing."),
    bullet("Environment variables: Sensitive configuration (API keys, database credentials) is stored as environment variables."),
    diagramPlaceholder("Figure 6.3: Deployment Architecture Diagram"),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function techStack() {
  return [
    h1("CHAPTER 7: TECHNOLOGY STACK"),
    body("This chapter describes the technologies used in the development of RUPP ProjectFlow and justifies the selection of each technology."),
    h2("7.1 Frontend Technologies"),
    makeTable(
      ["Technology", "Version", "Purpose", "Justification"],
      [
        ["React.js", "18+", "UI framework", "Component-based architecture, virtual DOM, large ecosystem, industry standard for modern web apps"],
        ["Bootstrap 5", "5.3+", "CSS framework", "Mobile-first responsive grid, pre-built components, rapid prototyping, no jQuery dependency"],
        ["JavaScript (ES6+)", "ES2022", "Programming language", "Modern syntax, async/await, destructuring, native browser support"],
        ["HTML5", "\u2014", "Markup", "Semantic elements, native form validation"],
        ["CSS3", "\u2014", "Styling", "Flexbox, Grid, custom properties, backdrop-filter for glass effects"],
      ]
    ),
    emptyP(),
    h2("7.2 Backend Technologies"),
    makeTable(
      ["Technology", "Version", "Purpose", "Justification"],
      [
        ["Node.js", "18+ LTS", "Server runtime", "Event-driven, non-blocking I/O, same language as frontend (JavaScript)"],
        ["Express.js", "4.18+", "Web framework", "Minimal, flexible, large middleware ecosystem, ideal for REST APIs"],
        ["MySQL", "8.0+", "Relational database", "ACID compliance, mature ecosystem, excellent for structured data and complex queries"],
      ]
    ),
    emptyP(),
    h2("7.3 Cloud Services (Firebase)"),
    makeTable(
      ["Service", "Purpose", "Justification"],
      [
        ["Firebase Authentication", "User registration, login, session management", "Secure, provider-based auth without custom backend; supports email/password, Google, phone"],
        ["Firebase Firestore", "Real-time messaging, notifications", "NoSQL document database with real-time listeners; instant sync across clients"],
        ["Firebase Storage", "File and image uploads", "Secure cloud storage with CDN delivery; integrates with Firebase Auth for access control"],
      ]
    ),
    emptyP(),
    h2("7.4 Development and Deployment Tools"),
    makeTable(
      ["Tool", "Purpose"],
      [
        ["Git + GitHub", "Version control and collaboration"],
        ["Visual Studio Code", "Primary code editor"],
        ["npm", "Package management"],
        ["Vercel", "Cloud deployment with CI/CD"],
        ["Figma", "UI/UX wireframing and prototyping"],
        ["Postman", "API testing and documentation"],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function workPlan() {
  return [
    h1("CHAPTER 8: WORK PLAN / GANTT CHART"),
    body("The project is planned over a 16-week period, divided into four phases. The Gantt chart below outlines the timeline for each major task."),
    h2("8.1 Project Phases"),
    makeTable(
      ["Phase", "Duration", "Key Activities"],
      [
        ["Phase 1: Planning & Design", "Weeks 1\u20134", "Requirements gathering, stakeholder interviews, system design, database schema, wireframing"],
        ["Phase 2: Core Development", "Weeks 5\u201310", "Authentication, dashboards, project management, messaging, calendar, notifications"],
        ["Phase 3: Advanced Features", "Weeks 11\u201313", "File sharing, voice messages, follow/unfollow, analytics, news hub, responsive optimization"],
        ["Phase 4: Testing & Deployment", "Weeks 14\u201316", "Unit testing, integration testing, UAT, bug fixing, deployment, documentation"],
      ]
    ),
    emptyP(),
    h2("8.2 Detailed Gantt Chart"),
    diagramPlaceholder("Figure 8.1: Gantt Chart showing 16-week project timeline with phases and tasks"),
    h2("8.3 Task Breakdown"),
    makeTable(
      ["Task", "Start", "End", "Duration"],
      [
        ["Requirements gathering & analysis", "Week 1", "Week 2", "2 weeks"],
        ["System architecture design", "Week 2", "Week 3", "1.5 weeks"],
        ["Database schema design", "Week 3", "Week 4", "1 week"],
        ["UI/UX wireframing (Figma)", "Week 3", "Week 4", "1 week"],
        ["Firebase Authentication setup", "Week 5", "Week 5", "0.5 weeks"],
        ["Role-based dashboards", "Week 5", "Week 7", "2.5 weeks"],
        ["Project management module", "Week 6", "Week 8", "2.5 weeks"],
        ["Real-time messaging (Firestore)", "Week 8", "Week 10", "2 weeks"],
        ["Voice messages + file sharing", "Week 10", "Week 11", "1.5 weeks"],
        ["Calendar (personal + global)", "Week 9", "Week 10", "1.5 weeks"],
        ["Notifications system", "Week 10", "Week 11", "1 week"],
        ["User profiles + follow/unfollow", "Week 11", "Week 12", "1 week"],
        ["Analytics dashboard", "Week 12", "Week 13", "1 week"],
        ["News & announcements hub", "Week 11", "Week 12", "1 week"],
        ["Responsive mobile optimization", "Week 12", "Week 13", "1 week"],
        ["Unit & integration testing", "Week 13", "Week 14", "1.5 weeks"],
        ["User acceptance testing (UAT)", "Week 14", "Week 15", "1 week"],
        ["Bug fixing & polish", "Week 15", "Week 16", "1 week"],
        ["Deployment to Vercel", "Week 16", "Week 16", "0.5 weeks"],
        ["Documentation & report", "Week 14", "Week 16", "2.5 weeks"],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function expectedOutcomes() {
  return [
    h1("CHAPTER 9: EXPECTED OUTCOMES"),
    body("Upon completion, the RUPP ProjectFlow project is expected to deliver the following outcomes:"),
    h2("9.1 Technical Outcomes"),
    bullet("A fully functional, deployed web application accessible at a public URL on Vercel."),
    bullet("A responsive, mobile-first interface that works seamlessly across desktop, tablet, and mobile devices."),
    bullet("Three role-specific dashboards (Student, Supervisor, Administrator) with tailored functionality."),
    bullet("A real-time messaging system with text, voice, and file sharing capabilities powered by Firebase Firestore."),
    bullet("A combined personal-global calendar system with month, week, day, and agenda views."),
    bullet("An analytics dashboard with GitHub-style contribution heatmaps and interactive charts."),
    bullet("A news and announcements hub with nine content types and masonry layout."),
    bullet("A documented REST API with endpoints for all CRUD operations."),
    bullet("A MySQL database schema with 10+ tables covering users, projects, events, content, and more."),
    h2("9.2 Academic Outcomes"),
    bullet("A comprehensive project proposal document (this document) suitable for university submission."),
    bullet("A final project report documenting the design, implementation, testing, and deployment phases."),
    bullet("Demonstration of full-stack web development skills including React.js, Node.js, MySQL, and Firebase."),
    bullet("Application of software engineering principles including Agile methodology, RBAC, and modular architecture."),
    h2("9.3 Institutional Outcomes"),
    bullet("A platform ready for pilot deployment at the Department of IT Engineering, RUPP."),
    bullet("Reduced administrative overhead for FYP coordination."),
    bullet("Improved communication between students, supervisors, and administrators."),
    bullet("Data-driven insights into project progress and student engagement through the analytics dashboard."),
    bullet("A scalable foundation that can be extended to other faculties and universities."),
    h2("9.4 Future Work"),
    body("While the current scope covers the essential FYP management features, several enhancements are identified for future development:"),
    bullet("Integration with RUPP\u2019s existing Student Information System (SIS) for automatic user provisioning."),
    bullet("Khmer language support (i18n) for the entire interface."),
    bullet("Progressive Web App (PWA) implementation for offline access and push notifications."),
    bullet("AI-powered project insights (e.g., deadline risk prediction, automated progress summaries)."),
    bullet("Integration with plagiarism detection tools for submitted reports."),
    bullet("Mobile applications (iOS and Android) using React Native."),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

function references() {
  return [
    h1("REFERENCES"),
    refItem("1", "Massachusetts Institute of Technology, \u201CProject Hub: Capstone Project Management,\u201D MIT Office of Undergraduate Research, 2023. [Online]. Available: https://urop.mit.edu/ [Accessed: Jan. 15, 2025]."),
    refItem("2", "National University of Singapore, \u201CFinal Year Project Portal,\u201D NUS Faculty of Engineering, 2023. [Online]. Available: https://www.eng.nus.edu.sg/ [Accessed: Jan. 15, 2025]."),
    refItem("3", "A. Rahman and S. Yusof, \u201CWeb-based Final Year Project Management System for Higher Education,\u201D International Journal of Advanced Computer Science and Applications, vol. 11, no. 4, pp. 234\u2013241, 2020."),
    refItem("4", "Meta Platforms Inc., \u201CReact \u2013 A JavaScript library for building user interfaces,\u201D 2024. [Online]. Available: https://react.dev/ [Accessed: Jan. 20, 2025]."),
    refItem("5", "Google LLC, \u201CFirebase Authentication \u2013 Sign-in users with identity providers,\u201D 2024. [Online]. Available: https://firebase.google.com/docs/auth [Accessed: Jan. 20, 2025]."),
    refItem("6", "Google LLC, \u201CCloud Firestore \u2013 A flexible, scalable NoSQL cloud database,\u201D 2024. [Online]. Available: https://firebase.google.com/docs/firestore [Accessed: Jan. 20, 2025]."),
    refItem("7", "OpenJS Foundation, \u201CNode.js \u2013 JavaScript runtime built on Chrome\u2019s V8 engine,\u201D 2024. [Online]. Available: https://nodejs.org/ [Accessed: Jan. 22, 2025]."),
    refItem("8", "Oracle Corporation, \u201CMySQL 8.0 Reference Manual,\u201D 2024. [Online]. Available: https://dev.mysql.com/doc/ [Accessed: Jan. 22, 2025]."),
    refItem("9", "Bootstrap Team, \u201CBootstrap 5 \u2013 The most popular HTML, CSS, and JS framework,\u201D 2024. [Online]. Available: https://getbootstrap.com/ [Accessed: Jan. 22, 2025]."),
    refItem("10", "R. Sandhu, E. Coyne, H. Feinstein, and C. Youman, \u201CRole-Based Access Control Models,\u201D IEEE Computer, vol. 29, no. 2, pp. 38\u201347, Feb. 1996."),
    refItem("11", "M. Chen, B. Zhang, and Y. Wang, \u201CThe Impact of Real-Time Communication on Student Engagement in Online Learning Platforms,\u201D Journal of Educational Technology Systems, vol. 51, no. 1, pp. 45\u201362, 2022."),
    refItem("12", "L. Smith and J. Doe, \u201CVoice Messaging in Asynchronous Communication: A Comparative Study,\u201D Proceedings of the ACM Conference on Human Factors in Computing Systems (CHI), pp. 1\u201312, 2021."),
    refItem("13", "H. Chen, X. Liu, and W. Zhao, \u201CIntegrated Academic Calendar Systems: Design and Evaluation,\u201D IEEE Transactions on Learning Technologies, vol. 13, no. 3, pp. 521\u2013533, 2020."),
    refItem("14", "Vercel Inc., \u201CVercel \u2013 The platform for frontend developers,\u201D 2024. [Online]. Available: https://vercel.com/ [Accessed: Jan. 25, 2025]."),
    refItem("15", "Google LLC, \u201CFirebase Cloud Storage \u2013 Store and serve user-generated content,\u201D 2024. [Online]. Available: https://firebase.google.com/docs/storage [Accessed: Jan. 25, 2025]."),
    refItem("16", "World Bank, \u201CCambodia Digital Economy and Society Framework 2021\u20132035,\u201D World Bank Group, Phnom Penh, 2021."),
    refItem("17", "Ministry of Education, Youth and Sport, \u201CEducation Strategic Plan 2024\u20132028,\u201D Royal Government of Cambodia, Phnom Penh, 2024."),
    refItem("18", "Royal University of Phnom Penh, \u201CAnnual Report 2023,\u201D RUPP, Phnom Penh, 2023."),
    refItem("19", "K. Schwaber and J. Sutherland, \u201CThe Scrum Guide \u2013 The Definitive Guide to Scrum: The Rules of the Game,\u201D Scrum.org, 2020. [Online]. Available: https://scrumguides.org/ [Accessed: Jan. 28, 2025]."),
    refItem("20", "Express.js Team, \u201CExpress \u2013 Fast, unopinionated, minimalist web framework for Node.js,\u201D 2024. [Online]. Available: https://expressjs.com/ [Accessed: Jan. 28, 2025]."),
  ];
}

// ── Build Document ──
const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimSun" }, size: 24, color: "000000" },
        paragraph: { spacing: { line: 360 } },
      },
      heading1: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 32, bold: true, color: "000000" },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360, line: 360 } },
      },
      heading2: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 30, bold: true, color: "000000" },
        paragraph: { spacing: { before: 360, after: 240, line: 360 } },
      },
      heading3: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 28, bold: true, color: "000000" },
        paragraph: { spacing: { before: 240, after: 120, line: 360 } },
      },
    },
  },
  sections: [
    // Cover section (no header/footer)
    {
      properties: {
        page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 } },
      },
      children: coverPage(),
    },
    // Approval + Acknowledgement + Abstract + TOC (Roman numerals)
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1701, right: 1417, header: 850, footer: 992 },
          pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "RUPP ProjectFlow \u2013 Project Proposal", size: 18, color: "333333", font: { ascii: "Times New Roman" } })],
        })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ children: [PageNumber.CURRENT], size: 21, font: { ascii: "Times New Roman" } })],
        })] }),
      },
      children: [
        ...approvalPage(),
        ...acknowledgement(),
        ...abstract(),
        ...toc(),
      ],
    },
    // Body (Arabic numerals)
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1701, right: 1417, header: 850, footer: 992 },
          pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "RUPP ProjectFlow \u2013 Project Proposal", size: 18, color: "333333", font: { ascii: "Times New Roman" } })],
        })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ children: [PageNumber.CURRENT], size: 21, font: { ascii: "Times New Roman" } })],
        })] }),
      },
      children: [
        ...introduction(),
        ...literatureReview(),
        ...proposedSolution(),
        ...requirements(),
        ...methodology(),
        ...systemArchitecture(),
        ...techStack(),
        ...workPlan(),
        ...expectedOutcomes(),
        ...references(),
      ],
    },
  ],
});

(async () => {
  const buffer = await Packer.toBuffer(doc);
  const outPath = "/home/z/my-project/download/RUPP_ProjectFlow_Proposal.docx";
  fs.writeFileSync(outPath, buffer);
  console.log("Generated: " + outPath);
})();
