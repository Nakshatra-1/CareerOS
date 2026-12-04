export const DEMO_PROFILE = {
  name: 'Aarav Sharma',
  college: 'National Institute of Technology',
  degreeBranch: 'BTech CSE',
  academicYear: 'Year 3',
  graduationYear: '2027',
  interests: ['Full-Stack Web Apps', 'Applied AI', 'Developer Tools', 'Product Design'],
  skills: ['JavaScript', 'React', 'Python', 'HTML/CSS', 'Git', 'SQL'],
  careerGoals:
    'Land a Summer 2026 Software Engineering internship and build strong full-stack AI projects for my portfolio.',
  weeklyHours: 10,
  targetRole: 'Full-Stack AI Engineer',
};

export const EMPTY_PROFILE = {
  name: '',
  college: '',
  degreeBranch: '',
  academicYear: 'Year 2',
  graduationYear: '2028',
  interests: [],
  skills: [],
  careerGoals: '',
  weeklyHours: 8,
  targetRole: '',
};

export const DEMO_RESUME_TEXT = `Aarav Sharma
BTech Computer Science & Engineering (Year 3, Class of 2027) — National Institute of Technology
Skills: JavaScript, React, Python, HTML/CSS, Git, SQL, Node.js

Projects:
- AI Study Note Summarizer: Built a React + Node.js web app that converts lecture notes into study flashcards and quizzes.
- Campus Club Portal: Created responsive event pages in HTML/CSS and JavaScript for 400+ students.

Experience:
- Technical Coordinator, Campus Coding Club (2025 - Present): Organized weekly beginner web workshops and mentored 25 first-year students.`;

export const DEMO_DISCOVER_STARTER = [
  {
    id: 'demo-career-1',
    title: 'Full-Stack AI Engineer',
    matchScore: 92,
    summary:
      'Combines modern web engineering (React, Node.js) with practical LLM/AI integrations for user-facing products.',
    whyItFits:
      'Matches your React, JavaScript, and Python foundation alongside your interest in Applied AI and Full-Stack Web Apps.',
    requiredSkills: ['React', 'Node.js', 'REST APIs', 'Prompt Engineering', 'PostgreSQL'],
    nextSteps: [
      'Complete backend API authentication & database modeling',
      'Ship 1 end-to-end AI project with clean error handling',
      'Apply to full-stack & AI product internships',
    ],
  },
  {
    id: 'demo-career-2',
    title: 'Software Development Engineer (Full-Stack)',
    matchScore: 88,
    summary:
      'Designs, builds, and maintains scalable web applications across frontend interfaces and backend APIs.',
    whyItFits:
      'Directly aligns with your CS coursework, Git workflow, SQL, and React experience.',
    requiredSkills: ['TypeScript', 'Node.js', 'System Design Basics', 'Testing', 'SQL'],
    nextSteps: [
      'Build one full-stack CRUD app with automated tests',
      'Practice core data structures & algorithms weekly',
    ],
  },
  {
    id: 'demo-career-3',
    title: 'Developer Tools & Product Engineer',
    matchScore: 81,
    summary:
      'Focuses on intuitive interfaces, CLI/SDK workflows, and productivity tools for software builders.',
    whyItFits:
      'Connects your Product Design curiosity with Developer Tools and frontend craftsmanship.',
    requiredSkills: ['JavaScript', 'UI Architecture', 'APIs', 'Documentation', 'Accessibility'],
    nextSteps: [
      'Contribute to an open-source developer utility',
      'Document architecture decisions in project READMEs',
    ],
  },
];

