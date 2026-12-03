import { createContext, useContext, useMemo, useState } from 'react';
import {
  createDemoState,
  createPersonalState,
  SAMPLE_CURATED_JOBS,
  SAMPLE_CURATED_OPPORTUNITIES,
  SAMPLE_LEARNING_RESOURCES,
} from '../data/seedData';
import {
  loadActiveMode,
  loadDemoState,
  loadPersonalState,
  saveActiveMode,
  saveDemoState,
  savePersonalState,
} from '../services/storageService';

const CareerContext = createContext(null);

const SAMPLE_OPP_IDS = new Set(SAMPLE_CURATED_OPPORTUNITIES.map((item) => item.id));
const SAMPLE_JOB_IDS = new Set(SAMPLE_CURATED_JOBS.map((item) => item.id));

function normalizeStateShape(state) {
  if (!state) return null;

  // Migrate legacy savedIds array to statusById map if needed
  let statusById = state.opportunities?.statusById;
  if (!statusById && Array.isArray(state.opportunities?.savedIds)) {
    statusById = {};
    state.opportunities.savedIds.forEach((id) => {
      statusById[id] = 'Saved';
    });
  }

  // Separate custom opportunities if older state stored everything in items
  const existingItems = state.opportunities?.items || [];
  const legacyCustomItems = existingItems
    .filter((item) => item && !SAMPLE_OPP_IDS.has(item.id) && !item.isSample)
    .map((item) => ({ ...item, isSample: false }));
  const customItems = Array.isArray(state.opportunities?.customItems)
    ? state.opportunities.customItems.map((item) => ({ ...item, isSample: false }))
    : legacyCustomItems;

  return {
    ...state,
    learn: {
      ...state.learn,
      resources:
        state.learn?.resources?.length > 0
          ? state.learn.resources
          : SAMPLE_LEARNING_RESOURCES,
    },
    opportunities: {
      items: SAMPLE_CURATED_OPPORTUNITIES,
      customItems,
      statusById: statusById || {},
      pitchesById: state.opportunities?.pitchesById || {},
    },
    build: {
      ...state.build,
      projects: (state.build?.projects || []).map((p) => ({
        ...p,
        status: p.status === 'Shipped' ? 'Completed' : p.status || 'Idea',
      })),
    },
    identity: {
      ...state.identity,
      summaryCacheKey: state.identity?.summaryCacheKey || '',
    },
    jobs: {
      ...state.jobs,
      listings: (
        state.jobs?.listings?.length > 0
          ? state.jobs.listings
          : SAMPLE_CURATED_JOBS.map((job) => ({ ...job, status: 'Saved' }))
      ).map((j) => ({
        ...j,
        isSample:
          typeof j.isSample === 'boolean'
            ? j.isSample
            : SAMPLE_JOB_IDS.has(j.id) || String(j.company || '').includes('(Sample)'),
        status: j.status === 'Interview' ? 'Interviewing' : j.status || 'Saved',
      })),
      roleFitsById: state.jobs?.roleFitsById || {},
    },
  };
}

