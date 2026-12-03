import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  ExternalLink,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/shared/StateFeedback';
import { buildProfileCacheKey, postAiEndpoint } from '../services/apiClient';
import {
  copyTextToClipboard,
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
    setInterviewPrepResult,
    setRoleFitResult,
  } = useCareer();

  const [activeTab, setActiveTab] = useState('roles');
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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

  const targetRole = activeCareer || profile.careerGoals;
  const currentCacheKey = buildProfileCacheKey(
    profile,
    `interview:${targetRole}:${completedSkills.join(',')}`
  );
  const isCacheFresh =
    careerOSState?.jobs?.cacheKey === currentCacheKey && Boolean(interviewPrep);

  useEffect(() => {
    if (!jobModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setJobModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jobModalOpen]);

  const readinessChecklist = [
    {
      label: 'Active target career chosen',
      done: Boolean(activeCareer),
    },
    {
      label: 'Started career roadmap milestones',
      done: roadmapProgress.completed > 0,
    },
    {
      label: 'At least 1 portfolio project built or in progress',
      done: projectsStats.total > 0,
    },
    {
      label: 'Resume drafted or analyzed in Professional Identity',
      done:
        Boolean(careerOSState?.identity?.lastAnalysis) ||
        (careerOSState?.identity?.resumeText || '').trim().length >= 40,
    },
  ];

  const openAddJobModal = () => {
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
    const location = jobForm.location.trim();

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
      location: location || 'Remote',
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

  const openFitAnalyzerForJob = (job) => {
    handleSelectFitTarget(job.id);
    setActiveTab('fit');
  };

  const selectedJobObj =
    selectedFitJobId !== 'custom'
      ? listings.find((j) => j.id === selectedFitJobId) || null
      : null;

  const activeFitEntry = roleFitsById[selectedFitJobId] || null;

  const handleRunRoleFit = async (forceRefresh = false) => {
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

  return (
    <div className="space-y-6">
      <BlockPageHeader
        blockId="jobs"
        action={
          activeTab === 'prep' ? (
            <button
              type="button"
              onClick={() => handleGenerateInterviewPrep(Boolean(interviewPrep))}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {interviewPrep ? 'Refresh Interview Prep' : 'Generate Interview Prep'}
            </button>
          ) : (
            <button
              type="button"
              onClick={openAddJobModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Application
            </button>
          )
        }
      />

      {/* Tabs */}
      <div role="tablist" className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'roles'}
          onClick={() => setActiveTab('roles')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'roles'
              ? 'bg-teal-50 text-teal-700'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Applications &amp; Roles ({listings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fit'}
          onClick={() => setActiveTab('fit')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'fit'
              ? 'bg-teal-50 text-teal-700'
              : 'text-slate-600 hover:bg-slate-100'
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
              ? 'bg-teal-50 text-teal-700'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Readiness &amp; Interview Prep
        </button>
      </div>

      {/* Tab 1: Applications & Sample Roles */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong>Your Applications + Sample Data:</strong> Track real internships
              or roles you are applying to via <strong>Add Application</strong>. Items
              marked <strong>Sample Data</strong> are illustrative placeholders—not live
              job feeds.
            </p>
          </div>

          <div className="space-y-3">
            {listings.map((job) => {
              const isSample = Boolean(job.isSample);
              const matchingSkills = (job.requiredSkills || []).filter((s) =>
                completedSkills.some((cs) => cs.toLowerCase() === s.toLowerCase())
              );
              const safeUrl = validateHttpUrl(job.url || '');

              return (
                <article
                  key={job.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{job.role}</h2>
                      {job.type && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {job.type}
                        </span>
                      )}
                      {isSample ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                          Sample Data
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                          Your Application
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {job.company} • {job.location}
                      {job.deadline ? ` • Deadline: ${job.deadline}` : ''}
                    </p>
                    {isSample ? (
                      <p className="mt-1 text-xs font-medium text-teal-700">
                        {matchingSkills.length > 0
                          ? `Matches your skills: ${matchingSkills.join(', ')}`
                          : job.matchHint}
                      </p>
                    ) : (
                      job.notes && (
                        <p className="mt-1 text-xs text-slate-600">{job.notes}</p>
                      )
                    )}
                    {safeUrl.valid && safeUrl.value && (
                      <a
                        href={safeUrl.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        Application Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openFitAnalyzerForJob(job)}
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/80 transition hover:bg-indigo-100"
                    >
                      <Target className="h-3.5 w-3.5" />
                      Check Fit
                    </button>

                    {!isSample && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditJobModal(job)}
                          aria-label={`Edit ${job.role} at ${job.company}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCustomJob(job.id)}
                          aria-label={`Delete ${job.role} at ${job.company}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}

                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor={`job-status-${job.id}`}
                        className="text-xs font-semibold text-slate-500"
                      >
                        Status:
                      </label>
                      <select
                        id={`job-status-${job.id}`}
                        value={job.status}
                        onChange={(e) => updateJobStatus(job.id, e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-teal-700"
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
        </div>
      )}

      {/* Tab 2: AI Role Fit Analyzer & Tailored Cover Note */}
      {activeTab === 'fit' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                AI Role Fit Analyzer
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Paste a real job description to compare your skills and projects, get
                resume tweaks, and draft a tailored cover note.
              </p>
            </div>

            <div>
              <label
                htmlFor="fit-target-select"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Linked Application (Optional)
              </label>
              <select
                id="fit-target-select"
                value={selectedFitJobId}
                onChange={(e) => handleSelectFitTarget(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
              >
                <option value="custom">Custom / Paste Any Job Description</option>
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
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Company
                  </label>
                  <input
                    id="fit-custom-company"
                    type="text"
                    value={customFitCompany}
                    onChange={(e) => setCustomFitCompany(e.target.value)}
                    placeholder="e.g., Razorpay"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fit-custom-role"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Role Title
                  </label>
                  <input
                    id="fit-custom-role"
                    type="text"
                    value={customFitRole}
                    onChange={(e) => setCustomFitRole(e.target.value)}
                    placeholder={targetRole || 'Software Engineer Intern'}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="fit-jd-input"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Job Description *
              </label>
              <textarea
                id="fit-jd-input"
                rows={8}
                value={jobDescriptionInput}
                onChange={(e) => setJobDescriptionInput(e.target.value)}
                placeholder="Paste responsibilities, required skills, and qualifications from the job posting..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none focus:border-teal-700 focus:bg-white"
              />
              <p className="mt-1 text-xs text-slate-500">
                {jobDescriptionInput.trim().length} characters entered (min 30)
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={fitLoading}
                onClick={() => handleRunRoleFit(Boolean(activeFitEntry?.data))}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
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
            </div>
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
                description="Paste a job description on the left to get an honest fit score, matching strengths, skill gaps, resume tweaks, and a tailored cover note."
              />
            )}

            {!fitLoading && activeFitEntry?.data && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Role Fit Assessment
                      </p>
                      <h3 className="mt-1 text-base font-bold text-slate-900">
                        {selectedJobObj
                          ? `${selectedJobObj.role} at ${selectedJobObj.company}`
                          : customFitRole.trim() || targetRole || 'Target Role'}
                      </h3>
                    </div>
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-lg font-extrabold text-teal-700 ring-1 ring-teal-200">
                      {activeFitEntry.data.fitScore}%
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm text-slate-600">
                    {activeFitEntry.data.fitSummary}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Matching Strengths
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {activeFitEntry.data.matchingStrengths?.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                      <AlertTriangle className="h-4 w-4" />
                      Missing / Gaps to Address
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {activeFitEntry.data.missingGaps?.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {activeFitEntry.data.resumeTweaks?.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                      Quick Resume Tailoring Tips
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {activeFitEntry.data.resumeTweaks.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">
                      Tailored Cover Note / Recruiter Outreach
                    </h4>
                    <button
                      type="button"
                      onClick={handleCopyCoverNote}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {copiedCoverNote ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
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
                  <p className="mt-2.5 whitespace-pre-wrap rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                    {activeFitEntry.data.coverNote}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 3: Readiness & Interview Prep */}
      {activeTab === 'prep' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Application Readiness Checklist
            </h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {readinessChecklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span
                    className={
                      item.done ? 'font-semibold text-slate-900' : 'text-slate-600'
                    }
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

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
              title={`Prepare for ${targetRole} interviews`}
              description="Generate role-specific technical, project deep-dive, and behavioral interview questions tailored to your profile."
              action={
                <button
                  type="button"
                  onClick={() => handleGenerateInterviewPrep(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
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
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900">
                    Suggested Skills to Strengthen Before Applying
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {interviewPrep.skillsToBuildBeforeApplying.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700"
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
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                            {q.category}
                          </span>
                          <h3 className="mt-2 text-sm font-bold text-slate-900">
                            {q.question}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedQuestionId(expanded ? null : q.id)
                          }
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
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
                        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                          <p>
                            <strong className="text-slate-800">
                              What interviewers look for:
                            </strong>{' '}
                            {q.whatTheyLookFor}
                          </p>
                          <p>
                            <strong className="text-slate-800">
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
        </div>
      )}

      {/* Add / Edit Real Job Application Modal */}
      {jobModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 id="job-modal-title" className="text-base font-bold text-slate-900">
                {editingJobId ? 'Edit Application' : 'Add Job / Internship Application'}
              </h2>
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                aria-label="Close application dialog"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="mt-4 space-y-3">
              {jobFormError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700"
                >
                  {jobFormError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-company"
                    className="block text-xs font-semibold text-slate-600"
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
                    placeholder="e.g., Atlassian"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="job-role"
                    className="block text-xs font-semibold text-slate-600"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-location"
                    className="block text-xs font-semibold text-slate-600"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="job-deadline"
                    className="block text-xs font-semibold text-slate-600"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-type"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Type
                  </label>
                  <select
                    id="job-type"
                    value={jobForm.type}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, type: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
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
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Status
                  </label>
                  <select
                    id="job-status"
                    value={jobForm.status}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, status: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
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
                  className="block text-xs font-semibold text-slate-600"
                >
                  Application URL (Optional)
                </label>
                <input
                  id="job-url"
                  type="url"
                  value={jobForm.url}
                  onChange={(e) => setJobForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="https://careers.company.com/job/123"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="job-notes"
                  className="block text-xs font-semibold text-slate-600"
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
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJobModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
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
