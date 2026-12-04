import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Briefcase,
  Calendar,
  Compass,
  ExternalLink,
  FolderGit2,
  MapPin,
  Pencil,
  RotateCcw,
  Send,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import heroCampusImg from '../assets/hero-campus.jpg';
import { useCareer } from '../context/CareerContext';
import { CAREER_BLOCKS } from '../data/careerBlocks';
import { BLOCK_ICON_MAP } from '../components/shared/BlockIcons';
import { ReadinessCard } from '../components/shared/ReadinessCard';
import { fetchLiveJobs } from '../services/apiClient';
import { formatPostedDate, validateHttpUrl } from '../utils/careerUtils';

export function DashboardPage() {
  const {
    careerOSState,
    profile,
    isOnboarded,
    isDemoMode,
    activeCareer,
    roadmapProgress,
    completedSkills,
    projectsStats,
    opportunityStats,
    jobStats,
    readiness,
    resetDemoData,
    startWithDemoProfile,
  } = useCareer();
  const { openEditProfile, openCreateProfile } = useOutletContext() || {};
  const [quickPrompt, setQuickPrompt] = useState('');
  const [livePreview, setLivePreview] = useState({
    loading: true,
    items: [],
    error: null,
    providerStatuses: [],
  });
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLivePreview((prev) => ({ ...prev, loading: true, error: null }));

    fetchLiveJobs({
      level: 'student',
      limit: 4,
      sort: 'relevant',
      targetRole: activeCareer || profile?.careerGoals || '',
      skills: completedSkills.slice(0, 8).join(','),
    })
      .then((data) => {
        if (!active) return;
        setLivePreview({
          loading: false,
          items: data?.items || [],
          error: null,
          providerStatuses: data?.providerStatuses || [],
        });
      })
      .catch((err) => {
        if (!active) return;
        setLivePreview({
          loading: false,
          items: [],
          error: err.message || 'Unable to load live opportunities right now.',
          providerStatuses: [],
        });
      });

    return () => {
      active = false;
    };
  }, [activeCareer, profile?.careerGoals]);

  const projects = careerOSState?.build?.projects || [];
  const customOpps = careerOSState?.opportunities?.customItems || [];
  const oppStatusById = careerOSState?.opportunities?.statusById || {};
  const totalResources =
    (careerOSState?.learn?.resources?.length || 0) +
    (careerOSState?.learn?.aiResources?.length || 0);
  const completedResources = careerOSState?.learn?.completedIds?.length || 0;
  const resumeScore = careerOSState?.identity?.lastAnalysis?.overallScore ?? null;
  const agentMessagesCount = careerOSState?.agent?.messages?.length || 0;

  const upcomingCustomOpps = customOpps
    .filter((item) => item.deadline)
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)))
    .slice(0, 3);

  const getBlockPill = (blockId) => {
    if (!isOnboarded) {
      return blockId === 'jobs'
        ? 'Live Feeds'
        : blockId === 'opportunities'
          ? 'Directories'
          : 'Open';
    }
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
        return `${projectsStats.completed} built`;
      case 'opportunities':
        return `${opportunityStats.totalTracked} tracked`;
      case 'identity':
        return resumeScore != null ? `ATS ${resumeScore}/100` : 'Ready to audit';
      case 'jobs':
        return `${jobStats.tracked} active`;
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
    <div className="space-y-8 animate-page-enter">
      {/* 1. Cinematic Hero Section */}
      <section
        aria-label="Welcome to CareerOS"
        className="relative overflow-hidden rounded-3xl border border-[#F1E5D5]/15 bg-[#171411] shadow-2xl"
      >
        <img
          src={heroCampusImg}
          alt="University campus plaza at golden hour sunset"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#171411]/95 via-[#171411]/82 to-[#30231C]/65"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171411] via-transparent to-[#171411]/30"
        />

        <div className="relative z-10 flex flex-col justify-between gap-8 px-6 py-12 sm:px-10 sm:py-16 lg:px-12 lg:py-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D99A52]/35 bg-[#30231C]/85 px-3.5 py-1 text-xs font-semibold text-[#D99A52] backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              CareerOS • AI-Powered Student Career Companion
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#F1E5D5] sm:text-5xl sm:leading-[1.08]">
              Your next chapter starts here.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#E3D5C3] sm:text-base">
              Discover high-fit career paths, build structured learning roadmaps,
              showcase real portfolio projects, and explore verified internships and
              remote roles—all connected in one focused workspace.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-xl bg-[#B85C38] px-6 py-3 text-sm font-semibold text-[#FFF8F0] shadow-lg shadow-black/30 transition hover:-translate-y-0.5 hover:bg-[#C96A44]"
              >
                Explore Opportunities
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/roadmap"
                className="inline-flex items-center gap-2 rounded-xl border border-[#F1E5D5]/25 bg-[#30231C]/85 px-6 py-3 text-sm font-semibold text-[#F1E5D5] transition hover:-translate-y-0.5 hover:border-[#D99A52]/60 hover:bg-[#3A2B22]"
              >
                Build My Career Roadmap
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F1E5D5]/10 pt-4 text-[11px] text-[#B6A695]">
            <span>
              8 connected modules • Local-first privacy • Live external opportunities
            </span>
            <span>Photo: Matias Senger (CC BY-SA 4.0)</span>
          </div>
        </div>
      </section>

      {/* 2. Personalized Welcome or First-Time Setup Section */}
      {isOnboarded && profile ? (
        <section className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl px-6 py-5 animate-card-enter">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D99A52]">
              Active Student Workspace
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#F1E5D5] sm:text-2xl">
              Welcome back, {profile.name}
            </h2>
            <p className="mt-1 text-sm text-[#B6A695]">
              {profile.degreeBranch} • {profile.academicYear} • {profile.college} •{' '}
              {profile.weeklyHours} hrs/week study pace
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isDemoMode ? (
              <>
                <span className="rounded-full border border-[#D99A52]/35 bg-[#3B2916]/80 px-3 py-1 text-xs font-semibold text-[#D99A52]">
                  Demo Mode
                </span>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#171411] px-3 py-1.5 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo
                </button>
                {openCreateProfile && (
                  <button
                    type="button"
                    onClick={openCreateProfile}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-3.5 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Create My Profile
                  </button>
                )}
              </>
            ) : (
              <>
                <span className="rounded-full border border-[#7CA978]/35 bg-[#2A3A28]/70 px-3 py-1 text-xs font-semibold text-[#9CC997]">
                  Personal Profile
                </span>
                {openEditProfile && (
                  <button
                    type="button"
                    onClick={openEditProfile}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#171411] px-3 py-1.5 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Profile
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      ) : (
        <section className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border-[#D99A52]/25 px-6 py-5 animate-card-enter">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D99A52]">
              Personalise Your Workspace
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#F1E5D5] sm:text-xl">
              No student profile saved yet
            </h2>
            <p className="mt-1 text-sm text-[#B6A695]">
              Add your degree, current skills, and career goals to unlock personalised
              AI roadmaps, skill-gap analysis, resume audits, and tailored readiness
              tracking—stored privately in your browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {openCreateProfile && (
              <button
                type="button"
                onClick={openCreateProfile}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
              >
                <UserPlus className="h-4 w-4" />
                Create My Profile
              </button>
            )}
            <button
              type="button"
              onClick={startWithDemoProfile}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#30231C] px-4 py-2.5 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40"
            >
              <Compass className="h-4 w-4 text-[#D99A52]" />
              Try Demo Profile
            </button>
          </div>
        </section>
      )}

      {/* 3. Progress Summary Cards (Real State Only) */}
      <section
        aria-label="Progress summary"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7D6E]">
            Active Career Goal
          </p>
          <p className="mt-1.5 truncate text-base font-bold text-[#F1E5D5]">
            {activeCareer || 'Not selected yet'}
          </p>
          <Link
            to="/discover"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#D99A52] hover:underline"
          >
            {activeCareer ? 'Change in Discover' : 'Choose in Discover'}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7D6E]">
            Roadmap Progress
          </p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="text-base font-bold text-[#F1E5D5]">
              {roadmapProgress.total > 0 ? `${roadmapProgress.percent}%` : 'Not started'}
            </p>
            <span className="text-xs text-[#B6A695]">
              {roadmapProgress.completed}/{roadmapProgress.total} milestones
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#171411]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#B85C38] to-[#D99A52] transition-all duration-500"
              style={{ width: `${roadmapProgress.percent}%` }}
            />
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7D6E]">
            Skills &amp; Portfolio
          </p>
          <p className="mt-1.5 text-base font-bold text-[#F1E5D5]">
            {completedSkills.length} skills • {projectsStats.completed} built
          </p>
          <p className="mt-2 text-xs text-[#B6A695]">
            {projectsStats.total > 0
              ? `${projectsStats.inProgress} in progress`
              : 'Add projects in Build & Showcase'}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7D6E]">
            Opportunities &amp; Jobs
          </p>
          <p className="mt-1.5 text-base font-bold text-[#F1E5D5]">
            {jobStats.tracked} active • {jobStats.saved} saved
          </p>
          <p className="mt-2 text-xs text-[#B6A695]">
            {opportunityStats.totalTracked} programmes tracked
          </p>
        </div>
      </section>

      {/* 4. Career Readiness Engine */}
      <ReadinessCard readiness={readiness} onCreateProfile={openCreateProfile} />

      {/* 5. Skills & Portfolio Highlights (Only Real Data or Honest Empty States) */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="surface-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#F1E5D5]">
              Skills Being Developed
            </h2>
            <Link
              to="/learn"
              className="text-xs font-semibold text-[#D99A52] hover:underline"
            >
              Open Learn &amp; Upskill
            </Link>
          </div>
          {completedSkills.length === 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-[#B6A695]">
              No skills recorded yet. Add your current skills in your profile or
              complete roadmap milestones and learning resources to track growth.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {completedSkills.slice(0, 14).map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg border border-[#D99A52]/25 bg-[#30231C] px-2.5 py-1 text-xs font-medium text-[#F1E5D5]"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#F1E5D5]">
              Portfolio Project Highlights
            </h2>
            <Link
              to="/build"
              className="text-xs font-semibold text-[#D99A52] hover:underline"
            >
              Open Build &amp; Showcase
            </Link>
          </div>
          {projects.length === 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#F1E5D5]/15 bg-[#171411]/60 p-4">
              <div className="flex items-center gap-2.5 text-xs text-[#B6A695]">
                <FolderGit2 className="h-4 w-4 text-[#D99A52]" />
                <span>No portfolio projects added yet.</span>
              </div>
              <Link
                to="/build"
                className="text-xs font-semibold text-[#D99A52] hover:underline"
              >
                Add or generate project →
              </Link>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {projects.slice(0, 2).map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#F1E5D5]">
                      {proj.title}
                    </p>
                    <span className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-2 py-0.5 text-[10px] font-semibold text-[#D99A52]">
                      {proj.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#B6A695]">
                    {proj.highlight || proj.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Live Internships & Jobs + Upcoming Opportunities */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="surface-card rounded-2xl p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#F1E5D5]">
                Live Student Internships &amp; Entry-Level Roles
              </h2>
              <p className="mt-0.5 text-xs text-[#B6A695]">
                Verified public postings from live career feeds (Adzuna India, Jobicy,
                Greenhouse, Lever, Ashby).
              </p>
            </div>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D99A52] hover:underline"
            >
              Browse All Live Roles
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {livePreview.loading && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-xl border border-[#F1E5D5]/10 p-4 skeleton-warm"
                />
              ))}
            </div>
          )}

          {!livePreview.loading && livePreview.error && (
            <div className="mt-4 rounded-xl border border-[#D96B52]/30 bg-[#3A1F1A]/60 p-4 text-xs text-[#F1E5D5]">
              {livePreview.error}
            </div>
          )}

          {!livePreview.loading && !livePreview.error && livePreview.items.length === 0 && (
            <div className="mt-4 rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/70 p-4 text-xs text-[#B6A695]">
              No live student roles matched right now. Open{' '}
              <Link to="/jobs" className="font-semibold text-[#D99A52] underline">
                Internships &amp; Jobs
              </Link>{' '}
              to adjust filters or inspect feed status.
            </div>
          )}

          {!livePreview.loading && livePreview.items.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {livePreview.items.map((job) => {
                const safeApplyUrl = validateHttpUrl(job.applyUrl);
                return (
                  <article
                    key={job.id}
                    className="surface-card-hover flex flex-col justify-between rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/85 p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="rounded-md bg-[#30231C] px-2 py-0.5 text-[10px] font-semibold text-[#D99A52]">
                          {job.sourceName}
                        </span>
                        <span className="text-[11px] text-[#8C7D6E]">
                          {formatPostedDate(job.postedAt)}
                        </span>
                      </div>
                      <h3 className="mt-2 line-clamp-1 text-sm font-bold text-[#F1E5D5]">
                        {job.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-[#B6A695]">
                        {job.company}
                      </p>
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#8C7D6E]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {job.location}
                          {job.workMode !== 'Not specified' ? ` • ${job.workMode}` : ''}
                        </span>
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F1E5D5]/10 pt-2.5">
                      <Link
                        to="/jobs"
                        state={{ inspectJobId: job.id, inspectJob: job }}
                        className="text-xs font-semibold text-[#D99A52] hover:underline"
                      >
                        Inspect Details
                      </Link>
                      {safeApplyUrl.valid && safeApplyUrl.value && (
                        <a
                          href={safeApplyUrl.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#F1E5D5] hover:text-[#D99A52]"
                        >
                          Apply
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="surface-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#F1E5D5]">
                Opportunities &amp; Deadlines
              </h2>
              <Link
                to="/opportunities"
                className="text-xs font-semibold text-[#D99A52] hover:underline"
              >
                Open
              </Link>
            </div>
            <p className="mt-1 text-xs text-[#B6A695]">
              Your logged deadlines plus verified official platforms (MLH, GSoC,
              Devpost, Unstop, Kaggle).
            </p>

            {upcomingCustomOpps.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {upcomingCustomOpps.map((opp) => (
                  <li
                    key={opp.id}
                    className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/80 p-3 text-xs"
                  >
                    <p className="font-semibold text-[#F1E5D5]">{opp.title}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[#D99A52]">
                      <Calendar className="h-3 w-3" />
                      {opp.deadline} • {oppStatusById[opp.id] || 'Saved'}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-[#F1E5D5]/15 bg-[#171411]/60 p-4 text-xs text-[#B6A695]">
                No custom event deadlines logged yet. Add hackathons or scholarships you
                are targeting, or browse official platforms.
              </div>
            )}
          </div>

          <Link
            to="/opportunities"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#30231C] px-4 py-2.5 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40"
          >
            <Briefcase className="h-3.5 w-3.5 text-[#D99A52]" />
            Explore Official Platforms
          </Link>
        </div>
      </section>

      {/* 7. Quick Access to All 8 CareerOS Modules + Quick AI Bar */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#F1E5D5]">
            All 8 Connected CareerOS Modules
          </h2>
          <span className="text-xs font-medium text-[#B6A695]">
            Unified student workspace
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CAREER_BLOCKS.map((block, idx) => {
            const Icon = BLOCK_ICON_MAP[block.id];
            const isAgent = block.id === 'agent';

            return (
              <Link
                key={block.id}
                to={block.path}
                style={{ animationDelay: `${idx * 40}ms` }}
                className="surface-card surface-card-hover group flex flex-col justify-between rounded-2xl p-4 animate-card-enter"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        isAgent
                          ? 'bg-[#B85C38]/20 text-[#D99A52] ring-1 ring-[#B85C38]/40'
                          : 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#F1E5D5]/10'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="max-w-[140px] truncate rounded-full border border-[#F1E5D5]/10 bg-[#171411] px-2.5 py-0.5 text-[11px] font-semibold text-[#B6A695]">
                      {getBlockPill(block.id)}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-[#F1E5D5] group-hover:text-[#D99A52]">
                    {block.shortTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#B6A695]">
                    {block.shortSubtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <form
          onSubmit={handleQuickAgentSubmit}
          className="surface-card flex flex-wrap items-center gap-3 rounded-2xl p-3 sm:flex-nowrap"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B85C38]/20 text-[#D99A52]">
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
            placeholder="Ask Your AI Career Agent anything about your roadmap, projects, resume, or live jobs..."
            className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-sm text-[#F1E5D5] placeholder:text-[#8C7D6E] outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
          >
            <Send className="h-3.5 w-3.5" />
            Ask Agent
          </button>
        </form>
      </section>
    </div>
  );
}
