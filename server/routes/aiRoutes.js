import express from 'express';
import {
  AiServiceError,
  formatProfileContext,
  runAgentCompletion,
  runStructuredCompletion,
} from '../services/groqService.js';
import {
  DISCOVER_SCHEMA,
  INTERVIEW_SCHEMA,
  LEARN_SCHEMA,
  OPPORTUNITY_PITCH_SCHEMA,
  PROJECTS_SCHEMA,
  RESUME_SCHEMA,
  ROADMAP_SCHEMA,
  ROLE_FIT_SCHEMA,
  SUMMARY_SCHEMA,
} from '../services/groqSchemas.js';
import {
  fetchGreenhouseJobDetail,
  getJobProviderConfigSummary,
  searchLiveJobs,
} from '../services/jobsService.js';

const router = express.Router();

function sanitizeString(value, maxLen = 400) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeStringArray(value, maxItems = 20, maxLen = 80) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => sanitizeString(String(item ?? ''), maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function validateProfile(rawProfile) {
  if (!rawProfile || typeof rawProfile !== 'object') {
    throw new AiServiceError(400, 'INVALID_PROFILE', 'A valid student profile is required.');
  }

  const profile = {
    name: sanitizeString(rawProfile.name, 100),
    college: sanitizeString(rawProfile.college, 150),
    degreeBranch: sanitizeString(rawProfile.degreeBranch, 150),
    academicYear: sanitizeString(rawProfile.academicYear, 60) || 'Student',
    graduationYear: sanitizeString(rawProfile.graduationYear, 20) || '2027',
    interests: sanitizeStringArray(rawProfile.interests, 20, 60),
    skills: sanitizeStringArray(rawProfile.skills, 30, 60),
    careerGoals: sanitizeString(rawProfile.careerGoals, 1000),
    weeklyHours: Math.min(60, Math.max(1, Number(rawProfile.weeklyHours) || 8)),
    targetRole: sanitizeString(rawProfile.targetRole, 120),
  };

  if (!profile.name || !profile.degreeBranch || !profile.careerGoals) {
    throw new AiServiceError(
      400,
      'INCOMPLETE_PROFILE',
      'Profile must include name, degree/branch, and career goals.'
    );
  }

  return profile;
}

function handleRouteError(res, error) {
  if (error instanceof AiServiceError) {
    return res.status(error.status).json({
      ok: false,
      error: {
        code: error.code,
        message: error.message,
      },
    });
  }

  console.error('Unexpected AI route error:', error?.message || 'Unknown error');
  return res.status(500).json({
    ok: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}

// 1. Discover
router.post('/discover', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const focusNote = sanitizeString(req.body?.focusNote, 200);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const result = await runStructuredCompletion({
      namespace: 'discover',
      cachePayload: { profile, focusNote },
      forceRefresh,
      jsonSchema: DISCOVER_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 2400,
      systemPrompt:
        'You are CareerOS Discover, an advisor helping college students explore realistic career paths (e.g. Software Development, AI/ML, Data Science, Cybersecurity, Cloud Computing, Product Engineering). Return 3 to 4 tailored career paths with beginner-friendly explanations, suitability reasoning, required skills, and next steps. Keep matchScore between 55 and 98.',
      userPrompt: `Recommend 3 to 4 career paths for this student:\n${formatProfileContext(profile)}${
        focusNote ? `\nAdditional exploration focus: ${focusNote}` : ''
      }`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 2. Roadmap
router.post('/roadmap', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const targetRole =
      sanitizeString(req.body?.targetRole, 120) ||
      profile.targetRole ||
      profile.careerGoals;
    const completedSkills = sanitizeStringArray(req.body?.completedSkills, 25, 60);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    if (!targetRole) {
      throw new AiServiceError(
        400,
        'MISSING_TARGET_ROLE',
        'Select or enter a target role before generating a roadmap.'
      );
    }

    const result = await runStructuredCompletion({
      namespace: 'roadmap',
      cachePayload: { profile, targetRole, completedSkills },
      forceRefresh,
      jsonSchema: ROADMAP_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 3200,
      systemPrompt:
        'You are CareerOS Roadmap, creating beginner-to-advanced student learning roadmaps structured into 3 weekly/monthly phases (Foundations, Build & Apply, Interview & Launch). Each milestone must list specific skills learned and concrete actionable tasks realistic for the student weekly learning hours.',
      userPrompt: `Create a personalised roadmap for target career "${targetRole}".\nStudent profile:\n${formatProfileContext(profile)}${
        completedSkills.length
          ? `\nAlready completed skills to build upon: ${completedSkills.join(', ')}`
          : ''
      }`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 3. Learn & Upskill
router.post('/learn', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const targetRole =
      sanitizeString(req.body?.targetRole, 120) ||
      profile.targetRole ||
      profile.careerGoals;
    const completedSkills = sanitizeStringArray(req.body?.completedSkills, 25, 60);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const result = await runStructuredCompletion({
      namespace: 'learn',
      cachePayload: { profile, targetRole, completedSkills },
      forceRefresh,
      jsonSchema: LEARN_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 2400,
      systemPrompt:
        'You are CareerOS Learn & Upskill. Identify 3-5 prioritised skill gaps against the target career without overwhelming beginners, suggest one clear nextRecommendedTopic, and curate 4-6 Beginner/Intermediate/Advanced learning resources (courses, official docs, tutorials) without fabricating URLs.',
      userPrompt: `Analyze skill gaps and recommend learning resources for target career "${targetRole}".\nStudent profile:\n${formatProfileContext(profile)}${
        completedSkills.length
          ? `\nRecently completed skills: ${completedSkills.join(', ')}`
          : ''
      }`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 4. Build & Showcase (Project Generation)
router.post('/projects', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const targetRole =
      sanitizeString(req.body?.targetRole, 120) ||
      profile.targetRole ||
      profile.careerGoals;
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const result = await runStructuredCompletion({
      namespace: 'projects',
      cachePayload: { profile, targetRole },
      forceRefresh,
      jsonSchema: PROJECTS_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 2800,
      systemPrompt:
        'You are CareerOS Build & Showcase. Suggest 3 standout, portfolio-worthy student project ideas tailored to the student skills, interests, and target career. Include a clear problemStatement, description, techStack, 3-4 step-by-step implementation steps, difficulty (Beginner/Intermediate/Advanced), and deliverables.',
      userPrompt: `Generate 3 portfolio project ideas for target career "${targetRole}".\nStudent profile:\n${formatProfileContext(profile)}`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 6A. Professional Identity (Resume Analysis)
router.post('/resume', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const resumeText = sanitizeString(req.body?.resumeText, 12000);
    const targetRole =
      sanitizeString(req.body?.targetRole, 120) ||
      profile.targetRole ||
      profile.careerGoals;
    const forceRefresh = Boolean(req.body?.forceRefresh);

    if (resumeText.length < 40) {
      throw new AiServiceError(
        400,
        'INVALID_RESUME_TEXT',
        'Please paste at least 40 characters of resume text before running analysis.'
      );
    }

    const result = await runStructuredCompletion({
      namespace: 'resume',
      cachePayload: { targetRole, resumeText, skills: profile.skills },
      forceRefresh,
      jsonSchema: RESUME_SCHEMA,
      reasoningEffort: 'medium',
      maxCompletionTokens: 3200,
      systemPrompt:
        'You are CareerOS Resume & LinkedIn Coach. Give honest, constructive ATS-friendly feedback on pasted student resume text for the target career. Score 0-100, list strengths and specific improvements, rewrite 2-3 bullets with clear impact, and provide LinkedIn headline, about summary, and keywords.',
      userPrompt: `Target career: "${targetRole}"\nStudent profile:\n${formatProfileContext(profile)}\n\nPasted Resume:\n${resumeText}`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 6B. Professional Identity (AI Summary & LinkedIn Generator)
router.post('/summary', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const projects = Array.isArray(req.body?.projects) ? req.body.projects : [];
    const completedSkills = sanitizeStringArray(req.body?.completedSkills, 25, 60);
    const targetRole =
      sanitizeString(req.body?.targetRole, 120) ||
      profile.targetRole ||
      profile.careerGoals;
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const projectLines = projects
      .slice(0, 6)
      .map(
        (p) =>
          `- ${sanitizeString(p?.title, 100)} (${sanitizeString(p?.status, 30)}): ${sanitizeString(p?.description, 200)}`
      )
      .filter(Boolean);

    const result = await runStructuredCompletion({
      namespace: 'summary',
      cachePayload: { profile, targetRole, completedSkills, projectLines },
      forceRefresh,
      jsonSchema: SUMMARY_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 2048,
      systemPrompt:
        'You are CareerOS Professional Identity Coach. Craft a crisp LinkedIn headline, a 2-3 sentence resume professional summary, a concise LinkedIn About section, and 6-8 ATS keywords tailored to the student profile, skills, and projects.',
      userPrompt: `Target career: "${targetRole}"\nStudent profile:\n${formatProfileContext(profile)}${
        completedSkills.length
          ? `\nVerified/Earned skills: ${completedSkills.join(', ')}`
          : ''
      }\n\nProjects:\n${
        projectLines.length ? projectLines.join('\n') : 'None added yet'
      }`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 5. Opportunities (Application Pitch & Prep)
router.post('/opportunity-pitch', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const rawOpp = req.body?.opportunity;
    if (!rawOpp || typeof rawOpp !== 'object') {
      throw new AiServiceError(
        400,
        'INVALID_OPPORTUNITY',
        'Select a valid opportunity before generating an application pitch.'
      );
    }

    const opportunity = {
      title: sanitizeString(rawOpp.title, 160),
      organization: sanitizeString(rawOpp.organization, 140),
      category: sanitizeString(rawOpp.category, 60),
      deadline: sanitizeString(rawOpp.deadline, 60),
      description: sanitizeString(rawOpp.description || rawOpp.summary, 1200),
    };

    if (!opportunity.title) {
      throw new AiServiceError(
        400,
        'INVALID_OPPORTUNITY',
        'Opportunity title is required to generate an application pitch.'
      );
    }

    const completedSkills = sanitizeStringArray(req.body?.completedSkills, 25, 60);
    const projects = Array.isArray(req.body?.projects) ? req.body.projects : [];
    const projectLines = projects
      .slice(0, 5)
      .map(
        (p) =>
          `- ${sanitizeString(p?.title, 100)} (${sanitizeString(p?.status, 30)}): ${sanitizeString(p?.highlight || p?.description, 180)}`
      )
      .filter(Boolean);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const result = await runStructuredCompletion({
      namespace: 'opportunity-pitch',
      cachePayload: { profile, opportunity, completedSkills, projectLines },
      forceRefresh,
      jsonSchema: OPPORTUNITY_PITCH_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 2048,
      systemPrompt:
        'You are CareerOS Application Coach. Generate a tailored, authentic student application pitch, concise fit summary, 3-4 talking points grounded in the student actual skills/projects, and a practical prep checklist for the given opportunity.',
      userPrompt: `Student profile:\n${formatProfileContext(profile)}${
        completedSkills.length
          ? `\nActive/Completed Skills: ${completedSkills.join(', ')}`
          : ''
      }\n\nStudent Projects:\n${
        projectLines.length ? projectLines.join('\n') : 'None listed yet'
      }\n\nOpportunity Details:\nTitle: ${opportunity.title}\nOrganisation: ${
        opportunity.organization || 'Not specified'
      }\nCategory: ${opportunity.category || 'Student Opportunity'}\nDeadline: ${
        opportunity.deadline || 'Not specified'
      }\nDescription: ${opportunity.description || 'Not provided'}`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 7B. Internships & Jobs (Role Fit Analyzer & Tailored Cover Note)
router.post('/role-fit', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const jobDescription = sanitizeString(req.body?.jobDescription, 8000);

    if (jobDescription.length < 30) {
      throw new AiServiceError(
        400,
        'INVALID_JOB_DESCRIPTION',
        'Please paste at least 30 characters of a job description before running Role Fit analysis.'
      );
    }

    const rawJob = req.body?.job || {};
    const job = {
      company: sanitizeString(rawJob.company, 120),
      role: sanitizeString(rawJob.role, 140),
      location: sanitizeString(rawJob.location, 100),
      deadline: sanitizeString(rawJob.deadline, 60),
    };

    const completedSkills = sanitizeStringArray(req.body?.completedSkills, 25, 60);
    const projects = Array.isArray(req.body?.projects) ? req.body.projects : [];
    const projectLines = projects
      .slice(0, 5)
      .map(
        (p) =>
          `- ${sanitizeString(p?.title, 100)} (${sanitizeString(p?.status, 30)}): ${sanitizeString(p?.highlight || p?.description, 180)}`
      )
      .filter(Boolean);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const result = await runStructuredCompletion({
      namespace: 'role-fit',
      cachePayload: { profile, job, jobDescription, completedSkills, projectLines },
      forceRefresh,
      jsonSchema: ROLE_FIT_SCHEMA,
      reasoningEffort: 'medium',
      maxCompletionTokens: 2600,
      systemPrompt:
        'You are CareerOS Role Fit & Outreach Coach. Compare a college student profile, verified skills, and portfolio projects honestly against the supplied job description. Score fit 0-100, list matching strengths, missing gaps, 2-3 quick resume tweaks, and write a concise, tailored cover note / recruiter outreach message without inventing experience.',
      userPrompt: `Student profile:\n${formatProfileContext(profile)}${
        completedSkills.length
          ? `\nActive/Completed Skills: ${completedSkills.join(', ')}`
          : ''
      }\n\nStudent Projects:\n${
        projectLines.length ? projectLines.join('\n') : 'None listed yet'
      }\n\nTarget Role Metadata:\nCompany: ${job.company || 'Not specified'}\nRole: ${
        job.role || profile.targetRole || 'Not specified'
      }\nLocation: ${job.location || 'Not specified'}\n\nJob Description:\n${jobDescription}`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 7. Internships & Jobs (Role-specific Interview Prep & Skill Readiness)
router.post('/interview', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const targetRole =
      sanitizeString(req.body?.targetRole, 120) ||
      profile.targetRole ||
      profile.careerGoals;
    const completedSkills = sanitizeStringArray(req.body?.completedSkills, 25, 60);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const result = await runStructuredCompletion({
      namespace: 'interview',
      cachePayload: { profile, targetRole, completedSkills },
      forceRefresh,
      jsonSchema: INTERVIEW_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 2400,
      systemPrompt:
        'You are CareerOS Interview Coach. Generate 4-5 realistic internship/entry-level interview questions (mix of Technical, Project Deep-Dive, and Behavioral) for the target role plus 3-4 skills the student should strengthen before applying.',
      userPrompt: `Target role: "${targetRole}"\nStudent profile:\n${formatProfileContext(profile)}${
        completedSkills.length
          ? `\nCompleted roadmap/learning skills: ${completedSkills.join(', ')}`
          : ''
      }`,
    });

    return res.json({ ok: true, cached: result.cached, data: result.data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

// 8. Your AI Career Agent (Mounted at both /api/agent and /api/ai/agent)
export async function handleAgentRequest(req, res) {
  try {
    const profile = validateProfile(req.body?.profile);
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const careerStateSummary =
      req.body?.careerStateSummary || req.body?.activeContext || {};

    const cleanMessages = rawMessages
      .filter(
        (m) =>
          m &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-12)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2000),
      }));

    if (cleanMessages.length === 0 || cleanMessages[cleanMessages.length - 1].role !== 'user') {
      throw new AiServiceError(
        400,
        'INVALID_CHAT_MESSAGES',
        'Please enter a message for your AI Career Agent.'
      );
    }

    const compactStateJson = JSON.stringify(
      {
        activeCareer: sanitizeString(
          careerStateSummary.activeCareer ||
            careerStateSummary.targetRole ||
            profile.targetRole ||
            'Not selected yet',
          120
        ),
        roadmapProgress: {
          completedMilestones: Number(careerStateSummary.completedMilestones) || 0,
          totalMilestones: Number(careerStateSummary.totalMilestones) || 0,
          percent: Number(careerStateSummary.roadmapPercent) || 0,
          nextTask: sanitizeString(careerStateSummary.nextTask, 140) || null,
        },
        completedSkills: sanitizeStringArray(careerStateSummary.completedSkills, 25, 50),
        skillGaps: Array.isArray(careerStateSummary.skillGaps)
          ? careerStateSummary.skillGaps.slice(0, 6).map((g) => ({
              skill: sanitizeString(g?.skill, 80),
              priority: sanitizeString(g?.priority, 20),
            }))
          : [],
        nextRecommendedTopic:
          sanitizeString(careerStateSummary.nextRecommendedTopic, 140) || null,
        completedResources: Number(careerStateSummary.completedResources) || 0,
        projects: Array.isArray(careerStateSummary.projects)
          ? careerStateSummary.projects.slice(0, 8).map((p) => ({
              title: sanitizeString(p?.title, 80),
              status: sanitizeString(p?.status, 30),
              highlight: sanitizeString(p?.highlight, 120) || undefined,
            }))
          : [],
        savedOpportunities: Number(careerStateSummary.savedOpportunities) || 0,
        trackedOpportunities: Array.isArray(careerStateSummary.trackedOpportunities)
          ? careerStateSummary.trackedOpportunities.slice(0, 6).map((o) => ({
              title: sanitizeString(o?.title, 80),
              category: sanitizeString(o?.category, 40),
              status: sanitizeString(o?.status, 30),
            }))
          : [],
        trackedApplications: Array.isArray(careerStateSummary.trackedApplications)
          ? careerStateSummary.trackedApplications.slice(0, 8).map((j) => ({
              company: sanitizeString(j?.company, 60) || undefined,
              role: sanitizeString(j?.role, 80),
              status: sanitizeString(j?.status, 30),
            }))
          : [],
        resumeScore:
          careerStateSummary.resumeScore != null
            ? Number(careerStateSummary.resumeScore)
            : null,
        resumeGaps: sanitizeStringArray(careerStateSummary.resumeGaps, 6, 160),
        achievements: sanitizeStringArray(careerStateSummary.achievements, 6, 140),
      },
      null,
      2
    );

    const { reply } = await runAgentCompletion({
      reasoningEffort: 'medium',
      maxCompletionTokens: 1600,
      systemPrompt: `You are CareerOS's personal AI Career Agent for college students. Be calm, encouraging, practical, and grounded strictly in this student's actual CareerOS state (reference their specific target career, completed skills, skill gaps, resume score/gaps, projects, achievements, saved opportunities, and active job applications where relevant). Format responses in clean plain text with short paragraphs, simple numbered or bulleted lines, and optional **bold** emphasis for key headings/items; do not use Markdown tables or HTML tags.\n\nStudent Profile:\n${formatProfileContext(profile)}\n\nCompact CareerOS State Summary:\n${compactStateJson}`,
      messages: cleanMessages,
    });

    return res.json({ ok: true, data: { reply } });
  } catch (error) {
    return handleRouteError(res, error);
  }
}

router.post('/agent', handleAgentRequest);

// Real Internships & Jobs Discovery Routes (mounted under /api/ai/jobs)
router.get('/jobs/sources', (_req, res) => {
  return res.json({
    ok: true,
    sources: getJobProviderConfigSummary(),
  });
});

router.get('/jobs', async (req, res) => {
  try {
    const q = sanitizeString(req.query?.q, 120);
    const location = sanitizeString(req.query?.location, 80);
    const workMode = sanitizeString(req.query?.workMode, 30) || 'all';
    const employmentType = sanitizeString(req.query?.employmentType, 30) || 'all';
    const level = sanitizeString(req.query?.level, 30) || 'all';
    const domain = sanitizeString(req.query?.domain, 60) || 'all';
    const source = sanitizeString(req.query?.source, 30) || 'all';
    const sort = sanitizeString(req.query?.sort, 20) || 'relevant';
    const targetRole = sanitizeString(req.query?.targetRole, 120);
    const skills = sanitizeString(req.query?.skills, 400)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 18;

    const data = await searchLiveJobs({
      q,
      location,
      workMode,
      employmentType,
      level,
      domain,
      source,
      sort,
      page,
      limit,
      skills,
      targetRole,
    });

    return res.json({ ok: true, data });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

router.get('/jobs/detail', async (req, res) => {
  try {
    const provider = sanitizeString(req.query?.provider, 30);
    const board = sanitizeString(req.query?.board, 60);
    const id = sanitizeString(req.query?.id, 60);

    if (provider !== 'greenhouse' || !board || !id) {
      throw new AiServiceError(
        400,
        'INVALID_JOB_LOOKUP',
        'Valid provider, board, and job id are required.'
      );
    }

    const detail = await fetchGreenhouseJobDetail(board, id);
    if (!detail) {
      throw new AiServiceError(
        400,
        'UNSUPPORTED_BOARD',
        'The requested job board is not supported.'
      );
    }

    return res.json({ ok: true, data: detail });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

export default router;
