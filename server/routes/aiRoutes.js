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
  PROJECTS_SCHEMA,
  RESUME_SCHEMA,
  ROADMAP_SCHEMA,
  SUMMARY_SCHEMA,
} from '../services/groqSchemas.js';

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
      cachePayload: { profile, targetRole, projectLines },
      forceRefresh,
      jsonSchema: SUMMARY_SCHEMA,
      reasoningEffort: 'low',
      maxCompletionTokens: 2048,
      systemPrompt:
        'You are CareerOS Professional Identity Coach. Craft a crisp LinkedIn headline, a 2-3 sentence resume professional summary, a concise LinkedIn About section, and 6-8 ATS keywords tailored to the student profile and projects.',
      userPrompt: `Target career: "${targetRole}"\nStudent profile:\n${formatProfileContext(profile)}\n\nProjects:\n${
        projectLines.length ? projectLines.join('\n') : 'None added yet'
      }`,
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
        completedSkills: sanitizeStringArray(careerStateSummary.completedSkills, 20, 50),
        completedResources: Number(careerStateSummary.completedResources) || 0,
        projects: Array.isArray(careerStateSummary.projects)
          ? careerStateSummary.projects.slice(0, 6).map((p) => ({
              title: sanitizeString(p?.title, 80),
              status: sanitizeString(p?.status, 30),
            }))
          : [],
        savedOpportunities: Number(careerStateSummary.savedOpportunities) || 0,
        trackedApplications: Array.isArray(careerStateSummary.trackedApplications)
          ? careerStateSummary.trackedApplications.slice(0, 6).map((j) => ({
              role: sanitizeString(j?.role, 80),
              status: sanitizeString(j?.status, 30),
            }))
          : [],
        resumeScore:
          careerStateSummary.resumeScore != null
            ? Number(careerStateSummary.resumeScore)
            : null,
      },
      null,
      2
    );

    const { reply } = await runAgentCompletion({
      reasoningEffort: 'medium',
      maxCompletionTokens: 1600,
      systemPrompt: `You are CareerOS's personal AI Career Agent for college students. Be calm, encouraging, practical, and grounded strictly in this student's actual CareerOS state. Format responses in clean plain text with short paragraphs and simple numbered or bulleted lines; do not use Markdown tables, **bold** markers, or HTML tags.\n\nStudent Profile:\n${formatProfileContext(profile)}\n\nCompact CareerOS State Summary:\n${compactStateJson}`,
      messages: cleanMessages,
    });

    return res.json({ ok: true, data: { reply } });
  } catch (error) {
    return handleRouteError(res, error);
  }
}

router.post('/agent', handleAgentRequest);

export default router;
