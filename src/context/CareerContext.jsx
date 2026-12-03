import { createContext, useContext, useMemo, useState } from 'react';
import {
  createDemoState,
  createPersonalState,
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

  return {
    ...state,
    opportunities: {
      ...state.opportunities,
      statusById: statusById || {},
    },
    build: {
      ...state.build,
      projects: (state.build?.projects || []).map((p) => ({
        ...p,
        status: p.status === 'Shipped' ? 'Completed' : p.status || 'Idea',
      })),
    },
    jobs: {
      ...state.jobs,
      listings: (state.jobs?.listings || []).map((j) => ({
        ...j,
        status: j.status === 'Interview' ? 'Interviewing' : j.status || 'Saved',
      })),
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

  const setSummaryResult = (summaryData) => {
    updateActiveState((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        summaryData,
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

    const oppMap = careerOSState.opportunities?.statusById || {};
    const oppStatuses = Object.values(oppMap);

    const jobs = careerOSState.jobs?.listings || [];
    const activeTrackedJobs = jobs.filter((j) => j.status !== 'Rejected');

    const careerStateSummary = {
      activeCareer: activeCareer || 'Not selected yet',
      completedMilestones: completedMilestones.length,
      totalMilestones: allMilestones.length,
      roadmapPercent,
      nextTask: nextMilestone?.title || null,
      completedSkills,
      completedResources: completedResourceIds.length,
      projects: projects.map((p) => ({ title: p.title, status: p.status })),
      savedOpportunities: oppStatuses.length,
      trackedApplications: activeTrackedJobs.map((j) => ({
        role: j.role,
        status: j.status,
      })),
      resumeScore: careerOSState.identity?.lastAnalysis?.overallScore ?? null,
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
        tracked: jobs.filter((j) => j.status !== 'Saved' && j.status !== 'Rejected')
          .length,
        applied: jobs.filter((j) => j.status === 'Applied').length,
        interviewing: jobs.filter((j) => j.status === 'Interviewing').length,
        offer: jobs.filter((j) => j.status === 'Offer').length,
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
      updateProjectStatus,
      removePortfolioProject,
      setOpportunityStatus,
      setResumeText,
      setResumeAnalysisResult,
      setSummaryResult,
      addAchievement,
      removeAchievement,
      updateJobStatus,
      setInterviewPrepResult,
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
