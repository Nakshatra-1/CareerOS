import { useState } from 'react';
import { BookOpen, CheckCircle2, Circle, RefreshCw, Sparkles } from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import { ProfileRequiredState } from '../components/shared/ProfileRequiredState';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/shared/StateFeedback';
import { buildProfileCacheKey, postAiEndpoint } from '../services/apiClient';

const PRIORITY_BADGE = {
  High: 'border-[#D96B52]/40 bg-[#3A1F1A] text-[#F1A391]',
  Medium: 'border-[#D99A52]/35 bg-[#3B2916] text-[#D99A52]',
  'Nice to Have': 'border-[#F1E5D5]/15 bg-[#171411] text-[#B6A695]',
};

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export function LearnPage() {
  const {
    profile,
    careerOSState,
    activeCareer,
    completedSkills,
    setLearnResult,
    toggleResourceComplete,
  } = useCareer();
  const [activeTab, setActiveTab] = useState('gaps');
  const [levelFilter, setLevelFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!profile) {
    return (
      <div className="space-y-6 animate-page-enter">
        <BlockPageHeader blockId="learn" />
        <ProfileRequiredState
          title="Create your profile to analyze skill gaps"
          description="CareerOS compares your current skills and completed roadmap milestones against your target career to recommend focused study topics."
        />
      </div>
    );
  }

  const starterResources = careerOSState?.learn?.resources || [];
  const aiResources = careerOSState?.learn?.aiResources || [];
  const skillGaps = careerOSState?.learn?.skillGaps || [];
  const currentStrengths = careerOSState?.learn?.currentStrengths || [];
  const nextRecommendedTopic = careerOSState?.learn?.nextRecommendedTopic || '';
  const completedIds = careerOSState?.learn?.completedIds || [];

  const targetRole = activeCareer || profile.careerGoals;
  const currentCacheKey = buildProfileCacheKey(
    profile,
    `learn:${targetRole}:${completedSkills.join(',')}`
  );
  const isCacheFresh =
    careerOSState?.learn?.cacheKey === currentCacheKey && aiResources.length > 0;

  const allResources = [...aiResources, ...starterResources];
  const filteredResources =
    levelFilter === 'All'
      ? allResources
      : allResources.filter((r) => r.level === levelFilter);

  const handleAnalyze = async (forceRefresh = false) => {
    if (!forceRefresh && isCacheFresh) return;

    setLoading(true);
    setError(null);
    try {
      const result = await postAiEndpoint('/api/ai/learn', {
        profile,
        targetRole,
        completedSkills,
        forceRefresh,
      });
      setLearnResult(result.data, currentCacheKey);
    } catch (err) {
      setError(err.message || 'Unable to analyze skill gaps right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-page-enter">
      <BlockPageHeader
        blockId="learn"
        action={
          <button
            type="button"
            onClick={() => handleAnalyze(aiResources.length > 0)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44] disabled:opacity-50"
          >
            {aiResources.length > 0 ? (
              <>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Skill Gaps
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Analyze Skill Gaps
              </>
            )}
          </button>
        }
      />

      {nextRecommendedTopic && (
        <section className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[#D99A52]/30 bg-[#30231C]/70 px-5 py-3.5">
          <div className="text-sm text-[#F1E5D5]">
            <span className="font-semibold text-[#D99A52]">
              Suggested Next Study Topic:
            </span>{' '}
            {nextRecommendedTopic}
          </div>
          <span className="text-xs font-medium text-[#B6A695]">
            Target: {targetRole}
          </span>
        </section>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1E5D5]/10 pb-2">
        <div role="tablist" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gaps'}
            onClick={() => setActiveTab('gaps')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'gaps'
                ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
                : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
            }`}
          >
            Skill Gaps ({skillGaps.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'resources'}
            onClick={() => setActiveTab('resources')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'resources'
                ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
                : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
            }`}
          >
            Learning Resources ({completedIds.length}/{allResources.length})
          </button>
        </div>

        {activeTab === 'resources' && (
          <div className="flex flex-wrap gap-1.5">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  levelFilter === lvl
                    ? 'bg-[#B85C38] text-[#FFF8F0]'
                    : 'border border-[#F1E5D5]/10 bg-[#171411] text-[#B6A695] hover:text-[#F1E5D5]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <ErrorState
          title="Could not analyze skill gaps"
          message={error}
          onRetry={() => handleAnalyze(true)}
        />
      )}

      {loading && (
        <LoadingState message="Identifying prioritised skill gaps and learning resources with Groq AI..." />
      )}

      {!loading && activeTab === 'gaps' && (
        <div className="space-y-4">
          <section className="surface-card rounded-2xl p-5">
            <h2 className="text-sm font-bold text-[#F1E5D5]">
              Skills Earned &amp; Active ({completedSkills.length})
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {(currentStrengths.length ? currentStrengths : completedSkills).map(
                (skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-[#7CA978]/35 bg-[#2A3A28]/70 px-2.5 py-1 text-xs font-medium text-[#9CC997]"
                  >
                    {skill}
                  </span>
                )
              )}
            </div>
          </section>

          {skillGaps.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Run Skill-Gap Analysis"
              description={`Analyze your current skills against ${targetRole} to get a calm, prioritised list of what to learn next.`}
              action={
                <button
                  type="button"
                  onClick={() => handleAnalyze(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze Skill Gaps
                </button>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {skillGaps.map((gap) => (
                <div key={gap.skill} className="surface-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#F1E5D5]">{gap.skill}</h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        PRIORITY_BADGE[gap.priority] || PRIORITY_BADGE.Medium
                      }`}
                    >
                      {gap.priority}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#B6A695]">{gap.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && activeTab === 'resources' && (
        <div className="space-y-3">
          {filteredResources.map((resource) => {
            const done = completedIds.includes(resource.id);
            return (
              <button
                key={resource.id}
                type="button"
                onClick={() => toggleResourceComplete(resource.id)}
                className={`flex w-full items-start justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                  done
                    ? 'border-[#7CA978]/35 bg-[#2A3A28]/45'
                    : 'border-[#F1E5D5]/10 bg-[#221A15] hover:border-[#D99A52]/35'
                }`}
              >
                <div className="flex items-start gap-3">
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#8EC089]" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C7D6E]" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        done ? 'text-[#A6D3A1] line-through' : 'text-[#F1E5D5]'
                      }`}
                    >
                      {resource.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#B6A695]">
                      {resource.provider} • Skill: {resource.skill} • {resource.level}
                    </p>
                    {resource.description && (
                      <p className="mt-1 text-xs text-[#8C7D6E]">
                        {resource.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-[#F1E5D5]/10 bg-[#171411] px-2.5 py-1 text-xs font-medium text-[#D99A52]">
                  {resource.duration}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
