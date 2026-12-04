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
import { ProfileRequiredState } from '../components/shared/ProfileRequiredState';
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

  if (!profile) {
    return (
      <div className="space-y-6 animate-page-enter">
        <BlockPageHeader blockId="roadmap" />
        <ProfileRequiredState
          title="Create your profile to build a career roadmap"
          description="Your weekly study hours, skills, and target career shape a 3-phase milestone roadmap tailored to your pace."
        />
      </div>
    );
  }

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
    <div className="space-y-6 animate-page-enter">
      <BlockPageHeader
        blockId="roadmap"
        action={
          <button
            type="button"
            onClick={() => handleGenerate(phases.length > 0)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44] disabled:opacity-50"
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

      <section className="surface-card grid gap-4 rounded-2xl p-5 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-6">
          <label
            htmlFor="roadmap-target-role"
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Active Target Career
          </label>
          <input
            id="roadmap-target-role"
            type="text"
            value={roleInput}
            onChange={(e) => setRoleInput(e.target.value)}
            placeholder={profile.careerGoals || 'e.g., Full-Stack AI Engineer'}
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8C7D6E]">
            Weekly Pace
          </p>
          <p className="mt-1.5 text-sm font-bold text-[#F1E5D5]">
            {profile.weeklyHours} hrs/week
          </p>
        </div>

        <div className="sm:col-span-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#B6A695]">Progress</span>
            <span className="font-bold text-[#D99A52]">{roadmapProgress.percent}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#171411]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#B85C38] to-[#D99A52] transition-all duration-500"
              style={{ width: `${roadmapProgress.percent}%` }}
            />
          </div>
        </div>
      </section>

      {isDemoStarter && phases.length > 0 && (
        <div className="rounded-xl border border-[#D99A52]/30 bg-[#3B2916]/75 px-4 py-2.5 text-xs text-[#EEDCC5]">
          <strong>Demo Starter Roadmap:</strong> Pre-seeded starter milestones. Click{' '}
          <strong>Refresh Based on Progress</strong> to generate a fresh Groq AI plan.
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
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
              style={{ animationDelay: `${idx * 50}ms` }}
              className="surface-card rounded-2xl p-5 animate-card-enter"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1E5D5]/10 pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#D99A52]">
                    Phase {idx + 1} • {phase.timeline}
                  </span>
                  <h2 className="text-base font-bold text-[#F1E5D5]">{phase.title}</h2>
                </div>
                <p className="text-xs text-[#B6A695]">{phase.learningGoal}</p>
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
                          ? 'border-[#7CA978]/35 bg-[#2A3A28]/45'
                          : 'border-[#F1E5D5]/10 bg-[#171411]/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleMilestoneComplete(milestone.id)}
                          className="flex flex-1 items-start gap-3 text-left"
                        >
                          {done ? (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#8EC089]" />
                          ) : (
                            <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C7D6E]" />
                          )}
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                done
                                  ? 'text-[#A6D3A1] line-through'
                                  : 'text-[#F1E5D5]'
                              }`}
                            >
                              {milestone.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#B6A695]">
                              {milestone.description}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedMilestoneId(expanded ? null : milestone.id)
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#D99A52] hover:bg-[#30231C]"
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
                        <div className="mt-3 space-y-2 border-t border-[#F1E5D5]/10 pt-3 pl-8 text-xs text-[#B6A695]">
                          {milestone.skills?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {milestone.skills.map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-md border border-[#D99A52]/25 bg-[#30231C] px-2 py-0.5 font-medium text-[#D99A52]"
                                >
                                  +{skill}
                                </span>
                              ))}
                            </div>
                          )}
                          {milestone.tasks?.length > 0 && (
                            <ul className="list-disc space-y-1 pl-4 text-[#E3D5C3]">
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
