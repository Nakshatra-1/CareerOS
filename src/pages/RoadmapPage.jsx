import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Map,
  RefreshCw,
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

export function RoadmapPage() {
  const {
    profile,
    careerOSState,
    activeCareer,
    completedSkills,
    roadmapProgress,
    setActiveCareer,
    setRoadmapResult,
    toggleMilestoneComplete,
  } = useCareer();
  const [roleInput, setRoleInput] = useState(activeCareer || '');
  const [expandedMilestoneId, setExpandedMilestoneId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const modeKey = careerOSState?.mode || 'personal';
  useEffect(() => {
    setRoleInput(activeCareer || '');
    setError(null);
  }, [modeKey, activeCareer]);

  const roadmap = careerOSState?.roadmap || {};
  const phases = roadmap.phases || [];
  const completedIds = roadmap.completedMilestoneIds || [];
  const isDemoStarter = Boolean(roadmap.isDemoStarter);

  const effectiveRole = roleInput.trim() || activeCareer || profile.careerGoals;
  const currentCacheKey = buildProfileCacheKey(
    profile,
    `roadmap:${effectiveRole}:${completedSkills.join(',')}`
  );
  const isCacheFresh =
    !isDemoStarter && roadmap.cacheKey === currentCacheKey && phases.length > 0;

  const handleGenerate = async (forceRefresh = false) => {
    if (!effectiveRole) {
      setError('Please enter or select a target career first.');
      return;
    }
    if (!forceRefresh && isCacheFresh) return;

    setLoading(true);
    setError(null);
    try {
      if (roleInput.trim() && roleInput.trim() !== activeCareer) {
        setActiveCareer(roleInput.trim());
      }
      const result = await postAiEndpoint('/api/ai/roadmap', {
        profile,
        targetRole: effectiveRole,
        completedSkills,
        forceRefresh,
      });
      setRoadmapResult(result.data, currentCacheKey);
    } catch (err) {
      setError(err.message || 'Unable to generate your career roadmap.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <BlockPageHeader
        blockId="roadmap"
        action={
          <button
            type="button"
            onClick={() => handleGenerate(phases.length > 0)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
          >
            {phases.length > 0 ? (
              <>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Based on Progress
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Roadmap
              </>
            )}
          </button>
        }
      />

      <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-6">
          <label
            htmlFor="roadmap-target-role"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Active Target Career
          </label>
          <input
            id="roadmap-target-role"
            type="text"
            value={roleInput}
            onChange={(e) => setRoleInput(e.target.value)}
            placeholder={profile.careerGoals || 'e.g., Full-Stack AI Engineer'}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        <div className="sm:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Weekly Pace
          </p>
          <p className="mt-1.5 text-sm font-bold text-slate-900">
            {profile.weeklyHours} hrs/week
          </p>
        </div>

        <div className="sm:col-span-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">Progress</span>
            <span className="font-bold text-teal-700">{roadmapProgress.percent}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-700 transition-all"
              style={{ width: `${roadmapProgress.percent}%` }}
            />
          </div>
        </div>
      </section>

      {isDemoStarter && phases.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <strong>Sample Demo Roadmap:</strong> Pre-seeded starter milestones with 2
          completed tasks. Click <strong>Refresh Based on Progress</strong> to generate a
          fresh Groq AI plan.
        </div>
      )}

      {error && (
        <ErrorState
          title="Could not generate roadmap"
          message={error}
          onRetry={() => handleGenerate(true)}
        />
      )}

      {loading && (
        <LoadingState message="Building your weekly/monthly milestones with Groq AI..." />
      )}

      {!loading && phases.length === 0 && !error && (
        <EmptyState
          icon={Map}
          title="No career roadmap generated yet"
          description="Confirm your target career above and click Generate Roadmap to get structured phases, timelines, and actionable tasks."
          action={
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              <Sparkles className="h-4 w-4" />
              Generate Personalised Roadmap
            </button>
          }
        />
      )}

      {!loading && phases.length > 0 && (
        <div className="space-y-4">
          {phases.map((phase, idx) => (
            <section
              key={phase.id || phase.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    Phase {idx + 1} • {phase.timeline}
                  </span>
                  <h2 className="text-base font-bold text-slate-900">{phase.title}</h2>
                </div>
                <p className="text-xs text-slate-600">{phase.learningGoal}</p>
              </div>

              <div className="mt-4 space-y-2.5">
                {phase.milestones?.map((milestone) => {
                  const done = completedIds.includes(milestone.id);
                  const expanded = expandedMilestoneId === milestone.id;

                  return (
                    <div
                      key={milestone.id}
                      className={`rounded-xl border p-4 transition ${
                        done
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleMilestoneComplete(milestone.id)}
                          className="flex flex-1 items-start gap-3 text-left"
                        >
                          {done ? (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                          ) : (
                            <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                          )}
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                done
                                  ? 'text-emerald-900 line-through'
                                  : 'text-slate-900'
                              }`}
                            >
                              {milestone.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {milestone.description}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedMilestoneId(expanded ? null : milestone.id)
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white"
                        >
                          {expanded ? (
                            <>
                              Hide <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Tasks <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>

                      {expanded && (
                        <div className="mt-3 space-y-2 border-t border-slate-200/70 pt-3 pl-8 text-xs text-slate-700">
                          {milestone.skills?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {milestone.skills.map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-md bg-white px-2 py-0.5 font-medium text-teal-700 ring-1 ring-teal-200/70"
                                >
                                  +{skill}
                                </span>
                              ))}
                            </div>
                          )}
                          {milestone.tasks?.length > 0 && (
                            <ul className="list-disc space-y-1 pl-4">
                              {milestone.tasks.map((task) => (
                                <li key={task}>{task}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
