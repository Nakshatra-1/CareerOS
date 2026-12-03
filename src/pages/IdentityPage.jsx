import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Linkedin,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
  Trash2,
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
  formatResumeBuilderText,
} from '../utils/careerUtils';

export function IdentityPage() {
  const {
    profile,
    careerOSState,
    activeCareer,
    completedSkills,
    setResumeText,
    setResumeAnalysisResult,
    setSummaryResult,
    addAchievement,
    removeAchievement,
  } = useCareer();

  const savedResumeText = careerOSState?.identity?.resumeText || '';
  const analysis = careerOSState?.identity?.lastAnalysis || null;
  const savedCacheKey = careerOSState?.identity?.cacheKey || '';
  const summaryData = careerOSState?.identity?.summaryData || null;
  const savedSummaryCacheKey = careerOSState?.identity?.summaryCacheKey || '';
  const achievements = careerOSState?.identity?.achievements || [];
  const projects = careerOSState?.build?.projects || [];
  const modeKey = careerOSState?.mode || 'personal';

  const [activeTab, setActiveTab] = useState('builder');
  const [draft, setDraft] = useState(savedResumeText);
  const [targetRoleOverride, setTargetRoleOverride] = useState(activeCareer || '');
  const [newAchievement, setNewAchievement] = useState('');
  const [loading, setLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState('');

  // Sync local form state when switching between Personal and Demo profiles or updating target career
  useEffect(() => {
    setDraft(savedResumeText);
    setError(null);
  }, [modeKey, savedResumeText]);

  useEffect(() => {
    setTargetRoleOverride(activeCareer || '');
  }, [modeKey, activeCareer]);

  const effectiveTarget =
    targetRoleOverride.trim() || activeCareer || profile.careerGoals;
  const currentCacheKey = buildProfileCacheKey(
    profile,
    `resume:${effectiveTarget}:${draft.trim()}`
  );
  const isCacheFresh = Boolean(analysis && savedCacheKey === currentCacheKey);

  const projectFingerprint = projects
    .map((p) => `${p.title}:${p.status}:${p.highlight || ''}`)
    .join('|');
  const summaryCacheKey = buildProfileCacheKey(
    profile,
    `summary:${effectiveTarget}:${completedSkills.join(',')}:${projectFingerprint}`
  );
  const isSummaryCacheFresh = Boolean(
    summaryData && savedSummaryCacheKey === summaryCacheKey
  );

  const handleCopy = async (id, text) => {
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? '' : prev));
      }, 2000);
    }
  };

  const handleTransferToAnalyzer = () => {
    const generatedText = formatResumeBuilderText({
      profile,
      targetRole: effectiveTarget,
      summaryData,
      completedSkills,
      projects,
      achievements,
    });
    if (!generatedText) return;
    setDraft(generatedText);
    setResumeText(generatedText);
    setError(null);
    setActiveTab('analyzer');
  };

  const handleAnalyze = async (forceRefresh = false) => {
    const trimmed = draft.trim();
    if (trimmed.length < 40) {
      setError('Please paste at least 40 characters of resume text to analyze.');
      return;
    }

    setResumeText(draft);
    if (!forceRefresh && isCacheFresh) return;

    setLoading(true);
    setError(null);
    try {
      const result = await postAiEndpoint('/api/ai/resume', {
        profile,
        resumeText: trimmed,
        targetRole: effectiveTarget,
        forceRefresh,
      });
      setResumeAnalysisResult(result.data, draft, currentCacheKey);
    } catch (err) {
      setError(err.message || 'Unable to analyze resume right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSummary = async (forceRefresh = false) => {
    if (!forceRefresh && isSummaryCacheFresh) return;
    setSummaryLoading(true);
    setError(null);
    try {
      const result = await postAiEndpoint('/api/ai/summary', {
        profile,
        projects,
        completedSkills,
        targetRole: effectiveTarget,
        forceRefresh,
      });
      setSummaryResult(result.data, summaryCacheKey);
    } catch (err) {
      setError(err.message || 'Unable to generate professional summary.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleAddAchievement = (e) => {
    e.preventDefault();
    if (!newAchievement.trim()) return;
    addAchievement(newAchievement);
    setNewAchievement('');
  };

  const getPrimaryAction = () => {
    if (activeTab === 'builder') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTransferToAnalyzer}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-100"
          >
            Send to Resume Analyzer
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      );
    }
    if (activeTab === 'analyzer') {
      return (
        <button
          type="button"
          onClick={() => handleAnalyze(Boolean(analysis))}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
        >
          {analysis ? (
            <>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Re-analyze Resume
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Analyze Resume
            </>
          )}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => handleGenerateSummary(Boolean(summaryData))}
        disabled={summaryLoading}
        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {summaryData ? 'Regenerate Summary' : 'Generate Summary & LinkedIn'}
      </button>
    );
  };

  const linkedinHeadline =
    summaryData?.headline || analysis?.linkedinGuidance?.headline || '';
  const linkedinAbout =
    summaryData?.linkedinAbout || analysis?.linkedinGuidance?.aboutSummary || '';

  return (
    <div className="space-y-6">
      <BlockPageHeader blockId="identity" action={getPrimaryAction()} />

      {/* Tabs */}
      <div
        role="tablist"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 print:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'builder'}
          onClick={() => setActiveTab('builder')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'builder'
              ? 'bg-teal-50 text-teal-700'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Resume Builder
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analyzer'}
          onClick={() => setActiveTab('analyzer')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'analyzer'
              ? 'bg-teal-50 text-teal-700'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          AI Resume Analyzer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'linkedin'}
          onClick={() => setActiveTab('linkedin')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'linkedin'
              ? 'bg-teal-50 text-teal-700'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          LinkedIn &amp; Summary
        </button>
      </div>

      {error && (
        <ErrorState
          title="Could not process identity request"
          message={error}
          onRetry={
            activeTab === 'linkedin'
              ? () => handleGenerateSummary(true)
              : () => handleAnalyze(true)
          }
        />
      )}

      {/* Tab 1: Auto-Populated Resume Builder */}
      {activeTab === 'builder' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs lg:col-span-8 print:col-span-12 print:border-0 print:p-0 print:shadow-none">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-2xl font-bold text-slate-900">{profile.name}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {profile.degreeBranch} • {profile.college} • {profile.academicYear} (Class
                of {profile.graduationYear})
              </p>
              {effectiveTarget && (
                <p className="mt-1 text-xs font-semibold text-teal-700">
                  Target Career: {effectiveTarget}
                </p>
              )}
            </div>

            {summaryData?.resumeSummary && (
              <div className="mt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Professional Summary
                </h3>
                <p className="mt-1.5 text-sm text-slate-700">
                  {summaryData.resumeSummary}
                </p>
              </div>
            )}

            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Technical &amp; Career Skills
              </h3>
              <p className="mt-1.5 text-sm text-slate-800">
                {completedSkills.join(' • ') || 'Add skills in your profile'}
              </p>
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Projects (Synced from Build &amp; Showcase)
              </h3>
              {projects.length === 0 ? (
                <p className="mt-1.5 text-xs text-slate-500">
                  Projects you add in Build &amp; Showcase appear here automatically.
                </p>
              ) : (
                <div className="mt-2 space-y-3">
                  {projects.map((project) => (
                    <div key={project.id} className="text-sm">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <strong className="text-slate-900">{project.title}</strong>
                        <span className="text-xs text-slate-500">
                          {project.techStack?.join(', ')}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {project.description}
                      </p>
                      {project.highlight && (
                        <p className="mt-0.5 text-xs font-medium text-teal-700">
                          Impact: {project.highlight}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Achievements &amp; Leadership
              </h3>
              {achievements.length === 0 ? (
                <p className="mt-1.5 text-xs text-slate-500">
                  Add hackathons, scholarships, or club milestones on the right.
                </p>
              ) : (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {achievements.map((item, idx) => (
                    <li key={`${item}-${idx}`}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <aside className="space-y-4 lg:col-span-4 print:hidden">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">
                Manage Achievements
              </h3>
              <form onSubmit={handleAddAchievement} className="mt-3 flex gap-2">
                <label htmlFor="new-achievement" className="sr-only">
                  Add achievement
                </label>
                <input
                  id="new-achievement"
                  type="text"
                  value={newAchievement}
                  onChange={(e) => setNewAchievement(e.target.value)}
                  placeholder="e.g., Finalist at Campus Hackathon"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-700"
                />
                <button
                  type="submit"
                  aria-label="Add achievement"
                  className="rounded-xl bg-teal-700 px-3 py-2 text-white hover:bg-teal-800"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>

              {achievements.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {achievements.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => removeAchievement(idx)}
                        aria-label="Remove achievement"
                        className="text-slate-400 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Tab 2: AI Resume Analyzer */}
      {activeTab === 'analyzer' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Paste Resume Text
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Evaluate ATS readiness, strengths, gaps, and bullet phrasing.
                </p>
              </div>
              <button
                type="button"
                onClick={handleTransferToAnalyzer}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Load from Resume Builder
              </button>
            </div>

            <div className="mt-4">
              <label
                htmlFor="resume-target-role"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Target Role
              </label>
              <input
                id="resume-target-role"
                type="text"
                value={targetRoleOverride}
                onChange={(e) => setTargetRoleOverride(e.target.value)}
                placeholder={profile.careerGoals || 'e.g., Software Engineering Intern'}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
              />
            </div>

            <div className="mt-4">
              <label
                htmlFor="resume-text-input"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Resume Content
              </label>
              <textarea
                id="resume-text-input"
                rows={10}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Paste your resume summary, education, skills, projects, and experience..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:bg-white"
              />
              <p className="mt-1 text-xs text-slate-500">
                {draft.trim().length} characters entered (min 40)
              </p>
            </div>
          </section>

          <section className="space-y-4 lg:col-span-6">
            {loading && (
              <LoadingState message="Analyzing your resume against ATS standards with Groq AI..." />
            )}

            {!loading && !analysis && (
              <EmptyState
                icon={FileText}
                title="Ready to analyze your resume"
                description="Paste your resume text on the left (or load from Resume Builder) and click Analyze Resume in the header."
              />
            )}

            {!loading && analysis && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        ATS Readiness Score
                      </p>
                      <h3 className="mt-1 text-base font-bold text-slate-900">
                        {analysis.targetRoleFit}
                      </h3>
                    </div>
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-lg font-extrabold text-teal-700 ring-1 ring-teal-200">
                      {analysis.overallScore}
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm text-slate-600">{analysis.summary}</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Strengths
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {analysis.strengths?.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                      <AlertTriangle className="h-4 w-4" />
                      Improvements
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {analysis.gaps?.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {analysis.improvedBullets?.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h4 className="text-sm font-bold text-slate-900">
                      Rewritten Bullet Suggestions
                    </h4>
                    <div className="mt-3 space-y-3">
                      {analysis.improvedBullets.map((bullet, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-slate-500">
                              <strong>Before:</strong> {bullet.original}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleCopy(`bullet-${idx}`, bullet.improved)}
                              aria-label={`Copy improved bullet ${idx + 1}`}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              {copiedId === `bullet-${idx}` ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-700" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-1.5 font-semibold text-emerald-800">
                            <strong>Improved:</strong> {bullet.improved}
                          </p>
                          {bullet.reason && (
                            <p className="mt-1 text-slate-600">
                              <strong>Why this works:</strong> {bullet.reason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 3: LinkedIn & AI Summary */}
      {activeTab === 'linkedin' && (
        <div className="space-y-4">
          {summaryLoading && (
            <LoadingState message="Crafting your LinkedIn headline, About section, and resume summary..." />
          )}

          {!summaryLoading && !summaryData && !analysis?.linkedinGuidance && (
            <EmptyState
              icon={Linkedin}
              title="Generate your LinkedIn & Professional Summary"
              description="Use Groq AI to craft a crisp LinkedIn headline, About summary, and ATS keywords from your profile and Build & Showcase projects."
              action={
                <button
                  type="button"
                  onClick={() => handleGenerateSummary(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Summary &amp; LinkedIn
                </button>
              }
            />
          )}

          {!summaryLoading && (summaryData || analysis?.linkedinGuidance) && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">
                  LinkedIn Headline &amp; About
                </h3>
                <div className="mt-3 space-y-3 text-xs text-slate-700">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <strong>Headline</strong>
                      <button
                        type="button"
                        onClick={() => handleCopy('linkedin-headline', linkedinHeadline)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedId === 'linkedin-headline' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-1">{linkedinHeadline}</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <strong>About Section</strong>
                      <button
                        type="button"
                        onClick={() => handleCopy('linkedin-about', linkedinAbout)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedId === 'linkedin-about' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap">{linkedinAbout}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">
                  Resume Summary &amp; Keywords
                </h3>
                {summaryData?.resumeSummary && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <div className="flex items-center justify-between gap-2">
                      <strong>Resume Summary</strong>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('resume-summary', summaryData.resumeSummary)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedId === 'resume-summary' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-1">{summaryData.resumeSummary}</p>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(
                    summaryData?.topKeywords ||
                    analysis?.linkedinGuidance?.keywords ||
                    []
                  ).map((kw) => (
                    <span
                      key={kw}
                      className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
