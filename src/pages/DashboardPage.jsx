import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowRight, Bot, Pencil, RotateCcw, Send, UserPlus } from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { CAREER_BLOCKS } from '../data/careerBlocks';
import { BLOCK_ICON_MAP } from '../components/shared/BlockIcons';

export function DashboardPage() {
  const {
    careerOSState,
    profile,
    isDemoMode,
    activeCareer,
    roadmapProgress,
    projectsStats,
    opportunityStats,
    jobStats,
    resetDemoData,
  } = useCareer();
  const { openEditProfile, openCreateProfile } = useOutletContext() || {};
  const [quickPrompt, setQuickPrompt] = useState('');
  const navigate = useNavigate();

  // Section 2: Dynamic Recommended Next Step
  const getNextStep = () => {
    if (!activeCareer) {
      return {
        eyebrow: 'Step 1 • Career Discovery',
        title: 'Discover your best-fit career path',
        description:
          'Generate AI career recommendations matched to your degree, interests, and skills.',
        cta: 'Go to Discover',
        to: '/discover',
      };
    }
    if (roadmapProgress.total === 0) {
      return {
        eyebrow: 'Step 2 • Personalised Plan',
        title: `Generate your personalised roadmap for ${activeCareer}`,
        description: `Turn your ${profile.weeklyHours} hrs/week into weekly milestones and actionable tasks.`,
        cta: 'Create Roadmap',
        to: '/roadmap',
      };
    }
    if (projectsStats.total === 0) {
      return {
        eyebrow: 'Step 3 • Hands-on Proof',
        title: 'Build your first portfolio project',
        description: `Generate a beginner-to-advanced project idea aligned with ${activeCareer}.`,
        cta: 'Open Build & Showcase',
        to: '/build',
      };
    }
    if (roadmapProgress.nextTask) {
      return {
        eyebrow: `Step 2 • ${roadmapProgress.percent}% Roadmap Complete`,
        title: `Continue your next milestone: ${roadmapProgress.nextTask}`,
        description:
          'Check off tasks as you finish them to update your skills and internship readiness.',
        cta: 'Open Roadmap',
        to: '/roadmap',
      };
    }
    return {
      eyebrow: 'Step 4 • Career Readiness',
      title: 'Polish your resume and practice role interviews',
      description:
        'Run an AI resume check in Professional Identity or prepare interview questions.',
      cta: 'Open Professional Identity',
      to: '/identity',
    };
  };

  const nextStep = getNextStep();

  const totalResources =
    (careerOSState?.learn?.resources?.length || 0) +
    (careerOSState?.learn?.aiResources?.length || 0);
  const completedResources = careerOSState?.learn?.completedIds?.length || 0;
  const resumeScore = careerOSState?.identity?.lastAnalysis?.overallScore ?? null;
  const agentMessagesCount = careerOSState?.agent?.messages?.length || 0;

  const getBlockPill = (blockId) => {
    switch (blockId) {
      case 'discover':
        return activeCareer ? `Target: ${activeCareer}` : 'Set target';
      case 'roadmap':
        return roadmapProgress.total > 0
          ? `${roadmapProgress.completed}/${roadmapProgress.total} done`
          : 'Not generated';
      case 'learn':
        return `${completedResources}/${totalResources} done`;
      case 'build':
        return `${projectsStats.completed} completed`;
      case 'opportunities':
        return `${opportunityStats.totalTracked} saved`;
      case 'identity':
        return resumeScore != null ? `Score ${resumeScore}/100` : 'Ready to audit';
      case 'jobs':
        return `${jobStats.tracked} tracked`;
      case 'agent':
        return agentMessagesCount > 0 ? `${agentMessagesCount} msgs` : 'Context ready';
      default:
        return 'Open';
    }
  };

  const handleQuickAgentSubmit = (e) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (!trimmed) {
      navigate('/agent');
      return;
    }
    navigate('/agent', { state: { initialPrompt: trimmed } });
  };

  return (
    <div className="space-y-6">
      {/* 1. Compact Welcome Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-xs">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Hi {profile.name} — {profile.degreeBranch}, {profile.academicYear}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {profile.college} • {profile.weeklyHours} hrs/week study pace
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDemoMode ? (
            <>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                Demo Mode
              </span>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
              {openCreateProfile && (
                <button
                  type="button"
                  onClick={openCreateProfile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Create My Profile
                </button>
              )}
            </>
          ) : (
            <>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                Personal Profile
              </span>
              {openEditProfile && (
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Profile
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* 2. One "Recommended Next Step" Hero Card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/70 p-6 shadow-xs">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Recommended Next Step • {nextStep.eyebrow}
          </p>
          <h2 className="mt-1.5 text-lg font-bold text-slate-900 sm:text-xl">
            {nextStep.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{nextStep.description}</p>
        </div>

        <Link
          to={nextStep.to}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800"
        >
          {nextStep.cta}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* 3. 4 Simple Progress Stat Cards (Single Row) */}
      <section aria-label="Progress summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Target Career
          </p>
          <p className="mt-1.5 truncate text-base font-bold text-slate-900">
            {activeCareer || 'Not selected yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Roadmap Progress
          </p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="text-base font-bold text-slate-900">
              {roadmapProgress.percent}%
            </p>
            <span className="text-xs text-slate-600">
              {roadmapProgress.completed}/{roadmapProgress.total} milestones
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-700 transition-all"
              style={{ width: `${roadmapProgress.percent}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Projects &amp; Resume
          </p>
          <p className="mt-1.5 text-base font-bold text-slate-900">
            {projectsStats.completed} built •{' '}
            {resumeScore != null ? `${resumeScore}/100` : 'No audit yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Opportunities &amp; Jobs
          </p>
          <p className="mt-1.5 text-base font-bold text-slate-900">
            {opportunityStats.totalTracked} saved • {jobStats.tracked} tracked
          </p>
        </div>
      </section>

      {/* 4. Your CareerOS Journey (2x4 Grid) + Quick AI Bar */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Your CareerOS Journey
          </h2>
          <span className="text-xs font-medium text-slate-500">8 connected blocks</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CAREER_BLOCKS.map((block) => {
            const Icon = BLOCK_ICON_MAP[block.id];
            const isAgent = block.id === 'agent';

            return (
              <Link
                key={block.id}
                to={block.path}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-teal-700/50 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        isAgent
                          ? 'bg-indigo-50 text-indigo-600'
                          : 'bg-teal-50 text-teal-700'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="max-w-[140px] truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {getBlockPill(block.id)}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-teal-700">
                    {block.shortTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {block.shortSubtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <form
          onSubmit={handleQuickAgentSubmit}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:flex-nowrap"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Bot className="h-4 w-4" />
          </div>
          <label htmlFor="dashboard-quick-agent" className="sr-only">
            Ask Your AI Career Agent
          </label>
          <input
            id="dashboard-quick-agent"
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Ask Your AI Career Agent anything about your roadmap, projects, resume, or interviews..."
            className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <Send className="h-3.5 w-3.5" />
            Ask Agent
          </button>
        </form>
      </section>
    </div>
  );
}
