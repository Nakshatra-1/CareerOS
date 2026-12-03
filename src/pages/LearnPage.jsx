import { useState } from 'react';
import { BookOpen, CheckCircle2, Circle, RefreshCw, Sparkles } from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/shared/StateFeedback';
import { buildProfileCacheKey, postAiEndpoint } from '../services/apiClient';

const PRIORITY_BADGE = {
  High: 'bg-red-50 text-red-700 ring-red-200',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  'Nice to Have': 'bg-slate-100 text-slate-700 ring-slate-200',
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
    <div className="space-y-6">
      <BlockPageHeader
        blockId="learn"
        action={
          <button
            type="button"
            onClick={() => handleAnalyze(aiResources.length > 0)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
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
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 px-5 py-3.5">
          <div className="text-sm text-slate-800">
            <span className="font-semibold text-teal-700">Suggested Next Study Topic:</span>{' '}
            {nextRecommendedTopic}
          </div>
          <span className="text-xs font-medium text-slate-600">
            Target: {targetRole}
          </span>
        </section>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div role="tablist" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gaps'}
            onClick={() => setActiveTab('gaps')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'gaps'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:bg-slate-100'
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
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:bg-slate-100'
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
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Skills Earned &amp; Active ({completedSkills.length})
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {(currentStrengths.length ? currentStrengths : completedSkills).map(
                (skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze Skill Gaps
                </button>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {skillGaps.map((gap) => (
                <div
                  key={gap.skill}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{gap.skill}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                        PRIORITY_BADGE[gap.priority] || PRIORITY_BADGE.Medium
                      }`}
                    >
                      {gap.priority}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{gap.reason}</p>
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
                className={`flex w-full items-start justify-between gap-4 rounded-2xl border p-4 text-left shadow-xs transition ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        done ? 'text-emerald-900 line-through' : 'text-slate-900'
                      }`}
                    >
                      {resource.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {resource.provider} • Skill: {resource.skill} • {resource.level}
                    </p>
                    {resource.description && (
                      <p className="mt-1 text-xs text-slate-500">
                        {resource.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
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
