import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Info,
  Sparkles,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/shared/StateFeedback';
import { buildProfileCacheKey, postAiEndpoint } from '../services/apiClient';

const STATUS_OPTIONS = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'];

export function JobsPage() {
  const {
    profile,
    careerOSState,
    activeCareer,
    completedSkills,
    roadmapProgress,
    projectsStats,
    updateJobStatus,
    setInterviewPrepResult,
  } = useCareer();

  const [activeTab, setActiveTab] = useState('roles');
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const listings = careerOSState?.jobs?.listings || [];
  const interviewPrep = careerOSState?.jobs?.interviewPrep || null;
  const targetRole = activeCareer || profile.careerGoals;
  const currentCacheKey = buildProfileCacheKey(
    profile,
    `interview:${targetRole}:${completedSkills.join(',')}`
  );
  const isCacheFresh =
    careerOSState?.jobs?.cacheKey === currentCacheKey && Boolean(interviewPrep);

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
          <button
            type="button"
            onClick={() => {
              setActiveTab('prep');
              handleGenerateInterviewPrep(Boolean(interviewPrep));
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {interviewPrep ? 'Refresh Interview Prep' : 'Generate Interview Prep'}
          </button>
        }
      />

      {/* Tabs */}
      <div role="tablist" className="flex gap-2 border-b border-slate-200 pb-2">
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
          Sample Roles &amp; Tracker ({listings.length})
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

      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong>Sample Data:</strong> Internships and roles below are curated
              sample listings aligned to student skills—not live external job feeds.
            </p>
          </div>

          <div className="space-y-3">
            {listings.map((job) => {
              const matchingSkills = (job.requiredSkills || []).filter((s) =>
                completedSkills.some((cs) => cs.toLowerCase() === s.toLowerCase())
              );

              return (
                <article
                  key={job.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{job.role}</h2>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {job.type}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                        Sample Data
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {job.company} • {job.location}
                    </p>
                    <p className="mt-1 text-xs font-medium text-teal-700">
                      {matchingSkills.length > 0
                        ? `Matches your skills: ${matchingSkills.join(', ')}`
                        : job.matchHint}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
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
                </article>
              );
            })}
          </div>
        </div>
      )}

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
                  <span className={item.done ? 'font-semibold text-slate-900' : 'text-slate-600'}>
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
    </div>
  );
}
