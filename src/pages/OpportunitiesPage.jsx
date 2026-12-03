import { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Info } from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';

const CATEGORIES = [
  'All',
  'Hackathon',
  'Competition',
  'Scholarship',
  'Student Programme',
  'Workshop',
];

const OPP_STATUSES = ['None', 'Saved', 'Applied', 'Completed'];

export function OpportunitiesPage() {
  const { careerOSState, setOpportunityStatus } = useCareer();
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);

  const items = careerOSState?.opportunities?.items || [];
  const statusById = careerOSState?.opportunities?.statusById || {};

  const filtered =
    categoryFilter === 'All'
      ? items
      : items.filter((item) => item.category === categoryFilter);

  return (
    <div className="space-y-6">
      <BlockPageHeader blockId="opportunities" />

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Sample Data:</strong> Opportunities below are curated sample entries
          for demonstration—not live scraped listings. Your saved/applied statuses
          persist locally.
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

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                      {item.category}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                      Sample Data
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">{item.mode}</span>
                </div>

                <h2 className="mt-3 text-base font-bold text-slate-900">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {item.deadline}
                </p>

                {isExpanded && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <p>{item.summary}</p>
                    <p>
                      <strong className="text-slate-800">Eligibility:</strong>{' '}
                      {item.eligibility}
                    </p>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                      >
                        Official Website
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
            </article>
          );
        })}
      </div>
    </div>
  );
}