export const DEMO_ROADMAP_STARTER = {
  targetRole: 'Full-Stack AI Engineer',
  totalDuration: '12 Weeks (Sample Demo Plan)',
  weeklyCommitment: '10 hrs/week',
  phases: [
    {
      id: 'demo-phase-1',
      title: 'Phase 1: Core Full-Stack Foundations',
      timeline: 'Weeks 1–4',
      learningGoal: 'Solidify frontend state patterns and build clean REST APIs.',
      milestones: [
        {
          id: 'demo-m-1',
          title: 'Modern React & Component Architecture',
          description: 'Master hooks, shared context state, and accessible form patterns.',
          skills: ['React', 'Accessibility'],
          tasks: [
            'Refactor state into clean Context providers',
            'Practice responsive Tailwind layouts',
          ],
        },
        {
          id: 'demo-m-2',
          title: 'Node.js, Express & REST API Design',
          description: 'Build validated backend routes with safe error handling.',
          skills: ['Node.js', 'REST APIs'],
          tasks: [
            'Implement request validation and HTTP status codes',
            'Keep API keys strictly on the backend',
          ],
        },
      ],
    },
    {
      id: 'demo-phase-2',
      title: 'Phase 2: Applied AI & Portfolio Build',
      timeline: 'Weeks 5–8',
      learningGoal: 'Ship an AI-powered full-stack project with structured outputs.',
      milestones: [
        {
          id: 'demo-m-3',
          title: 'Structured AI Outputs & Caching',
          description: 'Design strict JSON schemas and response caching for fast UX.',
          skills: ['Applied AI', 'Structured Outputs'],
          tasks: [
            'Build a backend AI proxy endpoint',
            'Add loading, empty, and retry states',
          ],
        },
        {
          id: 'demo-m-4',
          title: 'Deploy End-to-End Capstone Project',
          description: 'Ship a documented project with clear README and live walkthrough.',
          skills: ['Docker', 'Deployment'],
          tasks: [
            'Write architecture summary and setup steps',
            'Add project to CareerOS Portfolio Showcase',
          ],
        },
      ],
    },
    {
      id: 'demo-phase-3',
      title: 'Phase 3: Interview & Internship Launch',
      timeline: 'Weeks 9–12',
      learningGoal: 'Polish resume, prepare interviews, and apply consistently.',
      milestones: [
        {
          id: 'demo-m-5',
          title: 'Resume & LinkedIn Impact Audit',
          description: 'Quantify project outcomes and align keywords with target roles.',
          skills: ['Technical Communication'],
          tasks: [
            'Run Resume Analyzer on latest draft',
            'Update LinkedIn headline and About summary',
          ],
        },
        {
          id: 'demo-m-6',
          title: 'Mock Technical & Project Interviews',
          description: 'Practice explaining architecture trade-offs and core CS fundamentals.',
          skills: ['Interview Prep'],
          tasks: [
            'Prepare 3 STAR stories from projects',
            'Practice role-specific technical questions',
          ],
        },
      ],
    },
  ],
};

