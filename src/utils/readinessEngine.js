/**
 * Transparent Career Readiness Engine.
 * Derives every indicator directly from observable CareerOS user state
 * without fabricating scores or inventing activity.
 */
export function computeCareerReadiness({
  profile,
  careerOSState,
  activeCareer,
  roadmapProgress,
  completedSkills = [],
  projectsStats,
  opportunityStats,
  jobStats,
}) {
  if (!profile) {
    return {
      isProfileIncomplete: true,
      statusLabel: 'Profile Not Set Up',
      completedPillars: 0,
      totalPillars: 6,
      missingItems: [
        'Create your student profile (degree, interests, skills, and goals)',
        'Select an active target career in Discover',
        'Generate your learning roadmap and add portfolio projects',
      ],
      pillars: [
        {
          id: 'profile',
          label: 'Profile & Target Career',
          status: 'missing',
          detail: 'No student profile saved yet.',
          to: '/onboarding',
          cta: 'Create Profile',
        },
        {
          id: 'skills',
          label: 'Skills & Gap Analysis',
          status: 'missing',
          detail: 'Add existing skills to compare against target roles.',
          to: '/learn',
          cta: 'Open Learn',
        },
        {
          id: 'roadmap',
          label: 'Learning Roadmap',
          status: 'missing',
          detail: 'Generate milestones tailored to your weekly hours.',
          to: '/roadmap',
          cta: 'Build Roadmap',
        },
        {
          id: 'projects',
          label: 'Portfolio Projects',
          status: 'missing',
          detail: 'Track projects you have built or started.',
          to: '/build',
          cta: 'Add Project',
        },
        {
          id: 'identity',
          label: 'Resume & Achievements',
          status: 'missing',
          detail: 'Draft or audit your resume for ATS readiness.',
          to: '/identity',
          cta: 'Open Identity',
        },
        {
          id: 'pipeline',
          label: 'Opportunities & Applications',
          status: 'missing',
          detail: 'Save real internships, jobs, or student programmes.',
          to: '/jobs',
          cta: 'Explore Jobs',
        },
      ],
      strengths: [],
      skillGaps: [],
      nextSteps: [
        {
          title: 'Set up your student profile',
          description:
            'Add your degree, skills, interests, and career goal so CareerOS can personalise every module.',
          to: '/onboarding',
          cta: 'Set Up Profile',
        },
      ],
      suggestedAction: {
        title: 'Explore live internships & remote roles',
        to: '/jobs',
        cta: 'Explore Opportunities',
      },
    };
  }

  const projects = careerOSState?.build?.projects || [];
  const resumeText = (careerOSState?.identity?.resumeText || '').trim();
  const lastAnalysis = careerOSState?.identity?.lastAnalysis || null;
  const achievements = careerOSState?.identity?.achievements || [];
  const learnGaps = careerOSState?.learn?.skillGaps || [];
  const roleFits = Object.values(careerOSState?.jobs?.roleFitsById || {});

  const hasBasicProfile = Boolean(
    profile.name && profile.degreeBranch && profile.careerGoals
  );
  const hasTargetCareer = Boolean(activeCareer);
  const hasSkills = completedSkills.length >= 3;
  const hasCompletedMilestones = roadmapProgress.completed > 0;
  const hasRoadmap = roadmapProgress.total > 0;
  const hasCompletedProject = projectsStats.completed > 0;
  const hasAnyProject = projectsStats.total > 0;
  const hasResume = resumeText.length >= 40 || Boolean(lastAnalysis);
  const hasPipeline =
    (opportunityStats?.totalTracked || 0) +
      (jobStats?.tracked || 0) +
      (jobStats?.saved || 0) >
    0;

  const pillars = [
    {
      id: 'profile',
      label: 'Profile & Target Career',
      status: hasBasicProfile && hasTargetCareer ? 'ready' : hasBasicProfile ? 'partial' : 'missing',
      detail: hasTargetCareer
        ? `Target role: ${activeCareer}`
        : hasBasicProfile
          ? 'Profile saved; choose a specific target career in Discover.'
          : 'Complete required profile fields.',
      to: '/discover',
      cta: hasTargetCareer ? 'Review Careers' : 'Discover Careers',
    },
    {
      id: 'skills',
      label: 'Skills & Gap Analysis',
      status: hasSkills && learnGaps.length > 0 ? 'ready' : completedSkills.length > 0 ? 'partial' : 'missing',
      detail:
        completedSkills.length > 0
          ? `${completedSkills.length} active skill${completedSkills.length === 1 ? '' : 's'}${
              learnGaps.length > 0 ? ` • ${learnGaps.length} identified gap${learnGaps.length === 1 ? '' : 's'}` : ''
            }`
          : 'No skills listed yet in profile or learning tracker.',
      to: '/learn',
      cta: 'Analyze Skill Gaps',
    },
    {
      id: 'roadmap',
      label: 'Roadmap Execution',
      status:
        hasRoadmap && roadmapProgress.percent >= 50
          ? 'ready'
          : hasRoadmap && hasCompletedMilestones
            ? 'partial'
            : hasRoadmap
              ? 'partial'
              : 'missing',
      detail: hasRoadmap
        ? `${roadmapProgress.completed}/${roadmapProgress.total} milestones (${roadmapProgress.percent}%)`
        : 'No personalised roadmap generated yet.',
      to: '/roadmap',
      cta: hasRoadmap ? 'Continue Roadmap' : 'Generate Roadmap',
    },
    {
      id: 'projects',
      label: 'Portfolio Proof',
      status: hasCompletedProject ? 'ready' : hasAnyProject ? 'partial' : 'missing',
      detail: hasAnyProject
        ? `${projectsStats.completed} completed • ${projectsStats.inProgress} in progress`
        : 'No portfolio projects added yet.',
      to: '/build',
      cta: hasAnyProject ? 'View Portfolio' : 'Build a Project',
    },
    {
      id: 'identity',
      label: 'Resume & Achievements',
      status: lastAnalysis && achievements.length > 0 ? 'ready' : hasResume ? 'partial' : 'missing',
      detail: lastAnalysis
        ? `ATS audit score: ${lastAnalysis.overallScore}/100 • ${achievements.length} achievement${achievements.length === 1 ? '' : 's'}`
        : hasResume
          ? `Resume drafted (${resumeText.length} chars); run AI analyzer for feedback.`
          : 'No resume text or audit saved yet.',
      to: '/identity',
      cta: lastAnalysis ? 'Review Identity' : 'Audit Resume',
    },
    {
      id: 'pipeline',
      label: 'Real Opportunities Pipeline',
      status: (jobStats?.tracked || 0) > 0 ? 'ready' : hasPipeline ? 'partial' : 'missing',
      detail: hasPipeline
        ? `${jobStats?.tracked || 0} active application${jobStats?.tracked === 1 ? '' : 's'} • ${jobStats?.saved || 0} saved role${jobStats?.saved === 1 ? '' : 's'} • ${opportunityStats?.totalTracked || 0} opportunit${opportunityStats?.totalTracked === 1 ? 'y' : 'ies'}`
        : 'Save real jobs or student programmes to track applications.',
      to: '/jobs',
      cta: 'Explore Live Roles',
    },
  ];

  const readyCount = pillars.filter((p) => p.status === 'ready').length;
  const activeCount = pillars.filter((p) => p.status !== 'missing').length;

  const missingItems = [];
  if (!hasTargetCareer) missingItems.push('Select an active target career in Discover');
  if (completedSkills.length === 0) missingItems.push('Add your current skills to your profile');
  if (!hasRoadmap) missingItems.push('Generate a learning roadmap');
  if (!hasAnyProject) missingItems.push('Add or build at least one portfolio project');
  if (!hasResume) missingItems.push('Draft or analyze your resume in Professional Identity');

  let statusLabel = 'Getting Started';
  if (missingItems.length >= 3) {
    statusLabel = 'Assessment Incomplete';
  } else if (readyCount >= 5) {
    statusLabel = 'Application Ready';
  } else if (readyCount >= 3 || activeCount >= 4) {
    statusLabel = 'Building Momentum';
  }

  // Merge skill gaps from Learn + Role Fit Analyzer + Resume gaps
  const roleFitGaps = roleFits.flatMap((entry) => entry?.data?.missingGaps || []);
  const seenGap = new Set();
  const combinedSkillGaps = [];

  learnGaps.forEach((g) => {
    const key = String(g.skill || '').toLowerCase();
    if (key && !seenGap.has(key)) {
      seenGap.add(key);
      combinedSkillGaps.push({
        skill: g.skill,
        priority: g.priority || 'Medium',
        source: 'Learn & Upskill',
      });
    }
  });

  roleFitGaps.forEach((gapText) => {
    const key = String(gapText || '').toLowerCase();
    if (key && !seenGap.has(key)) {
      seenGap.add(key);
      combinedSkillGaps.push({
        skill: gapText,
        priority: 'Role Fit',
        source: 'Job Fit Analyzer',
      });
    }
  });

  const strengths = [];
  if (completedSkills.length > 0) {
    strengths.push(`Skills: ${completedSkills.slice(0, 6).join(', ')}`);
  }
  projects
    .filter((p) => p.status === 'Completed')
    .slice(0, 2)
    .forEach((p) => {
      strengths.push(`Built project: ${p.title}`);
    });
  achievements.slice(0, 2).forEach((a) => {
    strengths.push(`Achievement: ${a}`);
  });

  const nextSteps = [];
  if (!hasTargetCareer) {
    nextSteps.push({
      title: 'Choose your target career path',
      description: 'Run Discover to compare best-fit paths and lock in a target career.',
      to: '/discover',
      cta: 'Open Discover',
    });
  } else if (!hasRoadmap) {
    nextSteps.push({
      title: `Build a roadmap for ${activeCareer}`,
      description: `Turn your ${profile.weeklyHours} hrs/week into structured milestones.`,
      to: '/roadmap',
      cta: 'Create Roadmap',
    });
  } else if (roadmapProgress.nextTask) {
    nextSteps.push({
      title: `Next milestone: ${roadmapProgress.nextTask}`,
      description: 'Complete your next roadmap task to add verified skills.',
      to: '/roadmap',
      cta: 'Open Roadmap',
    });
  }

  if (learnGaps.length === 0) {
    nextSteps.push({
      title: 'Identify prioritised skill gaps',
      description: 'Compare your current skills against your target role requirements.',
      to: '/learn',
      cta: 'Analyze Skill Gaps',
    });
  }

  if (!hasAnyProject) {
    nextSteps.push({
      title: 'Start your first portfolio project',
      description: 'Generate tailored project ideas or log an existing build.',
      to: '/build',
      cta: 'Open Build & Showcase',
    });
  }

  if (!lastAnalysis) {
    nextSteps.push({
      title: 'Audit your resume for ATS readiness',
      description: 'Transfer your Resume Builder draft or paste resume text for bullet rewrites.',
      to: '/identity',
      cta: 'Analyze Resume',
    });
  }

  if (!hasPipeline) {
    nextSteps.push({
      title: 'Explore real internships & remote roles',
      description: 'Browse live postings and run Role Fit checks against real job descriptions.',
      to: '/jobs',
      cta: 'Browse Live Jobs',
    });
  }

  return {
    isProfileIncomplete: missingItems.length >= 3,
    statusLabel,
    completedPillars: readyCount,
    activePillars: activeCount,
    totalPillars: pillars.length,
    missingItems,
    pillars,
    strengths,
    skillGaps: combinedSkillGaps.slice(0, 6),
    nextSteps: nextSteps.slice(0, 3),
    suggestedAction: nextSteps[0] || {
      title: 'Browse live opportunities matched to your skills',
      to: '/jobs',
      cta: 'Explore Opportunities',
    },
  };
}
