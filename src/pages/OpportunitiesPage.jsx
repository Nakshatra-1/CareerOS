import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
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
import { OFFICIAL_OPPORTUNITY_PLATFORMS } from '../data/seedData';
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
  const { openCreateProfile } = useOutletContext() || {};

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

  const directoryItems =
    careerOSState?.opportunities?.items || OFFICIAL_OPPORTUNITY_PLATFORMS;
  const customItems = careerOSState?.opportunities?.customItems || [];
  const statusById = careerOSState?.opportunities?.statusById || {};
  const pitchesById = careerOSState?.opportunities?.pitchesById || {};
  const projects = careerOSState?.build?.projects || [];

  const allItems = [...customItems, ...directoryItems];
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
    if (!profile) {
      openCreateProfile?.();
      return;
    }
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
    if (!profile) {
      openCreateProfile?.();
      return;
    }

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
    <div className="space-y-6 animate-page-enter">
      <BlockPageHeader
        blockId="opportunities"
        subtitle="Official hackathon, scholarship, competition, and workshop directories—plus your own tracked events and AI application pitches."
        action={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Opportunity
          </button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-[#D99A52]/30 bg-[#3B2916]/60 p-4 text-xs text-[#EEDCC5]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D99A52]" />
        <p>
          <strong>Official Platform Directories + Your Events:</strong> Because
          external hackathon and scholarship portals do not provide one unified live
          feed, CareerOS never invents event dates or deadlines. Browse verified
          official platforms below for live dates, or add specific events you are
          applying to with <strong>Add Opportunity</strong>.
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
                ? 'bg-[#B85C38] text-[#FFF8F0]'
                : 'border border-[#F1E5D5]/15 bg-[#221A15] text-[#B6A695] hover:text-[#F1E5D5]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item, idx) => {
          const status = statusById[item.id] || 'None';
          const isExpanded = expandedId === item.id;
          const isDirectory = Boolean(item.isDirectoryPlatform);
          const safeUrl = validateHttpUrl(item.url);
          const hasPitch = Boolean(pitchesById[item.id]?.data);

          return (
            <article
              key={item.id}
              style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
              className="surface-card surface-card-hover flex flex-col justify-between rounded-2xl p-5 animate-card-enter"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-2.5 py-0.5 text-xs font-semibold text-[#D99A52]">
                      {item.category}
                    </span>
                    {isDirectory ? (
                      <span className="rounded-full border border-[#F1E5D5]/15 bg-[#171411] px-2.5 py-0.5 text-[11px] font-medium text-[#B6A695]">
                        Official Platform
                      </span>
                    ) : (
                      <span className="rounded-full border border-[#7CA978]/35 bg-[#2A3A28]/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#9CC997]">
                        Your Event
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {!isDirectory && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.title}`}
                          className="rounded-lg p-1 text-[#B6A695] transition hover:bg-[#30231C] hover:text-[#F1E5D5]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCustomOpportunity(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-lg p-1 text-[#B6A695] transition hover:bg-[#3A1F1A] hover:text-[#F1A391]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {item.mode && (
                      <span className="text-xs text-[#8C7D6E]">{item.mode}</span>
                    )}
                  </div>
                </div>

                <h2 className="mt-3 text-base font-bold text-[#F1E5D5]">
                  {item.title}
                </h2>
                {item.organization && (
                  <p className="mt-0.5 text-xs font-medium text-[#D99A52]">
                    {item.organization}
                  </p>
                )}
                <p className="mt-1 text-xs font-medium text-[#8C7D6E]">
                  {isDirectory ? `Schedule: ${item.deadline}` : `Deadline: ${item.deadline}`}
                </p>

                {isExpanded && (
                  <div className="mt-3 space-y-2 border-t border-[#F1E5D5]/10 pt-3 text-xs text-[#B6A695]">
                    <p>{item.description || item.summary}</p>
                    {item.eligibility && (
                      <p>
                        <strong className="text-[#F1E5D5]">Eligibility:</strong>{' '}
                        {item.eligibility}
                      </p>
                    )}
                    {safeUrl.valid && safeUrl.value && (
                      <a
                        href={safeUrl.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#D99A52] hover:underline"
                      >
                        Official Website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1E5D5]/10 pt-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor={`opp-status-${item.id}`}
                    className="text-xs font-semibold text-[#8C7D6E]"
                  >
                    Status:
                  </label>
                  <select
                    id={`opp-status-${item.id}`}
                    value={status}
                    onChange={(e) => {
                      if (!profile) {
                        openCreateProfile?.();
                        return;
                      }
                      setOpportunityStatus(item.id, e.target.value);
                    }}
                    className="warm-input rounded-xl px-3 py-1.5 text-xs font-semibold"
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
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D99A52]/30 bg-[#30231C] px-2.5 py-1.5 text-xs font-semibold text-[#D99A52] transition hover:bg-[#3A2B22]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {hasPitch ? 'View AI Pitch' : 'AI Pitch'}
                  </button>

                  {safeUrl.valid && safeUrl.value && (
                    <a
                      href={safeUrl.value}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-[#F1E5D5]/15 bg-[#171411] px-2.5 py-1.5 text-xs font-semibold text-[#F1E5D5] hover:border-[#D99A52]/40"
                    >
                      Visit
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B6A695] hover:text-[#F1E5D5]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#F1E5D5]/15 bg-[#221A15] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F1E5D5]/10 pb-3">
              <h2 id="opp-modal-title" className="text-base font-bold text-[#F1E5D5]">
                {editingId ? 'Edit Opportunity' : 'Add Opportunity'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close opportunity dialog"
                className="rounded-lg p-1 text-[#B6A695] hover:bg-[#30231C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOpportunity} className="mt-4 space-y-3">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#D96B52]/40 bg-[#3A1F1A] px-3.5 py-2 text-xs text-[#F1A391]"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="opp-title"
                  className="block text-xs font-semibold text-[#B6A695]"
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
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="opp-org"
                    className="block text-xs font-semibold text-[#B6A695]"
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
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="opp-category"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Category
                  </label>
                  <select
                    id="opp-category"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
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
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Deadline *
                  </label>
                  <input
                    id="opp-deadline"
                    type="date"
                    required
                    value={form.deadline}
                    onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="opp-status"
                    className="block text-xs font-semibold text-[#B6A695]"
                  >
                    Status
                  </label>
                  <select
                    id="opp-status"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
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
                  className="block text-xs font-semibold text-[#B6A695]"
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
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="opp-description"
                  className="block text-xs font-semibold text-[#B6A695]"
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
                  className="warm-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#F1E5D5]/15 px-4 py-2 text-xs font-semibold text-[#B6A695] hover:bg-[#30231C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#F1E5D5]/15 bg-[#221A15] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#F1E5D5]/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D99A52]">
                  AI Application Preparation
                </p>
                <h2
                  id="opp-pitch-modal-title"
                  className="mt-0.5 text-base font-bold text-[#F1E5D5]"
                >
                  {activePitchOpp.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pitchLoading}
                  onClick={() => handleGeneratePitch(activePitchOpp, true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#F1E5D5]/15 px-3 py-1.5 text-xs font-semibold text-[#F1E5D5] hover:bg-[#30231C] disabled:opacity-50"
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
                  className="rounded-lg p-1 text-[#B6A695] hover:bg-[#30231C]"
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
                  <div className="rounded-xl border border-[#D99A52]/30 bg-[#30231C]/70 p-4 text-xs text-[#F1E5D5]">
                    <strong className="text-[#D99A52]">Why You Fit:</strong>{' '}
                    {activePitchEntry.data.fitSummary}
                  </div>

                  <div className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#B6A695]">
                        Personalised Application Pitch
                      </h3>
                      <button
                        type="button"
                        onClick={handleCopyPitch}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#F1E5D5]/15 bg-[#221A15] px-2.5 py-1 text-xs font-semibold text-[#F1E5D5] hover:border-[#D99A52]/40"
                      >
                        {copiedPitch ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#8EC089]" />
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
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#E3D5C3]">
                      {activePitchEntry.data.applicationPitch}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#D99A52]">
                        Key Talking Points
                      </h3>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[#E3D5C3]">
                        {activePitchEntry.data.keyTalkingPoints?.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#8EC089]">
                        Prep Checklist
                      </h3>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[#E3D5C3]">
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
