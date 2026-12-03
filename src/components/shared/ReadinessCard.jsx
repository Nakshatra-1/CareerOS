import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  TrendingUp,
} from 'lucide-react';

const STATUS_STYLES = {
  ready: {
    pill: 'bg-[#2A3A28]/80 text-[#9CC997] border-[#7CA978]/35',
    icon: CheckCircle2,
    iconClass: 'text-[#8EC089]',
  },
  partial: {
    pill: 'bg-[#3B2916]/80 text-[#D99A52] border-[#D99A52]/35',
    icon: AlertCircle,
    iconClass: 'text-[#D99A52]',
  },
  missing: {
    pill: 'bg-[#1A1410] text-[#8C7D6E] border-[#F1E5D5]/10',
    icon: Circle,
    iconClass: 'text-[#8C7D6E]',
  },
};

export function ReadinessCard({ readiness, onCreateProfile }) {
  if (!readiness) return null;

  const progressRatio = Math.round(
    (readiness.completedPillars / Math.max(1, readiness.totalPillars)) * 100
  );

  return (
    <section
      aria-label="Career Readiness Engine"
      className="surface-card rounded-2xl p-6 animate-card-enter"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1E5D5]/10 pb-5">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D99A52]/30 bg-[#30231C] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#D99A52]">
              <TrendingUp className="h-3.5 w-3.5" />
              Career Readiness Engine
            </span>
            <span className="rounded-full border border-[#F1E5D5]/15 bg-[#171411] px-3 py-1 text-xs font-semibold text-[#F1E5D5]">
              {readiness.statusLabel}
            </span>
          </div>

          <h2 className="mt-3 text-lg font-bold text-[#F1E5D5] sm:text-xl">
            {readiness.completedPillars} of {readiness.totalPillars} readiness pillars complete
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#B6A695] sm:text-sm">
            Calculated directly from your saved profile, target role, roadmap
            milestones, skills, portfolio projects, resume audit, and real
            applications—never an arbitrary score.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#B6A695]">Pillar coverage</span>
            <span className="font-bold text-[#D99A52]">{progressRatio}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#171411] ring-1 ring-[#F1E5D5]/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#B85C38] to-[#D99A52] transition-all duration-500"
              style={{ width: `${progressRatio}%` }}
            />
          </div>
          {readiness.isProfileIncomplete && onCreateProfile && (
            <button
              type="button"
              onClick={onCreateProfile}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#B85C38] px-3.5 py-2 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
            >
              <Compass className="h-3.5 w-3.5" />
              Complete Profile
            </button>
          )}
        </div>
      </div>

      {/* 6 Transparent Pillars */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {readiness.pillars.map((pillar) => {
          const style = STATUS_STYLES[pillar.status] || STATUS_STYLES.missing;
          const Icon = style.icon;
          return (
            <Link
              key={pillar.id}
              to={pillar.to}
              className="group flex flex-col justify-between rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/80 p-4 transition hover:border-[#D99A52]/40 hover:bg-[#1E1814]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-4 w-4 shrink-0 ${style.iconClass}`} />
                    <h3 className="text-xs font-bold text-[#F1E5D5]">
                      {pillar.label}
                    </h3>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${style.pill}`}
                  >
                    {pillar.status === 'ready'
                      ? 'Ready'
                      : pillar.status === 'partial'
                        ? 'In Progress'
                        : 'Missing'}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#B6A695]">
                  {pillar.detail}
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D99A52] group-hover:underline">
                {pillar.cta}
                <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          );
        })}
      </div>

      {/* Strengths, Skill Gaps, Next Steps */}
      {(readiness.strengths.length > 0 ||
        readiness.skillGaps.length > 0 ||
        readiness.nextSteps.length > 0) && (
        <div className="mt-5 grid gap-4 border-t border-[#F1E5D5]/10 pt-5 lg:grid-cols-3">
          <div className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8EC089]">
              Observed Strengths
            </h3>
            {readiness.strengths.length === 0 ? (
              <p className="mt-2 text-xs text-[#8C7D6E]">
                Add skills, complete projects, or log achievements to surface your
                strengths here.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs text-[#F1E5D5]">
                {readiness.strengths.map((item) => (
                  <li key={item} className="leading-relaxed">
                    • {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#D99A52]">
              Identified Skill Gaps
            </h3>
            {readiness.skillGaps.length === 0 ? (
              <p className="mt-2 text-xs text-[#8C7D6E]">
                Run Skill-Gap Analysis in Learn &amp; Upskill or Role Fit in Jobs to
                identify missing skills.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs text-[#F1E5D5]">
                {readiness.skillGaps.map((gap) => (
                  <li key={gap.skill} className="flex items-center justify-between gap-2">
                    <span className="truncate">• {gap.skill}</span>
                    <span className="shrink-0 rounded bg-[#30231C] px-1.5 py-0.5 text-[10px] font-semibold text-[#D99A52]">
                      {gap.priority}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411]/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#B85C38]">
              Recommended Next Steps
            </h3>
            <ul className="mt-2 space-y-2 text-xs">
              {readiness.nextSteps.map((step) => (
                <li key={step.title}>
                  <Link
                    to={step.to}
                    className="group block rounded-lg border border-[#F1E5D5]/10 bg-[#221A15] p-2.5 transition hover:border-[#D99A52]/40"
                  >
                    <p className="font-semibold text-[#F1E5D5] group-hover:text-[#D99A52]">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#B6A695]">
                      {step.description}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