export const OFFICIAL_OPPORTUNITY_PLATFORMS = [
  {
    id: 'opp-mlh',
    title: 'Major League Hacking (MLH) Seasons',
    organization: 'Major League Hacking',
    category: 'Hackathon',
    deadline: 'Check official schedule',
    eligibility: 'College & university students worldwide',
    mode: 'Online / In-Person',
    url: 'https://mlh.io/seasons/2026/events',
    summary:
      'Official student hackathon league listing verified weekend hackathons, workshops, and hardware/AI tracks.',
    tags: ['Hackathon', 'Teamwork', 'Official Directory'],
    isDirectoryPlatform: true,
  },
  {
    id: 'opp-gsoc',
    title: 'Google Summer of Code (GSoC)',
    organization: 'Google Open Source',
    category: 'Student Programme',
    deadline: 'Check official timeline',
    eligibility: 'University students & open-source contributors (18+)',
    mode: 'Remote',
    url: 'https://summerofcode.withgoogle.com/',
    summary:
      'Official annual global open-source mentoring programme pairing students with established open-source organisations.',
    tags: ['Open Source', 'Mentorship', 'Official Programme'],
    isDirectoryPlatform: true,
  },
  {
    id: 'opp-devpost',
    title: 'Devpost Hackathons & Challenges',
    organization: 'Devpost',
    category: 'Competition',
    deadline: 'Check official listings',
    eligibility: 'Students & independent builders (varies by challenge)',
    mode: 'Online / Hybrid',
    url: 'https://devpost.com/hackathons',
    summary:
      'Official public directory of active software, AI, and cloud hackathons with rules and submission deadlines.',
    tags: ['AI', 'Web', 'Official Directory'],
    isDirectoryPlatform: true,
  },
  {
    id: 'opp-github-pack',
    title: 'GitHub Student Developer Pack',
    organization: 'GitHub Education',
    category: 'Scholarship',
    deadline: 'Rolling student verification',
    eligibility: 'Enrolled students with verified academic email or student ID',
    mode: 'Global / Online',
    url: 'https://education.github.com/pack',
    summary:
      'Verified developer tools, cloud credits, domains, and learning benefits provided directly by GitHub Education.',
    tags: ['Student Perks', 'Cloud', 'Official Programme'],
    isDirectoryPlatform: true,
  },
  {
    id: 'opp-kaggle',
    title: 'Kaggle Competitions & Datasets',
    organization: 'Kaggle',
    category: 'Competition',
    deadline: 'Check active competitions',
    eligibility: 'Open to students, researchers, and ML practitioners',
    mode: 'Online',
    url: 'https://www.kaggle.com/competitions',
    summary:
      'Official machine learning and data science competitions hosted by research groups and industry teams.',
    tags: ['Data Science', 'ML', 'Official Directory'],
    isDirectoryPlatform: true,
  },
  {
    id: 'opp-unstop',
    title: 'Unstop Student Hackathons & Scholarships',
    organization: 'Unstop',
    category: 'Hackathon',
    deadline: 'Check live student challenges',
    eligibility: 'College students across India & global campuses',
    mode: 'Online / Campus',
    url: 'https://unstop.com/hackathons',
    summary:
      'Official student platform hosting campus competitions, corporate coding challenges, and scholarship programmes.',
    tags: ['India Campuses', 'Competitions', 'Official Directory'],
    isDirectoryPlatform: true,
  },
  {
    id: 'opp-cloud-skills',
    title: 'Google Cloud Skills Boost & Learning Paths',
    organization: 'Google Cloud',
    category: 'Workshop',
    deadline: 'Self-paced / Live labs',
    eligibility: 'Open to students & cloud learners',
    mode: 'Online',
    url: 'https://www.cloudskillsboost.google/',
    summary:
      'Official hands-on cloud labs, role-based learning paths, and skill badges from Google Cloud.',
    tags: ['Cloud', 'Hands-on Labs', 'Official Platform'],
    isDirectoryPlatform: true,
  },
];

export const SAMPLE_CURATED_OPPORTUNITIES = OFFICIAL_OPPORTUNITY_PLATFORMS;

export const SAMPLE_CURATED_JOBS = [];

export const SAMPLE_LEARNING_RESOURCES = [
  {
    id: 'res-1',
    title: 'Modern React & State Management Patterns',
    provider: 'React Docs (Curated)',
    skill: 'React',
    duration: '4 hrs',
    level: 'Intermediate',
    description: 'Understand hooks, shared context, and clean component composition.',
  },
  {
    id: 'res-2',
    title: 'Node.js & REST API Design for Student Projects',
    provider: 'MDN & Express Guide (Curated)',
    skill: 'Backend APIs',
    duration: '5 hrs',
    level: 'Beginner',
    description: 'Learn Express routing, input validation, and safe error handling.',
  },
  {
    id: 'res-3',
    title: 'Structured JSON Outputs & Prompt Engineering',
    provider: 'Groq Docs (Curated)',
    skill: 'Applied AI',
    duration: '3 hrs',
    level: 'Beginner',
    description: 'Use strict JSON schemas on your backend to build reliable AI UIs.',
  },
];

export const SAMPLE_PROJECTS = [
  {
    id: 'proj-1',
    title: 'AI Study Note Summarizer',
    description:
      'Web app that turns lecture notes into structured study flashcards and quick practice quizzes.',
    techStack: ['React', 'Node.js', 'Groq API'],
    status: 'Completed',
    highlight: 'Reduced exam revision prep time with structured quiz generation.',
  },
  {
    id: 'proj-2',
    title: 'Campus Placement Readiness Tracker',
    description:
      'Organise weekly coding practice, mock interviews, and internship deadlines in one workspace.',
    techStack: ['React', 'Tailwind CSS', 'localStorage'],
    status: 'In Progress',
    highlight: 'Built responsive checklist UI with persistent browser storage.',
  },
];

