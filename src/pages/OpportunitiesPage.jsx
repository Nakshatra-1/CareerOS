import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import { ErrorState, LoadingState } from '../components/shared/StateFeedback';
import { buildProfileCacheKey, postAiEndpoint } from '../services/apiClient';
import {
  copyTextToClipboard,
  validateDateInput,
  validateHttpUrl,
} from '../utils/careerUtils';

const CATEGORIES = [
  'All',
  'Hackathon',
  'Competition',
  'Scholarship',
  'Student Programme',
  'Workshop',
];

const CUSTOM_CATEGORIES = CATEGORIES.filter((c) => c !== 'All');
const OPP_STATUSES = ['None', 'Saved', 'Applied', 'Completed'];

const EMPTY_FORM = {
  title: '',
  organization: '',
  category: 'Hackathon',
  deadline: '',
  description: '',
  url: '',
  status: 'Saved',
};

export function OpportunitiesPage() {
  const {
    profile,
    careerOSState,
    completedSkills,
    setOpportunityStatus,
    addCustomOpportunity,
    updateCustomOpportunity,
    deleteCustomOpportunity,
    setOpportunityPitchResult,
  } = useCareer();

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [pitchOppId, setPitchOppId] = useState(null);
  const [pitchLoading, setPitchLoading] = useState(false);
  const [pitchError, setPitchError] = useState(null);
  const [copiedPitch, setCopiedPitch] = useState(false);

  const sampleItems = careerOSState?.opportunities?.items || [];
  const customItems = careerOSState?.opportunities?.customItems || [];
  const statusById = careerOSState?.opportunities?.statusById || {};
  const pitchesById = careerOSState?.opportunities?.pitchesById || {};
  const projects = careerOSState?.build?.projects || [];

  const allItems = [...customItems, ...sampleItems];
  const filtered =
    categoryFilter === 'All'
      ? allItems
      : allItems.filter((item) => item.category === categoryFilter);

  useEffect(() => {
    if (!modalOpen && !pitchOppId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (modalOpen) setModalOpen(false);
        if (pitchOppId) setPitchOppId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, pitchOppId]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      organization: item.organization || '',
      category: item.category || 'Hackathon',
      deadline: item.deadline || '',
      description: item.description || item.summary || '',
      url: item.url || '',
      status: statusById[item.id] || 'Saved',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveOpportunity = (e) => {
    e.preventDefault();
    const title = form.title.trim();
    const organization = form.organization.trim();
    const description = form.description.trim();

    if (!title || !organization || !description) {
      setFormError('Please provide title, organisation, and description.');
      return;
    }

    const dateCheck = validateDateInput(form.deadline, { required: true });
    if (!dateCheck.valid) {
      setFormError(dateCheck.error);
      return;
    }

    const urlCheck = validateHttpUrl(form.url, { required: true });
    if (!urlCheck.valid) {
      setFormError(urlCheck.error);
      return;
    }

    const payload = {
      title,
      organization,
      category: form.category,
      deadline: dateCheck.value,
      description,
      url: urlCheck.value,
      status: form.status,
    };

    if (editingId) {
      updateCustomOpportunity(editingId, payload);
    } else {
      addCustomOpportunity(payload);
    }

    setFormError('');
    setModalOpen(false);
  };

  const activePitchOpp = allItems.find((item) => item.id === pitchOppId) || null;
  const activePitchEntry = pitchOppId ? pitchesById[pitchOppId] : null;

  const getPitchCacheKey = (item) =>
    buildProfileCacheKey(
      profile,
      `opp-pitch:${item.id}:${item.title}:${item.organization || ''}:${item.description || item.summary || ''}:${completedSkills.join(',')}`
    );

  const handleGeneratePitch = async (item, forceRefresh = false) => {
    setPitchOppId(item.id);
    setPitchError(null);
    setCopiedPitch(false);

    const cacheKey = getPitchCacheKey(item);
    const existing = pitchesById[item.id];
    if (!forceRefresh && existing?.data && existing.cacheKey === cacheKey) {
      return;
    }

    setPitchLoading(true);
    try {
      const result = await postAiEndpoint('/api/ai/opportunity-pitch', {
        profile,
        opportunity: {
          title: item.title,
          organization: item.organization || '',
          category: item.category,
          deadline: item.deadline,
          description: item.description || item.summary || '',
        },
        completedSkills,
        projects,
        forceRefresh,
      });
      setOpportunityPitchResult(item.id, result.data, cacheKey);
    } catch (err) {
      setPitchError(err.message || 'Unable to generate application pitch.');
    } finally {
      setPitchLoading(false);
    }
  };

  const handleCopyPitch = async () => {
    const pitchText = activePitchEntry?.data?.applicationPitch;
    if (!pitchText) return;
    const ok = await copyTextToClipboard(pitchText);
    if (ok) {
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <BlockPageHeader
        blockId="opportunities"
        action={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Opportunity
          </button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Your Entries + Sample Data:</strong> Add your own hackathons,
          scholarships, or student programmes above, or track the curated{' '}
          <strong>Sample Data</strong> listings below. Generate a personalised AI
          application pitch for any opportunity.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              categoryFilter === cat
                ? 'bg-teal-700 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => {
          const status = statusById[item.id] || 'None';
          const isExpanded = expandedId === item.id;
          const isSample = Boolean(item.isSample);
          const safeUrl = validateHttpUrl(item.url);
          const hasPitch = Boolean(pitchesById[item.id]?.data);

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                      {item.category}
                    </span>
                    {isSample ? (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                        Sample Data
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        Custom Entry
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {!isSample && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.title}`}
                          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCustomOpportunity(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-lg p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {item.mode && (
                      <span className="text-xs text-slate-500">{item.mode}</span>
                    )}
                  </div>
                </div>

                <h2 className="mt-3 text-base font-bold text-slate-900">{item.title}</h2>
                {item.organization && (
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    {item.organization}
                  </p>
                )}
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Deadline: {item.deadline}
                </p>

                {isExpanded && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <p>{item.description || item.summary}</p>
                    {item.eligibility && (
                      <p>
                        <strong className="text-slate-800">Eligibility:</strong>{' '}
                        {item.eligibility}
                      </p>
                    )}
                    {safeUrl.valid && safeUrl.value && (
                      <a
                        href={safeUrl.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                      >
                        Application Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor={`opp-status-${item.id}`}
                    className="text-xs font-semibold text-slate-500"
                  >
                    Status:
                  </label>
                  <select
                    id={`opp-status-${item.id}`}
                    value={status}
                    onChange={(e) => setOpportunityStatus(item.id, e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-teal-700"
                  >
                    {OPP_STATUSES.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 'None' ? 'Not Saved' : opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGeneratePitch(item, false)}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/80 transition hover:bg-indigo-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {hasPitch ? 'View AI Pitch' : 'AI Pitch'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    {isExpanded ? (
                      <>
                        Hide <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Details <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Custom Opportunity Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="opp-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 id="opp-modal-title" className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Opportunity' : 'Add Opportunity'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close opportunity dialog"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOpportunity} className="mt-4 space-y-3">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="opp-title"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Title *
                </label>
                <input
                  id="opp-title"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Smart India Hackathon 2026"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="opp-org"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Organisation *
                  </label>
                  <input
                    id="opp-org"
                    type="text"
                    required
                    value={form.organization}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, organization: e.target.value }))
                    }
                    placeholder="e.g., Ministry of Education"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="opp-category"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Category
                  </label>
                  <select
                    id="opp-category"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  >
                    {CUSTOM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="opp-deadline"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Deadline *
                  </label>
                  <input
                    id="opp-deadline"
                    type="date"
                    required
                    value={form.deadline}
                    onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="opp-status"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Status
                  </label>
                  <select
                    id="opp-status"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                  >
                    {OPP_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st === 'None' ? 'Not Saved' : st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="opp-url"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Application URL *
                </label>
                <input
                  id="opp-url"
                  type="url"
                  required
                  value={form.url}
                  onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="https://example.com/apply"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="opp-description"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Description *
                </label>
                <textarea
                  id="opp-description"
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Key eligibility, theme, or submission requirements..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  {editingId ? 'Save Changes' : 'Save Opportunity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Application Pitch Modal */}
      {pitchOppId && activePitchOpp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="opp-pitch-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  AI Application Preparation
                </p>
                <h2
                  id="opp-pitch-modal-title"
                  className="mt-0.5 text-base font-bold text-slate-900"
                >
                  {activePitchOpp.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pitchLoading}
                  onClick={() => handleGeneratePitch(activePitchOpp, true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${pitchLoading ? 'animate-spin' : ''}`}
                  />
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={() => setPitchOppId(null)}
                  aria-label="Close application pitch dialog"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {pitchError && (
                <ErrorState
                  title="Could not generate application pitch"
                  message={pitchError}
                  onRetry={() => handleGeneratePitch(activePitchOpp, true)}
                />
              )}

              {pitchLoading && (
                <LoadingState message="Drafting your personalised application pitch with Groq AI..." />
              )}

              {!pitchLoading && !pitchError && activePitchEntry?.data && (
                <>
                  <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-slate-800">
                    <strong className="text-teal-800">Why You Fit:</strong>{' '}
                    {activePitchEntry.data.fitSummary}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Personalised Application Pitch
                      </h3>
                      <button
                        type="button"
                        onClick={handleCopyPitch}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedPitch ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Pitch
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                      {activePitchEntry.data.applicationPitch}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Key Talking Points
                      </h3>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
                        {activePitchEntry.data.keyTalkingPoints?.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Prep Checklist
                      </h3>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
                        {activePitchEntry.data.prepChecklist?.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