export function CareerProvider({ children }) {
  const [activeMode, setActiveMode] = useState(() => loadActiveMode());
  const [personalState, setPersonalState] = useState(() =>
    normalizeStateShape(loadPersonalState())
  );
  const [demoState, setDemoState] = useState(() =>
    normalizeStateShape(loadDemoState())
  );

  const careerOSState = useMemo(() => {
    if (activeMode === 'personal' && personalState?.hasOnboarded) {
      return personalState;
    }
    if (activeMode === 'demo' && demoState?.hasOnboarded) {
      return demoState;
    }
    return null;
  }, [activeMode, personalState, demoState]);

  const updateActiveState = (updater) => {
    if (activeMode === 'personal') {
      setPersonalState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        savePersonalState(next);
        return next;
      });
    } else if (activeMode === 'demo') {
      setDemoState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        saveDemoState(next);
        return next;
      });
    }
  };

  const startWithPersonalProfile = (profileData) => {
    const nextPersonal = personalState
      ? {
          ...personalState,
          hasOnboarded: true,
          mode: 'personal',
          profile: {
            ...personalState.profile,
            ...profileData,
          },
        }
      : createPersonalState(profileData);

    savePersonalState(nextPersonal);
    saveActiveMode('personal');
    setPersonalState(nextPersonal);
    setActiveMode('personal');
  };

  const resumePersonalProfile = () => {
    if (!personalState) return;
    saveActiveMode('personal');
    setActiveMode('personal');
  };

  const startWithDemoProfile = () => {
    const nextDemo =
      demoState && demoState.version === 2 ? demoState : createDemoState();
    saveDemoState(nextDemo);
    saveActiveMode('demo');
    setDemoState(nextDemo);
    setActiveMode('demo');
  };

  const updateProfile = (updatedFields) => {
    updateActiveState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...updatedFields,
      },
    }));
  };

  const setActiveCareer = (careerTitle) => {
    updateActiveState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        targetRole: careerTitle,
      },
    }));
  };

  const switchToPersonalProfile = (profileData) => {
    startWithPersonalProfile(profileData);
  };

  const resetDemoData = () => {
    const freshDemo = createDemoState();
    saveDemoState(freshDemo);
    saveActiveMode('demo');
    setDemoState(freshDemo);
    setActiveMode('demo');
  };

  const exitToOnboarding = () => {
    saveActiveMode(null);
    setActiveMode(null);
  };

  // Block 1: Discover
  const setDiscoverResult = (recommendations, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      discover: {
        recommendations,
        isDemoStarter: false,
        cacheKey,
        lastUpdated: new Date().toISOString(),
      },
    }));
  };

  // Block 2: Roadmap
  const setRoadmapResult = (roadmapData, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      roadmap: {
        targetRole: roadmapData.targetRole,
        totalDuration: roadmapData.totalDuration,
        weeklyCommitment: roadmapData.weeklyCommitment,
        phases: roadmapData.phases || [],
        completedMilestoneIds: [],
        isDemoStarter: false,
        cacheKey,
        lastUpdated: new Date().toISOString(),
      },
    }));
  };

  const toggleMilestoneComplete = (milestoneId) => {
    updateActiveState((prev) => {
      const existing = prev.roadmap?.completedMilestoneIds || [];
      const exists = existing.includes(milestoneId);
      const completedMilestoneIds = exists
        ? existing.filter((id) => id !== milestoneId)
        : [...existing, milestoneId];

      return {
        ...prev,
        roadmap: {
          ...prev.roadmap,
          completedMilestoneIds,
        },
      };
    });
  };

  // Block 3: Learn & Upskill
  const setLearnResult = (learnData, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      learn: {
        ...prev.learn,
        targetRole: learnData.targetRole,
        nextRecommendedTopic: learnData.nextRecommendedTopic || '',
        currentStrengths: learnData.currentStrengths || [],
        skillGaps: learnData.skillGaps || [],
        aiResources: learnData.resources || [],
        cacheKey,
        lastUpdated: new Date().toISOString(),
      },
    }));
  };

  const toggleResourceComplete = (resourceId) => {
    updateActiveState((prev) => {
      const existing = prev.learn?.completedIds || [];
      const exists = existing.includes(resourceId);
      const completedIds = exists
        ? existing.filter((id) => id !== resourceId)
        : [...existing, resourceId];

      return {
        ...prev,
        learn: {
          ...prev.learn,
          completedIds,
        },
      };
    });
  };

  // Block 4: Build & Showcase
  const setProjectIdeasResult = (projectsData, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      build: {
        ...prev.build,
        targetRole: projectsData.targetRole,
        aiIdeas: projectsData.projects || [],
        cacheKey,
        lastUpdated: new Date().toISOString(),
      },
    }));
  };

  const addPortfolioProject = (project) => {
    updateActiveState((prev) => {
      const existing = prev.build?.projects || [];
      const newProject = {
        id: project.id || `proj-${Date.now()}`,
        title: project.title,
        description: project.description,
        techStack: project.techStack || [],
        status: project.status || 'Idea',
        highlight: project.highlight || '',
      };
      const duplicate = existing.some(
        (p) => p.title.toLowerCase() === newProject.title.toLowerCase()
      );
      if (duplicate) return prev;
      return {
        ...prev,
        build: {
          ...prev.build,
          projects: [newProject, ...existing],
        },
      };
    });
  };

  const updateProjectStatus = (projectId, status) => {
    updateActiveState((prev) => ({
      ...prev,
      build: {
        ...prev.build,
        projects: (prev.build?.projects || []).map((project) =>
          project.id === projectId ? { ...project, status } : project
        ),
      },
    }));
  };

  const removePortfolioProject = (projectId) => {
    updateActiveState((prev) => ({
      ...prev,
      build: {
        ...prev.build,
        projects: (prev.build?.projects || []).filter(
          (project) => project.id !== projectId
        ),
      },
    }));
  };

  const updatePortfolioProject = (projectId, updatedFields) => {
    updateActiveState((prev) => ({
      ...prev,
      build: {
        ...prev.build,
        projects: (prev.build?.projects || []).map((project) =>
          project.id === projectId
            ? {
                ...project,
                title: updatedFields.title ?? project.title,
                description: updatedFields.description ?? project.description,
                techStack: updatedFields.techStack ?? project.techStack,
                highlight: updatedFields.highlight ?? project.highlight,
                status: updatedFields.status ?? project.status,
              }
            : project
        ),
      },
    }));
  };

  // Block 5: Opportunities
  const setOpportunityStatus = (opportunityId, nextStatus) => {
    updateActiveState((prev) => {
      const statusById = { ...(prev.opportunities?.statusById || {}) };
      if (!nextStatus || nextStatus === 'None') {
        delete statusById[opportunityId];
      } else {
        statusById[opportunityId] = nextStatus;
      }
      return {
        ...prev,
        opportunities: {
          ...prev.opportunities,
          statusById,
        },
      };
    });
  };

  const addCustomOpportunity = (oppData) => {
    const newId = oppData.id || `custom-opp-${Date.now()}`;
    updateActiveState((prev) => {
      const existing = prev.opportunities?.customItems || [];
      const newItem = {
        id: newId,
        title: oppData.title,
        organization: oppData.organization || '',
        category: oppData.category || 'Hackathon',
        deadline: oppData.deadline || '',
        description: oppData.description || '',
        summary: oppData.description || '',
        url: oppData.url || '',
        isSample: false,
      };
      const statusById = { ...(prev.opportunities?.statusById || {}) };
      if (oppData.status && oppData.status !== 'None') {
        statusById[newId] = oppData.status;
      }
      return {
        ...prev,
        opportunities: {
          ...prev.opportunities,
          customItems: [newItem, ...existing],
          statusById,
        },
      };
    });
    return newId;
  };

  const updateCustomOpportunity = (oppId, oppData) => {
    updateActiveState((prev) => {
      const statusById = { ...(prev.opportunities?.statusById || {}) };
      if (oppData.status === 'None') {
        delete statusById[oppId];
      } else if (oppData.status) {
        statusById[oppId] = oppData.status;
      }

      const pitchesById = { ...(prev.opportunities?.pitchesById || {}) };
      delete pitchesById[oppId];

      return {
        ...prev,
        opportunities: {
          ...prev.opportunities,
          customItems: (prev.opportunities?.customItems || []).map((item) =>
            item.id === oppId
              ? {
                  ...item,
                  title: oppData.title ?? item.title,
                  organization: oppData.organization ?? item.organization,
                  category: oppData.category ?? item.category,
                  deadline: oppData.deadline ?? item.deadline,
                  description: oppData.description ?? item.description,
                  summary: oppData.description ?? item.summary,
                  url: oppData.url ?? item.url,
                }
              : item
          ),
          statusById,
          pitchesById,
        },
      };
    });
  };

  const deleteCustomOpportunity = (oppId) => {
    updateActiveState((prev) => {
      const statusById = { ...(prev.opportunities?.statusById || {}) };
      delete statusById[oppId];
      const pitchesById = { ...(prev.opportunities?.pitchesById || {}) };
      delete pitchesById[oppId];

      return {
        ...prev,
        opportunities: {
          ...prev.opportunities,
          customItems: (prev.opportunities?.customItems || []).filter(
            (item) => item.id !== oppId
          ),
          statusById,
          pitchesById,
        },
      };
    });
  };

  const setOpportunityPitchResult = (oppId, pitchData, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      opportunities: {
        ...prev.opportunities,
        pitchesById: {
          ...(prev.opportunities?.pitchesById || {}),
          [oppId]: {
            data: pitchData,
            cacheKey,
            lastUpdated: new Date().toISOString(),
          },
        },
      },
    }));
  };

  // Block 6: Professional Identity
  const setResumeText = (resumeText) => {
    updateActiveState((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        resumeText,
      },
    }));
  };

  const setResumeAnalysisResult = (analysis, resumeText, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        resumeText,
        lastAnalysis: analysis,
        cacheKey,
        lastUpdated: new Date().toISOString(),
      },
    }));
  };

  const setSummaryResult = (summaryData, summaryCacheKey = '') => {
    updateActiveState((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        summaryData,
        summaryCacheKey,
      },
    }));
  };

  const addAchievement = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    updateActiveState((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        achievements: [...(prev.identity?.achievements || []), trimmed],
      },
    }));
  };

  const removeAchievement = (index) => {
    updateActiveState((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        achievements: (prev.identity?.achievements || []).filter(
          (_, idx) => idx !== index
        ),
      },
    }));
  };

  // Block 7: Internships & Jobs
  const updateJobStatus = (jobId, status) => {
    updateActiveState((prev) => {
      const listings = (prev.jobs?.listings || []).map((job) =>
        job.id === jobId ? { ...job, status } : job
      );
      return {
        ...prev,
        jobs: {
          ...prev.jobs,
          listings,
        },
      };
    });
  };

  const addCustomJob = (jobData) => {
    const newId = jobData.id || `custom-job-${Date.now()}`;
    updateActiveState((prev) => {
      const existing = prev.jobs?.listings || [];
      const newJob = {
        id: newId,
        company: jobData.company,
        role: jobData.role,
        url: jobData.url || '',
        location: jobData.location || 'Remote',
        deadline: jobData.deadline || '',
        notes: jobData.notes || '',
        type: jobData.type || 'Internship',
        status: jobData.status || 'Saved',
        isSample: false,
      };
      return {
        ...prev,
        jobs: {
          ...prev.jobs,
          listings: [newJob, ...existing],
        },
      };
    });
    return newId;
  };

  const updateCustomJob = (jobId, jobData) => {
    updateActiveState((prev) => {
      const roleFitsById = { ...(prev.jobs?.roleFitsById || {}) };
      delete roleFitsById[jobId];
      return {
        ...prev,
        jobs: {
          ...prev.jobs,
          listings: (prev.jobs?.listings || []).map((job) =>
            job.id === jobId && !job.isSample
              ? {
                  ...job,
                  company: jobData.company ?? job.company,
                  role: jobData.role ?? job.role,
                  url: jobData.url ?? job.url,
                  location: jobData.location ?? job.location,
                  deadline: jobData.deadline ?? job.deadline,
                  notes: jobData.notes ?? job.notes,
                  type: jobData.type ?? job.type,
                  status: jobData.status ?? job.status,
                }
              : job
          ),
          roleFitsById,
        },
      };
    });
  };

  const deleteCustomJob = (jobId) => {
    updateActiveState((prev) => {
      const roleFitsById = { ...(prev.jobs?.roleFitsById || {}) };
      delete roleFitsById[jobId];
      return {
        ...prev,
        jobs: {
          ...prev.jobs,
          listings: (prev.jobs?.listings || []).filter(
            (job) => job.id !== jobId || job.isSample
          ),
          roleFitsById,
        },
      };
    });
  };

  const setInterviewPrepResult = (interviewPrep, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      jobs: {
        ...prev.jobs,
        interviewPrep,
        cacheKey,
      },
    }));
  };

  const setRoleFitResult = (jobKey, fitData, jobDescription, cacheKey) => {
    updateActiveState((prev) => ({
      ...prev,
      jobs: {
        ...prev.jobs,
        roleFitsById: {
          ...(prev.jobs?.roleFitsById || {}),
          [jobKey]: {
            data: fitData,
            jobDescription,
            cacheKey,
            lastUpdated: new Date().toISOString(),
          },
        },
      },
    }));
  };

  // JSON Export / Import for personal CareerOS backup
  const importPersonalState = (validatedState) => {
    const normalized = normalizeStateShape({
      ...validatedState,
      mode: 'personal',
      hasOnboarded: true,
    });
    savePersonalState(normalized);
    saveActiveMode('personal');
    setPersonalState(normalized);
    setActiveMode('personal');
  };

  // Block 8: AI Career Agent
  const setAgentMessages = (messages) => {
    updateActiveState((prev) => ({
      ...prev,
      agent: {
        ...prev.agent,
        messages: messages.slice(-24),
      },
    }));
  };

  const clearAgentMessages = () => {
    updateActiveState((prev) => ({
      ...prev,
      agent: {
        ...prev.agent,
        messages: [],
      },
    }));
  };

  // Connected cross-block derived metrics & compact agent summary
  const derived = useMemo(() => {
    if (!careerOSState) {
      return {
        activeCareer: '',
        roadmapProgress: { completed: 0, total: 0, percent: 0, nextTask: null },
        completedSkills: [],
        projectsStats: { total: 0, completed: 0, inProgress: 0 },
        opportunityStats: { saved: 0, applied: 0, completed: 0, totalTracked: 0 },
        jobStats: { tracked: 0, applied: 0, interviewing: 0, offer: 0 },
        careerStateSummary: null,
      };
    }

    const activeCareer = careerOSState.profile?.targetRole || '';
    const phases = careerOSState.roadmap?.phases || [];
    const allMilestones = phases.flatMap((phase) => phase.milestones || []);
    const completedMilestoneIds = careerOSState.roadmap?.completedMilestoneIds || [];
    const completedMilestones = allMilestones.filter((m) =>
      completedMilestoneIds.includes(m.id)
    );
    const nextMilestone = allMilestones.find(
      (m) => !completedMilestoneIds.includes(m.id)
    );
    const roadmapPercent = allMilestones.length
      ? Math.round((completedMilestones.length / allMilestones.length) * 100)
      : 0;

    // Cross-block skills earned from completed roadmap milestones & completed learn resources
    const milestoneSkills = completedMilestones.flatMap((m) => m.skills || []);
    const allResources = [
      ...(careerOSState.learn?.aiResources || []),
      ...(careerOSState.learn?.resources || []),
    ];
    const completedResourceIds = careerOSState.learn?.completedIds || [];
    const resourceSkills = allResources
      .filter((r) => completedResourceIds.includes(r.id))
      .map((r) => r.skill)
      .filter(Boolean);
    const completedSkills = Array.from(
      new Set([
        ...(careerOSState.profile?.skills || []),
        ...milestoneSkills,
        ...resourceSkills,
      ])
    );

    const projects = careerOSState.build?.projects || [];
    const completedProjects = projects.filter((p) => p.status === 'Completed');

    const allOpportunities = [
      ...(careerOSState.opportunities?.customItems || []),
      ...(careerOSState.opportunities?.items || []),
    ];
    const oppMap = careerOSState.opportunities?.statusById || {};
    const oppStatuses = Object.values(oppMap);
    const trackedOpportunities = allOpportunities
      .filter((item) => oppMap[item.id] && oppMap[item.id] !== 'None')
      .map((item) => ({
        title: item.title,
        category: item.category,
        status: oppMap[item.id],
      }));

    const jobs = careerOSState.jobs?.listings || [];
    const activeTrackedJobs = jobs.filter(
      (j) => j.status !== 'Saved' && j.status !== 'Rejected'
    );

    const skillGaps = (careerOSState.learn?.skillGaps || []).map((g) => ({
      skill: g.skill,
      priority: g.priority,
    }));
    const resumeGaps = careerOSState.identity?.lastAnalysis?.gaps || [];
    const achievements = careerOSState.identity?.achievements || [];

    const careerStateSummary = {
      activeCareer: activeCareer || 'Not selected yet',
      completedMilestones: completedMilestones.length,
      totalMilestones: allMilestones.length,
      roadmapPercent,
      nextTask: nextMilestone?.title || null,
      completedSkills,
      skillGaps,
      nextRecommendedTopic: careerOSState.learn?.nextRecommendedTopic || null,
      completedResources: completedResourceIds.length,
      projects: projects.map((p) => ({
        title: p.title,
        status: p.status,
        highlight: p.highlight || '',
      })),
      savedOpportunities: oppStatuses.length,
      trackedOpportunities,
      trackedApplications: activeTrackedJobs.map((j) => ({
        company: j.company,
        role: j.role,
        status: j.status,
      })),
      resumeScore: careerOSState.identity?.lastAnalysis?.overallScore ?? null,
      resumeGaps,
      achievements,
    };

    return {
      activeCareer,
      roadmapProgress: {
        completed: completedMilestones.length,
        total: allMilestones.length,
        percent: roadmapPercent,
        nextTask: nextMilestone?.title || null,
      },
      completedSkills,
      projectsStats: {
        total: projects.length,
        completed: completedProjects.length,
        inProgress: projects.filter((p) => p.status === 'In Progress').length,
      },
      opportunityStats: {
        saved: oppStatuses.filter((s) => s === 'Saved').length,
        applied: oppStatuses.filter((s) => s === 'Applied').length,
        completed: oppStatuses.filter((s) => s === 'Completed').length,
        totalTracked: oppStatuses.length,
      },
      jobStats: {
        tracked: activeTrackedJobs.length,
        saved: jobs.filter((j) => j.status === 'Saved').length,
        applied: jobs.filter((j) => j.status === 'Applied').length,
        interviewing: jobs.filter((j) => j.status === 'Interviewing').length,
        offer: jobs.filter((j) => j.status === 'Offer').length,
        customCount: jobs.filter((j) => !j.isSample).length,
      },
      careerStateSummary,
    };
  }, [careerOSState]);

  const value = useMemo(
    () => ({
      careerOSState,
      appState: careerOSState,
      isOnboarded: Boolean(careerOSState?.hasOnboarded),
      isDemoMode: activeMode === 'demo' && Boolean(demoState?.hasOnboarded),
      profile: careerOSState?.profile || null,
      savedPersonalProfile: personalState?.profile || null,
      hasSavedPersonalProfile: Boolean(personalState?.hasOnboarded),
      ...derived,
      startWithPersonalProfile,
      resumePersonalProfile,
      startWithDemoProfile,
      updateProfile,
      setTargetRole: setActiveCareer,
      setActiveCareer,
      switchToPersonalProfile,
      resetDemoData,
      exitToOnboarding,
      setDiscoverResult,
      setRoadmapResult,
      toggleMilestoneComplete,
      setLearnResult,
      toggleResourceComplete,
      setProjectIdeasResult,
      addPortfolioProject,
      updatePortfolioProject,
      updateProjectStatus,
      removePortfolioProject,
      setOpportunityStatus,
      addCustomOpportunity,
      updateCustomOpportunity,
      deleteCustomOpportunity,
      setOpportunityPitchResult,
      setResumeText,
      setResumeAnalysisResult,
      setSummaryResult,
      addAchievement,
      removeAchievement,
      updateJobStatus,
      addCustomJob,
      updateCustomJob,
      deleteCustomJob,
      setInterviewPrepResult,
      setRoleFitResult,
      importPersonalState,
      setAgentMessages,
      clearAgentMessages,
    }),
    [careerOSState, activeMode, personalState, demoState, derived]
  );

  return (
    <CareerContext.Provider value={value}>{children}</CareerContext.Provider>
  );
}

export function useCareer() {
  const ctx = useContext(CareerContext);
  if (!ctx) {
    throw new Error('useCareer must be used inside a CareerProvider');
  }
  return ctx;
}
