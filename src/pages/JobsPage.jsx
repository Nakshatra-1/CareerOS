import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Copy,
  ExternalLink,
  Info,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import { ProfileRequiredState } from '../components/shared/ProfileRequiredState';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/shared/StateFeedback';
import {
  buildProfileCacheKey,
  fetchLiveJobDetail,
  fetchLiveJobs,
  postAiEndpoint,
} from '../services/apiClient';
import {
  copyTextToClipboard,
  formatPostedDate,
  validateDateInput,
  validateHttpUrl,
} from '../utils/careerUtils';

const STATUS_OPTIONS = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'];
const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

const EMPTY_JOB_FORM = {
  company: '',
  role: '',
  url: '',
  location: '',
  deadline: '',
  type: 'Internship',
  status: 'Saved',
  notes: '',
};

export function JobsPage() {
  const {
    profile,
    careerOSState,
    activeCareer,
    completedSkills,
    roadmapProgress,
    projectsStats,
    updateJobStatus,
    addCustomJob,
    updateCustomJob,
    deleteCustomJob,
    saveExternalJobToTracker,
    setInterviewPrepResult,
    setRoleFitResult,
  } = useCareer();
  const { openCreateProfile } = useOutletContext() || {};
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('discover');
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Live jobs search & filter state
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [workModeFilter, setWorkModeFilter] = useState('all');
  const [employmentFilter, setEmploymentFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('student');
  const [domainFilter, setDomainFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [sortBy, setSortBy] = useState('relevant');
  const [page, setPage] = useState(1);

  const [liveState, setLiveState] = useState({
    loading: true,
    error: null,
    items: [],
    totalCount: 0,
    totalPages: 1,
    providerStatuses: [],
    fetchedAt: null,
  });

  // Live job detail modal
  const [selectedLiveJob, setSelectedLiveJob] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  // Add/Edit real application modal
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);
  const [jobFormError, setJobFormError] = useState('');

  // Role Fit Analyzer state
  const [selectedFitJobId, setSelectedFitJobId] = useState('custom');
  const [jobDescriptionInput, setJobDescriptionInput] = useState('');
  const [customFitCompany, setCustomFitCompany] = useState('');
  const [customFitRole, setCustomFitRole] = useState('');
  const [fitLoading, setFitLoading] = useState(false);
  const [fitError, setFitError] = useState(null);
  const [copiedCoverNote, setCopiedCoverNote] = useState(false);

  const listings = careerOSState?.jobs?.listings || [];
  const interviewPrep = careerOSState?.jobs?.interviewPrep || null;
  const roleFitsById = careerOSState?.jobs?.roleFitsById || {};
  const projects = careerOSState?.build?.projects || [];
  const targetRole = activeCareer || profile?.careerGoals || '';

  const loadLiveJobs = useCallback(async () => {
    setLiveState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchLiveJobs({
        q: appliedQuery,
        location: locationFilter,
        workMode: workModeFilter,
        employmentType: employmentFilter,
        level: levelFilter,
        domain: domainFilter,
        source: sourceFilter,
        sort: sortBy,
        page,
        limit: 12,
        skills: completedSkills.slice(0, 10).join(','),
        targetRole,
      });
      setLiveState({
        loading: false,
        error: null,
        items: data.items || [],
        totalCount: data.totalCount || 0,
        totalPages: data.totalPages || 1,
        providerStatuses: data.providerStatuses || [],
        fetchedAt: data.fetchedAt || null,
      });
    } catch (err) {
      setLiveState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Unable to load live job listings right now.',
      }));
    }
  }, [
    appliedQuery,
    locationFilter,
    workModeFilter,
    employmentFilter,
    levelFilter,
    domainFilter,
    sourceFilter,
    sortBy,
    page,
    targetRole,
  ]);

  useEffect(() => {
    loadLiveJobs();
  }, [loadLiveJobs]);

  const openLiveJobDetail = useCallback(async (job) => {
    setSelectedLiveJob(job);
    setDetailError(null);

    if (job?.detailLookup?.provider === 'greenhouse' && !job.description) {
      setDetailLoading(true);
      try {
        const detail = await fetchLiveJobDetail({
          provider: job.detailLookup.provider,
          board: job.detailLookup.board,
          id: job.detailLookup.jobId,
        });
        setSelectedLiveJob((curr) =>
          curr && curr.id === job.id
            ? {
                ...curr,
                description: detail.description || curr.summary,
                deadline: detail.deadline || curr.deadline,
                postedAt: detail.postedAt || curr.postedAt,
              }
            : curr
        );
      } catch (err) {
        setDetailError(err.message || 'Unable to fetch full description from Greenhouse.');
      } finally {
        setDetailLoading(false);
      }
    }
  }, []);

  // Support inspecting a live job passed from Dashboard
  useEffect(() => {
    const incoming = location.state?.inspectJob;
    if (incoming) {
      navigate('/jobs', { replace: true, state: null });
      openLiveJobDetail(incoming);
    }
  }, [location.state, navigate, openLiveJobDetail]);

  useEffect(() => {
    if (!jobModalOpen && !selectedLiveJob) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (jobModalOpen) setJobModalOpen(false);
        if (selectedLiveJob) setSelectedLiveJob(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jobModalOpen, selectedLiveJob]);

  const currentCacheKey = profile
    ? buildProfileCacheKey(profile, `interview:${targetRole}:${completedSkills.join(',')}`)
    : '';
  const isCacheFresh =
    careerOSState?.jobs?.cacheKey === currentCacheKey && Boolean(interviewPrep);

  const readinessChecklist = [
    { label: 'Student profile created', done: Boolean(profile) },
    { label: 'Active target career chosen', done: Boolean(activeCareer) },
    { label: 'Started career roadmap milestones', done: roadmapProgress.completed > 0 },
    { label: 'At least 1 portfolio project tracked', done: projectsStats.total > 0 },
    {
      label: 'Resume drafted or analyzed in Professional Identity',
      done:
        Boolean(careerOSState?.identity?.lastAnalysis) ||
        (careerOSState?.identity?.resumeText || '').trim().length >= 40,
    },
  ];

  const isExternalJobSaved = (liveJob) =>
    listings.some(
      (item) =>
        (item.externalId && item.externalId === liveJob.id) ||
        (item.url && item.url === liveJob.applyUrl)
    );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedQuery('');
    setLocationFilter('');
    setWorkModeFilter('all');
    setEmploymentFilter('all');
    setLevelFilter('all');
    setDomainFilter('all');
    setSourceFilter('all');
    setSortBy('relevant');
    setPage(1);
  };

  const openAddJobModal = () => {
    if (!profile) {
      openCreateProfile?.();
      return;
    }
    setEditingJobId(null);
    setJobForm(EMPTY_JOB_FORM);
    setJobFormError('');
    setJobModalOpen(true);
  };

  const openEditJobModal = (job) => {
    setEditingJobId(job.id);
    setJobForm({
      company: job.company || '',
      role: job.role || '',
      url: job.url || '',
      location: job.location || '',
      deadline: job.deadline || '',
      type: job.type || 'Internship',
      status: job.status || 'Saved',
      notes: job.notes || '',
    });
    setJobFormError('');
    setJobModalOpen(true);
  };

  const handleSaveJob = (e) => {
    e.preventDefault();
    const company = jobForm.company.trim();
    const role = jobForm.role.trim();
    const locationText = jobForm.location.trim();

    if (!company || !role) {
      setJobFormError('Please provide both company name and role title.');
      return;
    }

    const urlCheck = validateHttpUrl(jobForm.url, { required: false });
    if (!urlCheck.valid) {
      setJobFormError(urlCheck.error);
      return;
    }

    const dateCheck = validateDateInput(jobForm.deadline, { required: false });
    if (!dateCheck.valid) {
      setJobFormError(dateCheck.error);
      return;
    }

    const payload = {
      company,
      role,
      url: urlCheck.value,
      location: locationText || 'Not specified',
      deadline: dateCheck.value,
      type: jobForm.type,
      status: jobForm.status,
      notes: jobForm.notes.trim(),
    };

    if (editingJobId) {
      updateCustomJob(editingJobId, payload);
    } else {
      addCustomJob(payload);
    }

    setJobFormError('');
    setJobModalOpen(false);
  };

  const handleSelectFitTarget = (jobId) => {
    setSelectedFitJobId(jobId);
    setFitError(null);
    const saved = roleFitsById[jobId];
    if (saved?.jobDescription) {
      setJobDescriptionInput(saved.jobDescription);
    } else if (jobId !== 'custom') {
      setJobDescriptionInput('');
    }
  };

  const openFitAnalyzerForTrackedJob = (job) => {
    handleSelectFitTarget(job.id);
    setActiveTab('fit');
  };

  const openFitAnalyzerForLiveJob = (liveJob) => {
    setSelectedFitJobId('custom');
    setCustomFitCompany(liveJob.company || '');
    setCustomFitRole(liveJob.title || '');
    setJobDescriptionInput(liveJob.description || liveJob.summary || '');
    setFitError(null);
    setSelectedLiveJob(null);
    setActiveTab('fit');
  };

  const selectedJobObj =
    selectedFitJobId !== 'custom'
      ? listings.find((j) => j.id === selectedFitJobId) || null
      : null;

  const activeFitEntry = roleFitsById[selectedFitJobId] || null;

  const handleRunRoleFit = async (forceRefresh = false) => {
    if (!profile) {
      setFitError('Please create or select a student profile first so AI Role Fit can compare your skills.');
      return;
    }
    const trimmedJd = jobDescriptionInput.trim();
    if (trimmedJd.length < 30) {
      setFitError(
        'Please paste at least 30 characters of a job description to analyze fit.'
      );
      return;
    }

    const jobMeta = selectedJobObj
      ? {
          company: selectedJobObj.company,
          role: selectedJobObj.role,
          location: selectedJobObj.location,
          deadline: selectedJobObj.deadline || '',
        }
      : {
          company: customFitCompany.trim(),
          role: customFitRole.trim() || targetRole,
          location: '',
        };

    const cacheKey = buildProfileCacheKey(
      profile,
      `role-fit:${selectedFitJobId}:${jobMeta.company}:${jobMeta.role}:${trimmedJd}:${completedSkills.join(',')}`
    );

    if (
      !forceRefresh &&
      activeFitEntry?.data &&
      activeFitEntry.cacheKey === cacheKey
    ) {
      return;
    }

    setFitLoading(true);
    setFitError(null);
    setCopiedCoverNote(false);
    try {
      const result = await postAiEndpoint('/api/ai/role-fit', {
        profile,
        job: jobMeta,
        jobDescription: trimmedJd,
        completedSkills,
        projects,
        forceRefresh,
      });
      setRoleFitResult(selectedFitJobId, result.data, trimmedJd, cacheKey);
    } catch (err) {
      setFitError(err.message || 'Unable to analyze role fit right now.');
    } finally {
      setFitLoading(false);
    }
  };

  const handleCopyCoverNote = async () => {
    const note = activeFitEntry?.data?.coverNote;
    if (!note) return;
    const ok = await copyTextToClipboard(note);
    if (ok) {
      setCopiedCoverNote(true);
      setTimeout(() => setCopiedCoverNote(false), 2000);
    }
  };

  const handleGenerateInterviewPrep = async (forceRefresh = false) => {
    if (!profile) {
      setError('Create a student profile first to generate personalised interview questions.');
      return;
    }
    if (!forceRefresh && isCacheFresh) return;
    setLoading(true);
    setError(null);
    try {
      const result = await postAiEndpoint('/api/ai/interview', {
        profile,
        targetRole,
        completedSkills,
        forceRefresh,
      });
      setInterviewPrepResult(result.data, currentCacheKey);
    } catch (err) {
      setError(err.message || 'Unable to generate interview prep questions.');
    } finally {
      setLoading(false);
    }
  };

  const unconfiguredAdzuna = liveState.providerStatuses.find(
    (s) => s.id === 'adzuna_in' && !s.configured
  );

  return (
    <div className="space-y-6 animate-page-enter">
      <BlockPageHeader
        blockId="jobs"
        action={
          activeTab === 'prep' ? (
            <button
              type="button"
              onClick={() => handleGenerateInterviewPrep(Boolean(interviewPrep))}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {interviewPrep ? 'Refresh Interview Prep' : 'Generate Interview Prep'}
            </button>
          ) : (
            <button
              type="button"
              onClick={openAddJobModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Application
            </button>
          )
        }
      />

      {/* Tabs */}
      <div
        role="tablist"
        className="flex flex-wrap gap-2 border-b border-[#F1E5D5]/10 pb-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'discover'}
          onClick={() => setActiveTab('discover')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'discover'
              ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
              : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
          }`}
        >
          Discover Live Roles
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'roles'}
          onClick={() => setActiveTab('roles')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'roles'
              ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
              : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
          }`}
        >
          My Applications ({listings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fit'}
          onClick={() => setActiveTab('fit')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'fit'
              ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
              : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
          }`}
        >
          AI Role Fit &amp; Cover Note
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'prep'}
          onClick={() => setActiveTab('prep')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'prep'
              ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
              : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
          }`}
        >
          Readiness &amp; Interview Prep
        </button>
      </div>

      {/* Tab 1: Live Real Internships & Jobs Discovery */}
      {activeTab === 'discover' && (
        <div className="space-y-5">
          {/* Provider Transparency Strip */}
          {liveState.providerStatuses.length > 0 && (
            <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#B6A695]">Live Sources:</span>
                {liveState.providerStatuses.map((src) => (
                  <span
                    key={src.id}
                    title={src.message}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      src.ok
                        ? 'border-[#7CA978]/35 bg-[#2A3A28]/70 text-[#9CC997]'
                        : !src.configured
                          ? 'border-[#D99A52]/35 bg-[#3B2916]/70 text-[#D99A52]'
                          : 'border-[#D96B52]/35 bg-[#3A1F1A]/70 text-[#F1A391]'
                    }`}
                  >
                    {src.name}
                    {src.ok ? ` (${src.count})` : !src.configured ? ' (Not configured)' : ' (Unavailable)'}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={loadLiveJobs}
                disabled={liveState.loading}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#D99A52] hover:underline disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${liveState.loading ? 'animate-spin' : ''}`}
                />
                Refresh Feeds
              </button>
            </div>
          )}

          {unconfiguredAdzuna && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#D99A52]/30 bg-[#3B2916]/60 p-3.5 text-xs text-[#EEDCC5]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D99A52]" />
              <p>
                <strong>Adzuna India feed not configured:</strong> Set{' '}
                <code className="rounded bg-[#171411] px-1 py-0.5 text-[#D99A52]">
                  ADZUNA_APP_ID
                </code>{' '}
                and{' '}
                <code className="rounded bg-[#171411] px-1 py-0.5 text-[#D99A52]">
                  ADZUNA_APP_KEY
                </code>{' '}
                on the Express server to include live India listings from Adzuna. Live
                verified feeds from Jobicy and public company ATS boards continue to
                display below.
              </p>
            </div>
          )}

          {/* Search & Filters */}
          <section className="surface-card space-y-3 rounded-2xl p-5">
            <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7D6E]" />
                <label htmlFor="live-job-search" className="sr-only">
                  Search role, company, or keyword
                </label>
                <input
                  id="live-job-search"
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search role, company, or skill (e.g., React, Python, Intern, Data)..."
                  className="warm-input w-full rounded-xl py-2.5 pl-9 pr-3 text-sm"
                />
              </div>

              <div className="w-full sm:w-44">
                <label htmlFor="live-job-location" className="sr-only">
                  Filter by location
                </label>
                <input
                  id="live-job-location"
                  type="text"
                  value={locationFilter}
                  onChange={(e) => {
                    setLocationFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Location (e.g., India)"
                  className="warm-input w-full rounded-xl px-3 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-[#B85C38] px-5 py-2.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
              >
                Search
              </button>
            </form>

            {/* Quick Student Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setLevelFilter((prev) => (prev === 'student' ? 'all' : 'student'));
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  levelFilter === 'student'
                    ? 'bg-[#B85C38] text-[#FFF8F0]'
                    : 'border border-[#F1E5D5]/15 bg-[#171411] text-[#B6A695] hover:text-[#F1E5D5]'
                }`}
              >
                Internships &amp; Entry-Level
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocationFilter((prev) => (prev === 'India' ? '' : 'India'));
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  locationFilter.toLowerCase() === 'india'
                    ? 'bg-[#D99A52] text-[#171411]'
                    : 'border border-[#F1E5D5]/15 bg-[#171411] text-[#B6A695] hover:text-[#F1E5D5]'
                }`}
              >
                India Roles
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkModeFilter((prev) => (prev === 'Remote' ? 'all' : 'Remote'));
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  workModeFilter === 'Remote'
                    ? 'bg-[#D99A52] text-[#171411]'
                    : 'border border-[#F1E5D5]/15 bg-[#171411] text-[#B6A695] hover:text-[#F1E5D5]'
                }`}
              >
                Remote
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                className="ml-auto text-xs font-medium text-[#B6A695] hover:text-[#D99A52]"
              >
                Reset Filters
              </button>
            </div>

            {/* Granular Filter Selects */}
            <div className="grid gap-2.5 border-t border-[#F1E5D5]/10 pt-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label
                  htmlFor="filter-workmode"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C7D6E]"
                >
                  Work Mode
                </label>
                <select
                  id="filter-workmode"
                  value={workModeFilter}
                  onChange={(e) => {
                    setWorkModeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="warm-input mt-1 w-full rounded-xl px-2.5 py-2 text-xs"
                >
                  <option value="all">All Work Modes</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-type"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C7D6E]"
                >
                  Role Type
                </label>
                <select
                  id="filter-type"
                  value={employmentFilter}
                  onChange={(e) => {
                    setEmploymentFilter(e.target.value);
                    setPage(1);
                  }}
                  className="warm-input mt-1 w-full rounded-xl px-2.5 py-2 text-xs"
                >
                  <option value="all">All Types</option>
                  <option value="Internship">Internship</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-domain"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C7D6E]"
                >
                  Domain
                </label>
                <select
                  id="filter-domain"
                  value={domainFilter}
                  onChange={(e) => {
                    setDomainFilter(e.target.value);
                    setPage(1);
                  }}
                  className="warm-input mt-1 w-full rounded-xl px-2.5 py-2 text-xs"
                >
                  <option value="all">All Domains</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Data & AI">Data &amp; AI</option>
                  <option value="Cloud & Security">Cloud &amp; Security</option>
                  <option value="Product & Design">Product &amp; Design</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-source"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C7D6E]"
                >
                  Source Feed
                </label>
                <select
                  id="filter-source"
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(e.target.value);
                    setPage(1);
                  }}
                  className="warm-input mt-1 w-full rounded-xl px-2.5 py-2 text-xs"
                >
                  <option value="all">All Live Sources</option>
                  <option value="adzuna_in">Adzuna India</option>
                  <option value="jobicy">Jobicy Remote</option>
                  <option value="greenhouse">Greenhouse Boards</option>
                  <option value="lever">Lever Boards</option>
                  <option value="ashby">Ashby Boards</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-sort"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C7D6E]"
                >
                  Sort By
                </label>
                <select
                  id="filter-sort"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  className="warm-input mt-1 w-full rounded-xl px-2.5 py-2 text-xs"
                >
                  <option value="relevant">Student Relevance</option>
                  <option value="newest">Newest Posted</option>
                </select>
              </div>
            </div>
          </section>

          {/* Skeletons / Error / Empty / Results */}
          {liveState.loading && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-52 rounded-2xl border border-[#F1E5D5]/10 p-5 skeleton-warm"
                />
              ))}
            </div>
          )}

          {!liveState.loading && liveState.error && (
            <ErrorState
              title="Could not fetch live opportunities"
              message={liveState.error}
              onRetry={loadLiveJobs}
            />
          )}

          {!liveState.loading && !liveState.error && liveState.items.length === 0 && (
            <EmptyState
              icon={Search}
              title="No matching live listings found"
              description="Try clearing a filter, switching from Internships & Entry-Level to All Levels, or searching a broader keyword."
              action={
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                >
                  Show All Live Roles
                </button>
              }
            />
          )}

          {!liveState.loading && !liveState.error && liveState.items.length > 0 && (
            <>
              <div className="flex items-center justify-between text-xs text-[#B6A695]">
                <span>
                  Showing <strong className="text-[#F1E5D5]">{liveState.items.length}</strong> of{' '}
                  <strong className="text-[#F1E5D5]">{liveState.totalCount}</strong> verified
                  listings
                </span>
                <span>
                  Page {page} of {liveState.totalPages}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {liveState.items.map((job, idx) => {
                  const saved = isExternalJobSaved(job);
                  const safeApply = validateHttpUrl(job.applyUrl);

                  return (
                    <article
                      key={job.id}
                      style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
                      className="surface-card surface-card-hover flex flex-col justify-between rounded-2xl p-5 animate-card-enter"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-2.5 py-0.5 text-[10px] font-semibold text-[#D99A52]">
                            {job.sourceName}
                          </span>
                          <span className="text-[11px] text-[#8C7D6E]">
                            {formatPostedDate(job.postedAt)}
                          </span>
                        </div>

                        <h2 className="mt-3 text-base font-bold leading-snug text-[#F1E5D5]">
                          {job.title}
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#D99A52]">
                          <Building2 className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{job.company}</span>
                        </p>

                        <div className="mt-3 space-y-1 text-xs text-[#B6A695]">
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8C7D6E]" />
                            <span className="truncate">{job.location}</span>
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {job.workMode !== 'Not specified' && (
                              <span className="rounded-md border border-[#F1E5D5]/10 bg-[#171411] px-2 py-0.5 text-[11px]">
                                {job.workMode}
                              </span>
                            )}
                            {job.employmentType !== 'Not specified' && (
                              <span className="rounded-md border border-[#F1E5D5]/10 bg-[#171411] px-2 py-0.5 text-[11px]">
                                {job.employmentType}
                              </span>
                            )}
                            {job.salary !== 'Not specified' && (
                              <span className="rounded-md border border-[#7CA978]/30 bg-[#2A3A28]/60 px-2 py-0.5 text-[11px] text-[#9CC997]">
                                {job.salary}
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#B6A695]">
                          {job.summary}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1E5D5]/10 pt-3">
                        <button
                          type="button"
                          onClick={() => openLiveJobDetail(job)}
                          className="text-xs font-semibold text-[#D99A52] hover:underline"
                        >
                          View Details
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!profile) {
                                openCreateProfile?.();
                                return;
                              }
                              saveExternalJobToTracker(job, 'Saved');
                            }}
                            aria-label={saved ? `Saved ${job.title}` : `Save ${job.title}`}
                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                              saved
                                ? 'border border-[#7CA978]/40 bg-[#2A3A28]/70 text-[#9CC997]'
                                : 'border border-[#F1E5D5]/15 bg-[#171411] text-[#F1E5D5] hover:border-[#D99A52]/40'
                            }`}
                          >
                            {saved ? (
                              <>
                                <BookmarkCheck className="h-3.5 w-3.5" />
                                Saved
                              </>
                            ) : (
                              <>
                                <Bookmark className="h-3.5 w-3.5" />
                                Save
                              </>
                            )}
                          </button>

                          {safeApply.valid && safeApply.value && (
                            <a
                              href={safeApply.value}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-[#B85C38] px-3 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                            >
                              Apply
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Pagination */}
              {liveState.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#F1E5D5]/15 bg-[#221A15] px-3.5 py-2 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <span className="text-xs font-medium text-[#B6A695]">
                    Page {page} of {liveState.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= liveState.totalPages}
                    onClick={() => setPage((p) => Math.min(liveState.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#F1E5D5]/15 bg-[#221A15] px-3.5 py-2 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 2: My Saved & Tracked Applications (Real User Entries Only) */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          {!profile ? (
            <ProfileRequiredState
              title="Create a profile to save and track applications"
              description="Your saved roles, application statuses, and notes stay stored locally in your browser."
            />
          ) : listings.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved or tracked applications yet"
              description="Save real listings from Discover Live Roles or add an external internship/job application manually."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('discover')}
                    className="rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                  >
                    Browse Live Roles
                  </button>
                  <button
                    type="button"
                    onClick={openAddJobModal}
                    className="rounded-xl border border-[#F1E5D5]/15 bg-[#30231C] px-4 py-2 text-xs font-semibold text-[#F1E5D5] hover:border-[#D99A52]/40"
                  >
                    Add Application Manually
                  </button>
                </div>
              }
            />
          ) : (
            <div className="space-y-3">
              {listings.map((job) => {
                const safeUrl = validateHttpUrl(job.url || '');
                return (
                  <article
                    key={job.id}
                    className="surface-card flex flex-wrap items-start justify-between gap-4 rounded-2xl p-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-[#F1E5D5]">
                          {job.role}
                        </h2>
                        {job.type && (
                          <span className="rounded-full border border-[#F1E5D5]/10 bg-[#171411] px-2.5 py-0.5 text-xs font-medium text-[#B6A695]">
                            {job.type}
                          </span>
                        )}
                        <span className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-2.5 py-0.5 text-[11px] font-semibold text-[#D99A52]">
                          {job.sourceName || 'Personal Tracker'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#B6A695]">
                        {job.company} • {job.location}
                        {job.deadline ? ` • Deadline: ${job.deadline}` : ''}
                      </p>
                      {job.notes && (
                        <p className="mt-1.5 text-xs text-[#8C7D6E]">{job.notes}</p>
                      )}
                      {safeUrl.valid && safeUrl.value && (
                        <a
                          href={safeUrl.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#D99A52] hover:underline"
                        >
                          Original Application Link
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openFitAnalyzerForTrackedJob(job)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#D99A52]/30 bg-[#30231C] px-3 py-1.5 text-xs font-semibold text-[#D99A52] transition hover:bg-[#3A2B22]"
                      >
                        <Target className="h-3.5 w-3.5" />
                        Check Fit
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditJobModal(job)}
                        aria-label={`Edit ${job.role} at ${job.company}`}
                        className="rounded-lg border border-[#F1E5D5]/15 p-1.5 text-[#B6A695] transition hover:bg-[#30231C] hover:text-[#F1E5D5]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCustomJob(job.id)}
                        aria-label={`Delete ${job.role} at ${job.company}`}
                        className="rounded-lg border border-[#F1E5D5]/15 p-1.5 text-[#B6A695] transition hover:border-[#D96B52]/40 hover:bg-[#3A1F1A] hover:text-[#F1A391]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor={`job-status-${job.id}`}
                          className="text-xs font-semibold text-[#8C7D6E]"
                        >
                          Status:
                        </label>
                        <select
                          id={`job-status-${job.id}`}
                          value={job.status}
                          onChange={(e) => updateJobStatus(job.id, e.target.value)}
                          className="warm-input rounded-xl px-3 py-1.5 text-xs font-semibold"
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: AI Role Fit Analyzer & Tailored Cover Note */}
      {activeTab === 'fit' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="surface-card space-y-4 rounded-2xl p-6 lg:col-span-5">
            <div>
              <h2 className="text-base font-bold text-[#F1E5D5]">
                AI Role Fit Analyzer
              </h2>
              <p className="mt-1 text-xs text-[#B6A695]">
                Compare your actual skills and portfolio projects against any job
                description, spot missing skills, and draft a tailored cover note.
              </p>
            </div>

            <div>
              <label
                htmlFor="fit-target-select"
                className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
              >
                Saved Application (Optional)
              </label>
              <select
                id="fit-target-select"
                value={selectedFitJobId}
                onChange={(e) => handleSelectFitTarget(e.target.value)}
                className="warm-input mt-1.5 w-full rounded-xl px-3 py-2 text-sm"
              >
                <option value="custom">Custom / Selected Live Role</option>
                {listings.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.role} — {job.company}
                  </option>
                ))}
              </select>
            </div>

            {selectedFitJobId === 'custom' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fit-custom-company"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Company
                  </label>
                  <input
                    id="fit-custom-company"
                    type="text"
                    value={customFitCompany}
                    onChange={(e) => setCustomFitCompany(e.target.value)}
                    placeholder="e.g., Databricks"
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fit-custom-role"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Role Title
                  </label>
                  <input
                    id="fit-custom-role"
                    type="text"
                    value={customFitRole}
                    onChange={(e) => setCustomFitRole(e.target.value)}
                    placeholder={targetRole || 'Software Engineer Intern'}
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="fit-jd-input"
                className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
              >
                Job Description *
              </label>
              <textarea
                id="fit-jd-input"
                rows={8}
                value={jobDescriptionInput}
                onChange={(e) => setJobDescriptionInput(e.target.value)}
                placeholder="Paste responsibilities, required skills, and qualifications from the job posting..."
                className="warm-input mt-1.5 w-full rounded-xl p-3 text-sm"
              />
              <p className="mt-1 text-xs text-[#8C7D6E]">
                {jobDescriptionInput.trim().length} characters entered (min 30)
              </p>
            </div>

            <button
              type="button"
              disabled={fitLoading}
              onClick={() => handleRunRoleFit(Boolean(activeFitEntry?.data))}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44] disabled:opacity-50"
            >
              {activeFitEntry?.data ? (
                <>
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${fitLoading ? 'animate-spin' : ''}`}
                  />
                  Re-analyze Fit
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze Fit &amp; Draft Cover Note
                </>
              )}
            </button>
          </section>

          <section className="space-y-4 lg:col-span-7">
            {fitError && (
              <ErrorState
                title="Could not analyze role fit"
                message={fitError}
                onRetry={() => handleRunRoleFit(true)}
              />
            )}

            {fitLoading && (
              <LoadingState message="Comparing your profile & projects against the job description with Groq AI..." />
            )}

            {!fitLoading && !fitError && !activeFitEntry?.data && (
              <EmptyState
                icon={Target}
                title="Compare your profile to a real job description"
                description="Inspect any live listing and click Analyze AI Fit, or paste a job description on the left to get strengths, gaps, resume tweaks, and a tailored cover note."
              />
            )}

            {!fitLoading && activeFitEntry?.data && (
              <div className="space-y-4">
                <div className="surface-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#8C7D6E]">
                        AI Fit Assessment (Advisory)
                      </p>
                      <h3 className="mt-1 text-base font-bold text-[#F1E5D5]">
                        {selectedJobObj
                          ? `${selectedJobObj.role} at ${selectedJobObj.company}`
                          : `${customFitRole.trim() || targetRole || 'Target Role'}${
                              customFitCompany.trim() ? ` at ${customFitCompany.trim()}` : ''
                            }`}
                      </h3>
                    </div>
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#D99A52]/40 bg-[#30231C] text-lg font-extrabold text-[#D99A52]">
                      {activeFitEntry.data.fitScore}%
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm text-[#B6A695]">
                    {activeFitEntry.data.fitSummary}
                  </p>
                  <p className="mt-2 text-[11px] text-[#8C7D6E]">
                    Note: AI role-fit estimates highlight strengths and gaps from your
                    saved profile and do not guarantee shortlisting or selection.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="surface-card rounded-2xl p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#8EC089]">
                      <CheckCircle2 className="h-4 w-4" />
                      Matching Strengths
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#F1E5D5]">
                      {activeFitEntry.data.matchingStrengths?.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="surface-card rounded-2xl p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#D99A52]">
                      <AlertTriangle className="h-4 w-4" />
                      Missing / Gaps to Address
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#F1E5D5]">
                      {activeFitEntry.data.missingGaps?.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {activeFitEntry.data.resumeTweaks?.length > 0 && (
                  <div className="surface-card rounded-2xl p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-[#B6A695]">
                      Quick Resume Tailoring Tips
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#F1E5D5]">
                      {activeFitEntry.data.resumeTweaks.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="surface-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#F1E5D5]">
                      Tailored Cover Note / Recruiter Outreach
                    </h4>
                    <button
                      type="button"
                      onClick={handleCopyCoverNote}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#F1E5D5]/15 bg-[#171411] px-2.5 py-1 text-xs font-semibold text-[#F1E5D5] hover:border-[#D99A52]/40"
                    >
                      {copiedCoverNote ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#8EC089]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Note
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2.5 whitespace-pre-wrap rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-3.5 text-xs leading-relaxed text-[#E3D5C3]">
                    {activeFitEntry.data.coverNote}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 4: Readiness & Interview Prep */}
      {activeTab === 'prep' && (
        <div className="space-y-6">
          <section className="surface-card rounded-2xl p-5">
            <h2 className="text-sm font-bold text-[#F1E5D5]">
              Application Readiness Checklist
            </h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {readinessChecklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-[#F1E5D5]/10 bg-[#171411] px-3.5 py-2.5 text-xs"
                >
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8EC089]" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[#8C7D6E]" />
                  )}
                  <span
                    className={
                      item.done ? 'font-semibold text-[#F1E5D5]' : 'text-[#B6A695]'
                    }
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {!profile ? (
            <ProfileRequiredState
              title="Create a profile to generate interview prep"
              description="Once your profile and target career are saved, Groq AI generates tailored technical, project deep-dive, and behavioral questions."
            />
          ) : (
            <>
              {error && (
                <ErrorState
                  title="Could not generate interview questions"
                  message={error}
                  onRetry={() => handleGenerateInterviewPrep(true)}
                />
              )}

              {loading && (
                <LoadingState message="Preparing role-specific interview questions with Groq AI..." />
              )}

              {!loading && !interviewPrep && !error && (
                <EmptyState
                  icon={Sparkles}
                  title={`Prepare for ${targetRole || 'your target role'} interviews`}
                  description="Generate role-specific technical, project deep-dive, and behavioral interview questions tailored to your profile."
                  action={
                    <button
                      type="button"
                      onClick={() => handleGenerateInterviewPrep(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Generate Interview Prep
                    </button>
                  }
                />
              )}

              {!loading && interviewPrep && (
                <div className="space-y-4">
                  {interviewPrep.skillsToBuildBeforeApplying?.length > 0 && (
                    <div className="surface-card rounded-2xl p-5">
                      <h3 className="text-sm font-bold text-[#F1E5D5]">
                        Suggested Skills to Strengthen Before Applying
                      </h3>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {interviewPrep.skillsToBuildBeforeApplying.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-[#D99A52]/25 bg-[#30231C] px-2.5 py-1 text-xs font-medium text-[#D99A52]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    {interviewPrep.questions?.map((q) => {
                      const expanded = expandedQuestionId === q.id;
                      return (
                        <article
                          key={q.id}
                          className="surface-card rounded-2xl p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-2.5 py-0.5 text-[11px] font-semibold text-[#D99A52]">
                                {q.category}
                              </span>
                              <h3 className="mt-2 text-sm font-bold text-[#F1E5D5]">
                                {q.question}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedQuestionId(expanded ? null : q.id)
                              }
                              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#D99A52] hover:underline"
                            >
                              {expanded ? (
                                <>
                                  Hide <ChevronUp className="h-3.5 w-3.5" />
                                </>
                              ) : (
                                <>
                                  Guide <ChevronDown className="h-3.5 w-3.5" />
                                </>
                              )}
                            </button>
                          </div>

                          {expanded && (
                            <div className="mt-3 space-y-2 border-t border-[#F1E5D5]/10 pt-3 text-xs text-[#B6A695]">
                              <p>
                                <strong className="text-[#F1E5D5]">
                                  What interviewers look for:
                                </strong>{' '}
                                {q.whatTheyLookFor}
                              </p>
                              <p>
                                <strong className="text-[#F1E5D5]">
                                  Sample approach:
                                </strong>{' '}
                                {q.sampleApproach}
                              </p>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Live Job Detail Modal */}
      {selectedLiveJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-job-detail-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#F1E5D5]/15 bg-[#221A15] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#F1E5D5]/10 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-2.5 py-0.5 text-[11px] font-semibold text-[#D99A52]">
                    {selectedLiveJob.sourceName}
                  </span>
                  {selectedLiveJob.employmentType !== 'Not specified' && (
                    <span className="rounded-full border border-[#F1E5D5]/10 bg-[#171411] px-2.5 py-0.5 text-[11px] text-[#B6A695]">
                      {selectedLiveJob.employmentType}
                    </span>
                  )}
                </div>
                <h2
                  id="live-job-detail-title"
                  className="mt-2 text-lg font-bold text-[#F1E5D5]"
                >
                  {selectedLiveJob.title}
                </h2>
                <p className="mt-0.5 text-sm font-medium text-[#D99A52]">
                  {selectedLiveJob.company}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLiveJob(null)}
                aria-label="Close listing details"
                className="rounded-lg p-1.5 text-[#B6A695] hover:bg-[#30231C] hover:text-[#F1E5D5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Structured Honest Metadata */}
            <div className="mt-4 grid gap-3 rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-[#8C7D6E]">Location:</span>{' '}
                <strong className="text-[#F1E5D5]">
                  {selectedLiveJob.location || 'Not specified'}
                </strong>
              </div>
              <div>
                <span className="text-[#8C7D6E]">Work Arrangement:</span>{' '}
                <strong className="text-[#F1E5D5]">
                  {selectedLiveJob.workMode || 'Not specified'}
                </strong>
              </div>
              <div>
                <span className="text-[#8C7D6E]">Compensation / Stipend:</span>{' '}
                <strong className="text-[#F1E5D5]">
                  {selectedLiveJob.salary || 'Not specified'}
                </strong>
              </div>
              <div>
                <span className="text-[#8C7D6E]">Posted:</span>{' '}
                <strong className="text-[#F1E5D5]">
                  {formatPostedDate(selectedLiveJob.postedAt)}
                </strong>
              </div>
              <div>
                <span className="text-[#8C7D6E]">Deadline:</span>{' '}
                <strong className="text-[#F1E5D5]">
                  {selectedLiveJob.deadline || 'Not specified'}
                </strong>
              </div>
              <div>
                <span className="text-[#8C7D6E]">Eligibility:</span>{' '}
                <strong className="text-[#F1E5D5]">
                  {selectedLiveJob.eligibility || 'See original listing'}
                </strong>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C7D6E]">
                Role Description
              </h3>

              {detailLoading && (
                <div className="space-y-2">
                  <div className="h-4 w-3/4 rounded skeleton-warm" />
                  <div className="h-4 w-full rounded skeleton-warm" />
                  <div className="h-4 w-5/6 rounded skeleton-warm" />
                </div>
              )}

              {detailError && (
                <div className="rounded-xl border border-[#D96B52]/30 bg-[#3A1F1A]/70 p-3 text-xs text-[#F1A391]">
                  {detailError}
                </div>
              )}

              {!detailLoading && (
                <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4 text-xs leading-relaxed text-[#E3D5C3]">
                  {selectedLiveJob.description ||
                    selectedLiveJob.summary ||
                    'Full role description is available on the original employer page.'}
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1E5D5]/10 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openFitAnalyzerForLiveJob(selectedLiveJob)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D99A52]/35 bg-[#30231C] px-3.5 py-2 text-xs font-semibold text-[#D99A52] transition hover:bg-[#3A2B22]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze Role Fit &amp; Cover Note
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!profile) {
                      openCreateProfile?.();
                      return;
                    }
                    saveExternalJobToTracker(selectedLiveJob, 'Saved');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#171411] px-3.5 py-2 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {isExternalJobSaved(selectedLiveJob) ? 'Saved in Tracker' : 'Save Role'}
                </button>
              </div>

              {validateHttpUrl(selectedLiveJob.applyUrl).valid && (
                <a
                  href={validateHttpUrl(selectedLiveJob.applyUrl).value}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                >
                  Apply on Original Site
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <p className="mt-2 text-[11px] text-[#8C7D6E]">
              Clicking Apply opens the official employer or source application page in a
              new tab. CareerOS does not submit applications on your behalf.
            </p>
          </div>
        </div>
      )}

      {/* Add / Edit Real Job Application Modal */}
      {jobModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-modal-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#F1E5D5]/15 bg-[#221A15] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F1E5D5]/10 pb-3">
              <h2 id="job-modal-title" className="text-base font-bold text-[#F1E5D5]">
                {editingJobId ? 'Edit Application' : 'Add Job / Internship Application'}
              </h2>
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                aria-label="Close application dialog"
                className="rounded-lg p-1 text-[#B6A695] hover:bg-[#30231C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="mt-4 space-y-3">
              {jobFormError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#D96B52]/40 bg-[#3A1F1A] px-3.5 py-2 text-xs text-[#F1A391]"
                >
                  {jobFormError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-company"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Company *
                  </label>
                  <input
                    id="job-company"
                    type="text"
                    required
                    value={jobForm.company}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, company: e.target.value }))
                    }
                    placeholder="e.g., Razorpay"
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="job-role"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Role Title *
                  </label>
                  <input
                    id="job-role"
                    type="text"
                    required
                    value={jobForm.role}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, role: e.target.value }))
                    }
                    placeholder="e.g., Software Engineering Intern"
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-location"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Location
                  </label>
                  <input
                    id="job-location"
                    type="text"
                    value={jobForm.location}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, location: e.target.value }))
                    }
                    placeholder="e.g., Bengaluru / Remote"
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="job-deadline"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Deadline (Optional)
                  </label>
                  <input
                    id="job-deadline"
                    type="date"
                    value={jobForm.deadline}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, deadline: e.target.value }))
                    }
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-type"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Type
                  </label>
                  <select
                    id="job-type"
                    value={jobForm.type}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, type: e.target.value }))
                    }
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  >
                    {JOB_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="job-status"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Status
                  </label>
                  <select
                    id="job-status"
                    value={jobForm.status}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, status: e.target.value }))
                    }
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="job-url"
                  className="block text-xs font-semibold text-[#B6A695]"
                >
                  Application URL (Optional)
                </label>
                <input
                  id="job-url"
                  type="url"
                  value={jobForm.url}
                  onChange={(e) => setJobForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="https://careers.company.com/job/123"
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="job-notes"
                  className="block text-xs font-semibold text-[#B6A695]"
                >
                  Notes (Optional)
                </label>
                <textarea
                  id="job-notes"
                  rows={2}
                  value={jobForm.notes}
                  onChange={(e) =>
                    setJobForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  placeholder="Referral contact, OA date, interview round notes..."
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJobModalOpen(false)}
                  className="rounded-xl border border-[#F1E5D5]/15 px-4 py-2 text-xs font-semibold text-[#B6A695] hover:bg-[#30231C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                >
                  {editingJobId ? 'Save Changes' : 'Save Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
