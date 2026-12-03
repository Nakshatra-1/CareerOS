import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FolderGit2,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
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
import { buildProfileCacheKey, postAiEndpoint } from '../services/apiClient';

const PROJECT_STATUSES = ['Idea', 'In Progress', 'Completed'];

export function BuildPage() {
  const {
    careerOSState,
    profile,
    activeCareer,
    setProjectIdeasResult,
    addPortfolioProject,
    updatePortfolioProject,
    updateProjectStatus,
    removePortfolioProject,
  } = useCareer();

  const [activeTab, setActiveTab] = useState('portfolio');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [expandedIdeaId, setExpandedIdeaId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customStack, setCustomStack] = useState('');
  const [customHighlight, setCustomHighlight] = useState('');
  const [customStatus, setCustomStatus] = useState('Idea');

  useEffect(() => {
    if (!showAddModal) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal]);

  if (!profile) {
    return (
      <div className="space-y-6 animate-page-enter">
        <BlockPageHeader blockId="build" />
        <ProfileRequiredState
          title="Create your profile to track projects & showcase work"
          description="Generate project ideas tailored to your skills and target career, track build progress, and export a printable portfolio."
        />
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingProjectId(null);
    setCustomTitle('');
    setCustomDesc('');
    setCustomStack('');
    setCustomHighlight('');
    setCustomStatus('Idea');
    setShowAddModal(true);
  };

  const openEditModal = (project) => {
    setEditingProjectId(project.id);
    setCustomTitle(project.title || '');
    setCustomDesc(project.description || '');
    setCustomStack((project.techStack || []).join(', '));
    setCustomHighlight(project.highlight || '');
    setCustomStatus(project.status || 'Idea');
    setShowAddModal(true);
  };

  const projects = careerOSState?.build?.projects || [];
  const aiIdeas = careerOSState?.build?.aiIdeas || [];
  const targetRole = activeCareer || profile.careerGoals;
  const currentCacheKey = buildProfileCacheKey(profile, `projects:${targetRole}`);
  const isCacheFresh =
    careerOSState?.build?.cacheKey === currentCacheKey && aiIdeas.length > 0;

  const handleGenerateIdeas = async (forceRefresh = false) => {
    if (!forceRefresh && isCacheFresh) return;
    setLoading(true);
    setError(null);
    try {
      const result = await postAiEndpoint('/api/ai/projects', {
        profile,
        targetRole,
        forceRefresh,
      });
      setProjectIdeasResult(result.data, currentCacheKey);
    } catch (err) {
      setError(err.message || 'Unable to generate project ideas.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomProject = (e) => {
    e.preventDefault();
    if (!customTitle.trim() || !customDesc.trim()) return;
    const payload = {
      title: customTitle.trim(),
      description: customDesc.trim(),
      techStack: customStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      highlight: customHighlight.trim(),
      status: customStatus,
    };

    if (editingProjectId) {
      updatePortfolioProject(editingProjectId, payload);
    } else {
      addPortfolioProject(payload);
    }

    setEditingProjectId(null);
    setCustomTitle('');
    setCustomDesc('');
    setCustomStack('');
    setCustomHighlight('');
    setCustomStatus('Idea');
    setShowAddModal(false);
  };

  const getPrimaryAction = () => {
    if (activeTab === 'ideas') {
      return (
        <button
          type="button"
          onClick={() => handleGenerateIdeas(aiIdeas.length > 0)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44] disabled:opacity-50"
        >
          {aiIdeas.length > 0 ? (
            <>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerate Ideas
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Generate Project Ideas
            </>
          )}
        </button>
      );
    }
    if (activeTab === 'showcase') {
      return (
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44]"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / Export PDF
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={openCreateModal}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44]"
      >
        <Plus className="h-3.5 w-3.5" />
        Add Project
      </button>
    );
  };

  return (
    <div className="space-y-6 animate-page-enter">
      <BlockPageHeader blockId="build" action={getPrimaryAction()} />

      {/* Tabs */}
      <div
        role="tablist"
        className="flex flex-wrap gap-2 border-b border-[#F1E5D5]/10 pb-2 print:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'portfolio'}
          onClick={() => setActiveTab('portfolio')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'portfolio'
              ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
              : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
          }`}
        >
          My Portfolio ({projects.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ideas'}
          onClick={() => setActiveTab('ideas')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'ideas'
              ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
              : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
          }`}
        >
          AI Idea Generator ({aiIdeas.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'showcase'}
          onClick={() => setActiveTab('showcase')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'showcase'
              ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30'
              : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
          }`}
        >
          Showcase Mode
        </button>
      </div>

      {/* Tab 1: My Portfolio */}
      {activeTab === 'portfolio' && (
        <div className="space-y-4">
          {projects.length === 0 ? (
            <EmptyState
              icon={FolderGit2}
              title="No portfolio projects tracked yet"
              description="Add a custom project or switch to the AI Idea Generator tab to create tailored project ideas."
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab('ideas')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Open AI Idea Generator
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project, idx) => (
                <article
                  key={project.id}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  className="surface-card surface-card-hover flex flex-col justify-between rounded-2xl p-5 animate-card-enter"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-bold text-[#F1E5D5]">
                        {project.title}
                      </h2>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(project)}
                          aria-label={`Edit ${project.title}`}
                          className="rounded-lg p-1 text-[#B6A695] transition hover:bg-[#30231C] hover:text-[#F1E5D5]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePortfolioProject(project.id)}
                          aria-label={`Remove ${project.title}`}
                          className="rounded-lg p-1 text-[#B6A695] transition hover:bg-[#3A1F1A] hover:text-[#F1A391]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm text-[#B6A695]">
                      {project.description}
                    </p>
                    {project.highlight && (
                      <p className="mt-1.5 text-xs font-medium text-[#D99A52]">
                        Impact: {project.highlight}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.techStack?.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-[#F1E5D5]/10 bg-[#171411] px-2 py-0.5 text-xs font-medium text-[#E3D5C3]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#F1E5D5]/10 pt-3">
                    <label
                      htmlFor={`status-${project.id}`}
                      className="text-xs font-semibold text-[#8C7D6E]"
                    >
                      Status:
                    </label>
                    <select
                      id={`status-${project.id}`}
                      value={project.status}
                      onChange={(e) => updateProjectStatus(project.id, e.target.value)}
                      className="warm-input rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      {PROJECT_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: AI Idea Generator */}
      {activeTab === 'ideas' && (
        <div className="space-y-4">
          {error && (
            <ErrorState
              title="Could not generate project ideas"
              message={error}
              onRetry={() => handleGenerateIdeas(true)}
            />
          )}

          {loading && (
            <LoadingState message="Designing tailored portfolio project ideas with Groq AI..." />
          )}

          {!loading && aiIdeas.length === 0 && !error && (
            <EmptyState
              icon={Sparkles}
              title={`Generate project ideas for ${targetRole}`}
              description="Get problem statements, tech stacks, difficulty levels, and implementation steps matched to your skills."
              action={
                <button
                  type="button"
                  onClick={() => handleGenerateIdeas(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Project Ideas
                </button>
              }
            />
          )}

          {!loading && aiIdeas.length > 0 && (
            <div className="grid gap-4 md:grid-cols-3">
              {aiIdeas.map((idea) => {
                const alreadySaved = projects.some(
                  (p) => p.title.toLowerCase() === idea.title.toLowerCase()
                );
                const isExpanded = expandedIdeaId === (idea.id || idea.title);

                return (
                  <article
                    key={idea.id || idea.title}
                    className="surface-card surface-card-hover flex flex-col justify-between rounded-2xl p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-2.5 py-0.5 text-[11px] font-semibold text-[#D99A52]">
                          {idea.difficulty}
                        </span>
                        <span className="text-[11px] text-[#8C7D6E]">
                          {idea.estimatedTime}
                        </span>
                      </div>
                      <h2 className="mt-2.5 text-sm font-bold text-[#F1E5D5]">
                        {idea.title}
                      </h2>
                      <p className="mt-1 text-xs text-[#B6A695]">{idea.description}</p>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {idea.techStack?.slice(0, 4).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-[#F1E5D5]/10 bg-[#171411] px-2 py-0.5 text-[11px] font-medium text-[#E3D5C3]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      {isExpanded && (
                        <div className="mt-3 space-y-2 border-t border-[#F1E5D5]/10 pt-3 text-xs text-[#B6A695]">
                          <p>
                            <strong className="text-[#F1E5D5]">Problem:</strong>{' '}
                            {idea.problemStatement}
                          </p>
                          {idea.whyItHelps && (
                            <p>
                              <strong className="text-[#F1E5D5]">Why it helps:</strong>{' '}
                              {idea.whyItHelps}
                            </p>
                          )}
                          {idea.steps?.length > 0 && (
                            <div>
                              <strong className="text-[#F1E5D5]">Build Steps:</strong>
                              <ol className="mt-1 list-decimal space-y-1 pl-4">
                                {idea.steps.map((step) => (
                                  <li key={step}>{step}</li>
                                ))}
                              </ol>
                            </div>
                          )}
                          {idea.deliverables?.length > 0 && (
                            <div>
                              <strong className="text-[#F1E5D5]">Deliverables:</strong>
                              <ul className="mt-1 list-disc space-y-1 pl-4">
                                {idea.deliverables.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F1E5D5]/10 pt-3">
                      <button
                        type="button"
                        disabled={alreadySaved}
                        onClick={() => {
                          addPortfolioProject({
                            title: idea.title,
                            description: idea.description,
                            techStack: idea.techStack,
                            highlight: idea.whyItHelps,
                            status: 'Idea',
                          });
                        }}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          alreadySaved
                            ? 'border border-[#7CA978]/35 bg-[#2A3A28]/75 text-[#9CC997]'
                            : 'bg-[#B85C38] text-[#FFF8F0] hover:bg-[#C96A44]'
                        }`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {alreadySaved ? 'Saved' : 'Save Project'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIdeaId(isExpanded ? null : idea.id || idea.title)
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#D99A52] hover:underline"
                      >
                        {isExpanded ? (
                          <>
                            Less <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Steps <ChevronDown className="h-3.5 w-3.5" />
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
      )}

      {/* Tab 3: Printable Showcase Mode */}
      {activeTab === 'showcase' && (
        <section className="surface-card rounded-2xl p-8 print:border-0 print:bg-white print:p-0 print:text-slate-900 print:shadow-none">
          <div className="border-b border-[#F1E5D5]/10 pb-5 print:border-slate-200">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D99A52] print:text-amber-700">
              Student Portfolio Showcase
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#F1E5D5] print:text-slate-900">
              {profile.name}
            </h2>
            <p className="mt-1 text-sm text-[#B6A695] print:text-slate-600">
              {profile.degreeBranch} • {profile.college} • Class of{' '}
              {profile.graduationYear}
            </p>
            <p className="mt-2 text-sm text-[#E3D5C3] print:text-slate-700">
              {profile.careerGoals}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.skills?.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md border border-[#F1E5D5]/10 bg-[#171411] px-2.5 py-0.5 text-xs font-medium text-[#E3D5C3] print:border-slate-200 print:bg-slate-100 print:text-slate-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#8C7D6E] print:text-slate-500">
              Featured Projects ({projects.length})
            </h3>
            {projects.length === 0 ? (
              <p className="text-sm text-[#B6A695] print:text-slate-600">
                Add projects in My Portfolio to display them in your printable showcase.
              </p>
            ) : (
              projects.map((project) => (
                <div
                  key={project.id}
                  className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/70 p-4 print:border-slate-200 print:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-[#F1E5D5] print:text-slate-900">
                      {project.title}
                    </h4>
                    <span className="rounded-full border border-[#F1E5D5]/10 bg-[#30231C] px-2.5 py-0.5 text-xs font-semibold text-[#D99A52] print:bg-slate-100 print:text-slate-700">
                      {project.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#B6A695] print:text-slate-600">
                    {project.description}
                  </p>
                  {project.highlight && (
                    <p className="mt-1 text-xs font-medium text-[#D99A52] print:text-amber-700">
                      Impact: {project.highlight}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {project.techStack?.map((tech) => (
                      <span
                        key={tech}
                        className="rounded border border-[#F1E5D5]/10 bg-[#221A15] px-2 py-0.5 text-xs text-[#E3D5C3] print:bg-slate-100 print:text-slate-700"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* Add / Edit Custom Project Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs print:hidden"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#F1E5D5]/15 bg-[#221A15] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F1E5D5]/10 pb-3">
              <h2
                id="add-project-modal-title"
                className="text-base font-bold text-[#F1E5D5]"
              >
                {editingProjectId ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close project dialog"
                className="rounded-lg p-1 text-[#B6A695] hover:bg-[#30231C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomProject} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="custom-project-title"
                  className="block text-xs font-semibold text-[#B6A695]"
                >
                  Project Title *
                </label>
                <input
                  id="custom-project-title"
                  type="text"
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g., Campus Carpool Finder"
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-project-desc"
                  className="block text-xs font-semibold text-[#B6A695]"
                >
                  Description *
                </label>
                <textarea
                  id="custom-project-desc"
                  rows={2}
                  required
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="What problem does it solve?"
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-project-stack"
                  className="block text-xs font-semibold text-[#B6A695]"
                >
                  Tech Stack (comma-separated)
                </label>
                <input
                  id="custom-project-stack"
                  type="text"
                  value={customStack}
                  onChange={(e) => setCustomStack(e.target.value)}
                  placeholder="React, Node.js, Tailwind CSS"
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-project-highlight"
                  className="block text-xs font-semibold text-[#B6A695]"
                >
                  Key Outcome / Highlight (Optional)
                </label>
                <input
                  id="custom-project-highlight"
                  type="text"
                  value={customHighlight}
                  onChange={(e) => setCustomHighlight(e.target.value)}
                  placeholder="e.g., Used by 120+ classmates"
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-project-status"
                  className="block text-xs font-semibold text-[#B6A695]"
                >
                  Status
                </label>
                <select
                  id="custom-project-status"
                  value={customStatus}
                  onChange={(e) => setCustomStatus(e.target.value)}
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                >
                  {PROJECT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-[#F1E5D5]/15 px-4 py-2 text-xs font-semibold text-[#B6A695] hover:bg-[#30231C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                >
                  {editingProjectId ? 'Save Changes' : 'Save to Portfolio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
