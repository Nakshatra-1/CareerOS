const VALID_OPP_STATUSES = new Set(['Saved', 'Applied', 'Completed']);
const VALID_JOB_STATUSES = new Set([
  'Saved',
  'Applied',
  'Interviewing',
  'Offer',
  'Rejected',
]);
const VALID_PROJECT_STATUSES = new Set(['Idea', 'In Progress', 'Completed']);

export function validateHttpUrl(rawUrl, { required = false } = {}) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) {
    return required
      ? { valid: false, value: '', error: 'Please enter an application URL.' }
      : { valid: true, value: '', error: '' };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        value: '',
        error: 'URL must start with https:// or http://.',
      };
    }
    return { valid: true, value: parsed.href, error: '' };
  } catch {
    return {
      valid: false,
      value: '',
      error: 'Please enter a valid URL (e.g., https://example.com).',
    };
  }
}

export function validateDateInput(rawDate, { required = false } = {}) {
  const trimmed = typeof rawDate === 'string' ? rawDate.trim() : '';
  if (!trimmed) {
    return required
      ? { valid: false, value: '', error: 'Please enter a deadline date.' }
      : { valid: true, value: '', error: '' };
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return {
      valid: false,
      value: '',
      error: 'Please select a valid date (YYYY-MM-DD).',
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const isValidCalendarDate =
    dateObj.getUTCFullYear() === year &&
    dateObj.getUTCMonth() === month - 1 &&
    dateObj.getUTCDate() === day;

  if (!isValidCalendarDate || year < 2000 || year > 2100) {
    return {
      valid: false,
      value: '',
      error: 'Please enter a valid calendar date.',
    };
  }

  return { valid: true, value: trimmed, error: '' };
}

export function formatPostedDate(isoDate) {
  if (!isoDate) return 'Not specified';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'Not specified';
  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function formatResumeBuilderText({
  profile,
  targetRole,
  summaryData,
  completedSkills,
  projects,
  achievements,
}) {
  if (!profile) return '';
  const lines = [
    profile.name || '',
    `${profile.degreeBranch || ''} (${profile.academicYear || ''}, Class of ${
      profile.graduationYear || ''
    }) — ${profile.college || ''}`.trim(),
  ];

  if (targetRole) {
    lines.push(`Target Role: ${targetRole}`);
  }

  if (summaryData?.resumeSummary) {
    lines.push('', 'Professional Summary:', summaryData.resumeSummary);
  }

  if (completedSkills?.length) {
    lines.push('', `Skills: ${completedSkills.join(', ')}`);
  }

  if (projects?.length) {
    lines.push('', 'Projects:');
    projects.forEach((p) => {
      const stack = p.techStack?.length ? ` [${p.techStack.join(', ')}]` : '';
      lines.push(`- ${p.title}${stack}: ${p.description}`);
      if (p.highlight) {
        lines.push(`  Impact: ${p.highlight}`);
      }
    });
  }

  if (achievements?.length) {
    lines.push('', 'Achievements & Leadership:');
    achievements.forEach((item) => {
      lines.push(`- ${item}`);
    });
  }

  return lines.filter((line) => line !== undefined).join('\n').trim();
}

function cleanStr(val, max = 500) {
  return typeof val === 'string' ? val.trim().slice(0, max) : '';
}

function cleanStrArray(arr, maxItems = 40, maxLen = 100) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => cleanStr(typeof item === 'string' ? item : String(item ?? ''), maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function validateImportedCareerState(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      error: 'The selected file does not contain valid JSON.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      error: 'Imported JSON must be a CareerOS backup object.',
    };
  }

  // Support either direct state object or wrapped { app: 'CareerOS', state: {...} }
  const candidate =
    parsed.state && typeof parsed.state === 'object' && parsed.state.profile
      ? parsed.state
      : parsed;

  const rawProfile = candidate.profile;
  if (!rawProfile || typeof rawProfile !== 'object') {
    return {
      valid: false,
      error: 'Backup is missing a valid student profile.',
    };
  }

  const profile = {
    name: cleanStr(rawProfile.name, 100),
    college: cleanStr(rawProfile.college, 150),
    degreeBranch: cleanStr(rawProfile.degreeBranch, 150),
    academicYear: cleanStr(rawProfile.academicYear, 60) || 'Year 2',
    graduationYear: cleanStr(rawProfile.graduationYear, 20) || '2028',
    interests: cleanStrArray(rawProfile.interests, 25, 60),
    skills: cleanStrArray(rawProfile.skills, 40, 60),
    careerGoals: cleanStr(rawProfile.careerGoals, 1000),
    weeklyHours: Math.min(60, Math.max(1, Number(rawProfile.weeklyHours) || 8)),
    targetRole: cleanStr(rawProfile.targetRole, 120),
  };

  if (!profile.name || !profile.degreeBranch || !profile.careerGoals) {
    return {
      valid: false,
      error: 'Imported profile must include name, degree/branch, and career goals.',
    };
  }

  const sanitizeCustomOpportunities = (arr) =>
    Array.isArray(arr)
      ? arr
          .filter((item) => item && typeof item === 'object' && cleanStr(item.title, 160))
          .slice(0, 100)
          .map((item, idx) => {
            const urlCheck = validateHttpUrl(item.url || '');
            const dateCheck = validateDateInput(item.deadline || '');
            return {
              id: cleanStr(item.id, 80) || `custom-opp-${Date.now()}-${idx}`,
              title: cleanStr(item.title, 160),
              organization: cleanStr(item.organization, 140),
              category: cleanStr(item.category, 60) || 'Hackathon',
              deadline: dateCheck.valid ? dateCheck.value : cleanStr(item.deadline, 60),
              description: cleanStr(item.description || item.summary, 1200),
              summary: cleanStr(item.summary || item.description, 1200),
              url: urlCheck.valid ? urlCheck.value : '',
              isSample: false,
            };
          })
      : [];

  const rawStatusById = candidate.opportunities?.statusById || {};
  const statusById = {};
  if (rawStatusById && typeof rawStatusById === 'object') {
    Object.entries(rawStatusById).forEach(([id, status]) => {
      if (VALID_OPP_STATUSES.has(status)) {
        statusById[cleanStr(id, 80)] = status;
      }
    });
  }

  const sanitizeProjects = (arr) =>
    Array.isArray(arr)
      ? arr
          .filter((p) => p && typeof p === 'object' && cleanStr(p.title, 160))
          .slice(0, 60)
          .map((p, idx) => ({
            id: cleanStr(p.id, 80) || `proj-${Date.now()}-${idx}`,
            title: cleanStr(p.title, 160),
            description: cleanStr(p.description, 1000),
            techStack: cleanStrArray(p.techStack, 20, 40),
            status: VALID_PROJECT_STATUSES.has(p.status) ? p.status : 'Idea',
            highlight: cleanStr(p.highlight, 300),
          }))
      : [];

  const sanitizeJobListings = (arr) =>
    Array.isArray(arr)
      ? arr
          .filter(
            (j) =>
              j &&
              typeof j === 'object' &&
              cleanStr(j.role, 160) &&
              !j.isSample &&
              !String(j.company || '').includes('(Sample)')
          )
          .slice(0, 100)
          .map((j, idx) => {
            const urlCheck = validateHttpUrl(j.url || '');
            const dateCheck = validateDateInput(j.deadline || '');
            return {
              id: cleanStr(j.id, 80) || `job-${Date.now()}-${idx}`,
              externalId: cleanStr(j.externalId, 100),
              company: cleanStr(j.company, 140),
              role: cleanStr(j.role, 160),
              location: cleanStr(j.location, 100),
              workMode: cleanStr(j.workMode, 30),
              type: cleanStr(j.type, 40) || 'Internship',
              url: urlCheck.valid ? urlCheck.value : '',
              deadline: dateCheck.valid ? dateCheck.value : cleanStr(j.deadline, 60),
              notes: cleanStr(j.notes, 1000),
              sourceName: cleanStr(j.sourceName, 80),
              status: VALID_JOB_STATUSES.has(j.status) ? j.status : 'Saved',
              isSample: false,
              isExternal: Boolean(j.isExternal),
            };
          })
      : [];

  const importedCustomOpps = sanitizeCustomOpportunities(
    candidate.opportunities?.customItems || []
  );
  const importedProjects = sanitizeProjects(candidate.build?.projects || []);
  const importedJobs = sanitizeJobListings(candidate.jobs?.listings);

  const sanitizedState = {
    version: 2,
    hasOnboarded: true,
    mode: 'personal',
    profile,
    discover: {
      recommendations: Array.isArray(candidate.discover?.recommendations)
        ? candidate.discover.recommendations.slice(0, 10)
        : [],
      isDemoStarter: false,
      cacheKey: cleanStr(candidate.discover?.cacheKey, 2000),
      lastUpdated: cleanStr(candidate.discover?.lastUpdated, 60) || null,
    },
    roadmap: {
      targetRole: cleanStr(candidate.roadmap?.targetRole, 120),
      totalDuration: cleanStr(candidate.roadmap?.totalDuration, 80),
      weeklyCommitment: cleanStr(candidate.roadmap?.weeklyCommitment, 60),
      phases: Array.isArray(candidate.roadmap?.phases)
        ? candidate.roadmap.phases.slice(0, 6)
        : [],
      completedMilestoneIds: cleanStrArray(
        candidate.roadmap?.completedMilestoneIds,
        60,
        80
      ),
      isDemoStarter: false,
      cacheKey: cleanStr(candidate.roadmap?.cacheKey, 2000),
      lastUpdated: cleanStr(candidate.roadmap?.lastUpdated, 60) || null,
    },
    learn: {
      targetRole: cleanStr(candidate.learn?.targetRole, 120),
      nextRecommendedTopic: cleanStr(candidate.learn?.nextRecommendedTopic, 200),
      currentStrengths: cleanStrArray(candidate.learn?.currentStrengths, 30, 60),
      skillGaps: Array.isArray(candidate.learn?.skillGaps)
        ? candidate.learn.skillGaps.slice(0, 15)
        : [],
      aiResources: Array.isArray(candidate.learn?.aiResources)
        ? candidate.learn.aiResources.slice(0, 20)
        : [],
      completedIds: cleanStrArray(candidate.learn?.completedIds, 50, 80),
      cacheKey: cleanStr(candidate.learn?.cacheKey, 2000),
      lastUpdated: cleanStr(candidate.learn?.lastUpdated, 60) || null,
    },
    build: {
      targetRole: cleanStr(candidate.build?.targetRole, 120),
      projects: importedProjects,
      aiIdeas: Array.isArray(candidate.build?.aiIdeas)
        ? candidate.build.aiIdeas.slice(0, 10)
        : [],
      cacheKey: cleanStr(candidate.build?.cacheKey, 2000),
      lastUpdated: cleanStr(candidate.build?.lastUpdated, 60) || null,
    },
    opportunities: {
      customItems: importedCustomOpps,
      statusById,
      pitchesById:
        candidate.opportunities?.pitchesById &&
        typeof candidate.opportunities.pitchesById === 'object'
          ? candidate.opportunities.pitchesById
          : {},
    },
    identity: {
      resumeText: cleanStr(candidate.identity?.resumeText, 12000),
      achievements: cleanStrArray(candidate.identity?.achievements, 30, 200),
      summaryData:
        candidate.identity?.summaryData &&
        typeof candidate.identity.summaryData === 'object'
          ? candidate.identity.summaryData
          : null,
      summaryCacheKey: cleanStr(candidate.identity?.summaryCacheKey, 2000),
      lastAnalysis:
        candidate.identity?.lastAnalysis &&
        typeof candidate.identity.lastAnalysis === 'object'
          ? candidate.identity.lastAnalysis
          : null,
      cacheKey: cleanStr(candidate.identity?.cacheKey, 2000),
      lastUpdated: cleanStr(candidate.identity?.lastUpdated, 60) || null,
    },
    jobs: {
      listings: importedJobs,
      interviewPrep:
        candidate.jobs?.interviewPrep &&
        typeof candidate.jobs.interviewPrep === 'object'
          ? candidate.jobs.interviewPrep
          : null,
      roleFitsById:
        candidate.jobs?.roleFitsById &&
        typeof candidate.jobs.roleFitsById === 'object'
          ? candidate.jobs.roleFitsById
          : {},
      cacheKey: cleanStr(candidate.jobs?.cacheKey, 2000),
    },
    agent: {
      messages: Array.isArray(candidate.agent?.messages)
        ? candidate.agent.messages
            .filter(
              (m) =>
                m &&
                (m.role === 'user' || m.role === 'assistant') &&
                typeof m.content === 'string'
            )
            .slice(-24)
            .map((m, idx) => ({
              id: cleanStr(m.id, 60) || `msg-${idx}`,
              role: m.role,
              content: cleanStr(m.content, 4000),
            }))
        : [],
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    valid: true,
    state: sanitizedState,
    summary: {
      name: profile.name,
      projects: importedProjects.length,
      customOpportunities: importedCustomOpps.length,
      jobs: importedJobs ? importedJobs.length : 0,
    },
  };
}
