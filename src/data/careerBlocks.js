export const SIDEBAR_GROUPS = [
  { id: 'explore', label: 'Explore & Learn' },
  { id: 'build', label: 'Build & Apply' },
  { id: 'assistant', label: 'Assistant' },
];

export const CAREER_BLOCKS = [
  {
    id: 'discover',
    group: 'explore',
    number: 1,
    title: 'Discover',
    shortTitle: 'Discover',
    path: '/discover',
    shortSubtitle: 'Find best-fit careers for your profile',
    description:
      'AI-powered career recommendations tailored to your interests, skills, and goals.',
  },
  {
    id: 'roadmap',
    group: 'explore',
    number: 2,
    title: 'Roadmap',
    shortTitle: 'Roadmap',
    path: '/roadmap',
    shortSubtitle: 'Step-by-step milestones toward your goal',
    description:
      'Beginner-to-advanced learning milestones tied to your target career and weekly pace.',
  },
  {
    id: 'learn',
    group: 'explore',
    number: 3,
    title: 'Learn & Upskill',
    shortTitle: 'Learn & Upskill',
    path: '/learn',
    shortSubtitle: 'Close skill gaps with focused resources',
    description:
      'Prioritised skill gaps, beginner-to-advanced resources, and study progress tracking.',
  },
  {
    id: 'build',
    group: 'build',
    number: 4,
    title: 'Build & Showcase',
    shortTitle: 'Build & Showcase',
    path: '/build',
    shortSubtitle: 'Build portfolio projects and showcase work',
    description:
      'AI project ideas, build status tracking, and a printable portfolio showcase.',
  },
  {
    id: 'opportunities',
    group: 'build',
    number: 5,
    title: 'Opportunities',
    shortTitle: 'Opportunities',
    path: '/opportunities',
    shortSubtitle: 'Hackathons, scholarships, and student programs',
    description:
      'Official hackathon, scholarship, competition, and workshop directories plus custom event tracking and AI pitch prep.',
  },
  {
    id: 'identity',
    group: 'build',
    number: 6,
    title: 'Professional Identity',
    shortTitle: 'Professional Identity',
    path: '/identity',
    shortSubtitle: 'Build resumes, analyse text, polish LinkedIn',
    description:
      'Auto-populated resume builder, AI resume analyzer, and LinkedIn profile guidance.',
  },
  {
    id: 'jobs',
    group: 'build',
    number: 7,
    title: 'Internships & Jobs',
    shortTitle: 'Internships & Jobs',
    path: '/jobs',
    shortSubtitle: 'Explore live roles, track apps, and prep interviews',
    description:
      'Live internships and remote roles from public feeds, personal application tracker, AI role fit, and interview prep.',
  },
  {
    id: 'agent',
    group: 'assistant',
    number: 8,
    title: 'Your AI Career Agent',
    shortTitle: 'AI Career Agent',
    path: '/agent',
    shortSubtitle: 'Personalised guidance grounded in your progress',
    description:
      'Context-aware career companion connected to your entire CareerOS state.',
  },
];