export function createDemoState() {
  return {
    version: 2,
    hasOnboarded: true,
    mode: 'demo',
    profile: { ...DEMO_PROFILE },
    discover: {
      recommendations: DEMO_DISCOVER_STARTER,
      isDemoStarter: true,
      cacheKey: '',
      lastUpdated: new Date().toISOString(),
    },
    roadmap: {
      ...DEMO_ROADMAP_STARTER,
      completedMilestoneIds: ['demo-m-1', 'demo-m-2'],
      isDemoStarter: true,
      cacheKey: '',
      lastUpdated: new Date().toISOString(),
    },
    learn: {
      targetRole: DEMO_PROFILE.targetRole,
      nextRecommendedTopic: 'Structured AI Outputs & Backend Validation',
      currentStrengths: ['JavaScript', 'React', 'Python', 'Git'],
      skillGaps: [
        {
          skill: 'TypeScript & Schema Validation',
          priority: 'High',
          reason: 'Helps prevent runtime bugs in full-stack student and internship codebases.',
        },
        {
          skill: 'Docker & Cloud Deployment',
          priority: 'Medium',
          reason: 'Essential for shipping projects beyond localhost in hackathons and interviews.',
        },
      ],
      aiResources: [],
      resources: SAMPLE_LEARNING_RESOURCES,
      completedIds: ['res-1'],
      cacheKey: '',
      lastUpdated: null,
    },
    build: {
      targetRole: DEMO_PROFILE.targetRole,
      projects: SAMPLE_PROJECTS,
      aiIdeas: [],
      cacheKey: '',
      lastUpdated: null,
    },
    opportunities: {
      items: SAMPLE_CURATED_OPPORTUNITIES,
      customItems: [],
      statusById: {
        'opp-1': 'Saved',
        'opp-2': 'Applied',
      },
      pitchesById: {},
    },
    identity: {
      resumeText: DEMO_RESUME_TEXT,
      achievements: [
        'Mentored 25 first-year students in Campus Coding Club web workshops',
        'Top-10 finalist at Intra-College Hackathon 2025',
      ],
      summaryData: null,
      summaryCacheKey: '',
      lastAnalysis: null,
      cacheKey: '',
      lastUpdated: null,
    },
    jobs: {
      listings: SAMPLE_CURATED_JOBS,
      interviewPrep: null,
      roleFitsById: {},
      cacheKey: '',
    },
    agent: {
      messages: [],
    },
    updatedAt: new Date().toISOString(),
  };
}

export function createPersonalState(profile) {
  return {
    version: 2,
    hasOnboarded: true,
    mode: 'personal',
    profile: { ...EMPTY_PROFILE, ...profile },
    discover: {
      recommendations: [],
      isDemoStarter: false,
      cacheKey: '',
      lastUpdated: null,
    },
    roadmap: {
      targetRole: profile?.targetRole || '',
      totalDuration: '',
      weeklyCommitment: '',
      phases: [],
      completedMilestoneIds: [],
      isDemoStarter: false,
      cacheKey: '',
      lastUpdated: null,
    },
    learn: {
      targetRole: profile?.targetRole || '',
      nextRecommendedTopic: '',
      currentStrengths: [],
      skillGaps: [],
      aiResources: [],
      resources: SAMPLE_LEARNING_RESOURCES,
      completedIds: [],
      cacheKey: '',
      lastUpdated: null,
    },
    build: {
      targetRole: profile?.targetRole || '',
      projects: [],
      aiIdeas: [],
      cacheKey: '',
      lastUpdated: null,
    },
    opportunities: {
      items: SAMPLE_CURATED_OPPORTUNITIES,
      customItems: [],
      statusById: {},
      pitchesById: {},
    },
    identity: {
      resumeText: '',
      achievements: [],
      summaryData: null,
      summaryCacheKey: '',
      lastAnalysis: null,
      cacheKey: '',
      lastUpdated: null,
    },
    jobs: {
      listings: SAMPLE_CURATED_JOBS.map((job) => ({ ...job, status: 'Saved' })),
      interviewPrep: null,
      roleFitsById: {},
      cacheKey: '',
    },
    agent: {
      messages: [],
    },
    updatedAt: new Date().toISOString(),
  };
}
