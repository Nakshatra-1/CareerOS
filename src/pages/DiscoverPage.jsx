import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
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

const EXPLORE_TRACKS = [
  'All Best Matches',
  'Software Development',
  'AI / Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Cloud Computing',
];

export function DiscoverPage() {
  const {
    profile,
    careerOSState,
    activeCareer,
    setDiscoverResult,
    setActiveCareer,
  } = useCareer();
  const [selectedTrack, setSelectedTrack] = useState('All Best Matches');
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const recommendations = careerOSState?.discover?.recommendations || [];
  const isDemoStarter = Boolean(careerOSState?.discover?.isDemoStarter);
  const savedCacheKey = careerOSState?.discover?.cacheKey || '';
  const focusNote = selectedTrack === 'All Best Matches' ? '' : selectedTrack;
  const currentCacheKey = buildProfileCacheKey(profile, `discover:${focusNote}`);
  const isCacheFresh =
    !isDemoStarter &&
    savedCacheKey === currentCacheKey &&
    recommendations.length > 0;

  const handleGenerate = async (forceRefresh = false) => {
    if (!forceRefresh && isCacheFresh) return;

    setLoading(true);
    setError(null);
    try {
      const result = await postAiEndpoint('/api/ai/discover', {
        profile,
        focusNote,
        forceRefresh,
      });
      setDiscoverResult(result.data?.recommendations || [], currentCacheKey);
    } catch (err) {
      setError(err.message || 'Unable to generate career recommendations.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <BlockPageHeader
        blockId="discover"
        action={
          <button
            type="button"
            onClick={() => handleGenerate(recommendations.length > 0)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
          >
            {recommendations.length > 0 ? (
              <>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Career Paths
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Discover Careers
              </>
            )}
          </button>
        }
      />

      {/* Alternative Track Explorer */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Explore track:</span>
          {EXPLORE_TRACKS.map((track) => (
            <button
              key={track}
              type="button"
              onClick={() => setSelectedTrack(track)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedTrack === track
                  ? 'bg-teal-50 font-semibold text-teal-700 ring-1 ring-teal-200'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {track}
            </button>
          ))}
        </div>

        {activeCareer && (
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
          >
            Target: {activeCareer}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </section>

      {isDemoStarter && recommendations.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <span>
            <strong>Sample Demo Paths:</strong> Pre-seeded starter recommendations for
            Aarav. Click <strong>Refresh Career Paths</strong> to run live Groq AI.
          </span>
        </div>
      )}

      {error && (
        <ErrorState
          title="Could not generate career matches"
          message={error}
          onRetry={() => handleGenerate(true)}
        />
      )}

      {loading && (
        <LoadingState message="Analyzing your skills, interests, and goals with Groq AI..." />
      )}

      {!loading && recommendations.length === 0 && !error && (
        <EmptyState
          icon={Compass}
          title="Discover your best-fit career paths"
          description="Generate beginner-friendly career recommendations tailored to your student profile, then set one as your Active Target Career."
          action={
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              <Sparkles className="h-4 w-4" />
              Discover Career Paths
            </button>
          }
        />
      )}

      {!loading && recommendations.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map((path) => {
            const isSelected = activeCareer === path.title;
            const isExpanded = expandedId === (path.id || path.title);

            return (
              <article
                key={path.id || path.title}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition ${
                  isSelected
                    ? 'border-teal-700 ring-2 ring-teal-700/15'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-bold text-slate-900">{path.title}</h2>
                    <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                      {path.matchScore}% Match
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-slate-600">{path.summary}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {path.requiredSkills?.slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  {isExpanded && (
                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <strong className="text-slate-800">Why it fits you:</strong>{' '}
                        {path.whyItFits}
                      </div>
                      {path.nextSteps?.length > 0 && (
                        <div>
                          <p className="font-semibold text-slate-800">
                            Suggested Next Steps:
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-4">
                            {path.nextSteps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveCareer(path.title)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {isSelected ? 'Target Career Active' : 'Set as My Target Career'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : path.id || path.title)
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    {isExpanded ? (
                      <>
                        Hide Details <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        View Details <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
