import { DatabaseBackup, Menu, Pencil, RotateCcw, UserCheck, UserPlus } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CAREER_BLOCKS } from '../../data/careerBlocks';
import { useCareer } from '../../context/CareerContext';

export function TopBar({
  onOpenMobileMenu,
  onEditProfile,
  onCreatePersonalProfile,
  onOpenBackupModal,
  aiHealth = { status: 'checking', aiConfigured: false },
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    activeCareer,
    isDemoMode,
    savedPersonalProfile,
    hasSavedPersonalProfile,
    resumePersonalProfile,
    resetDemoData,
    startWithDemoProfile,
    exitToOnboarding,
  } = useCareer();

  const currentBlock = CAREER_BLOCKS.find((block) => block.path === pathname);
  const pageTitle = currentBlock ? currentBlock.title : 'Opening Dashboard';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <p className="text-sm font-semibold text-slate-900">{pageTitle}</p>
            <p className="text-xs text-slate-600">
              {activeCareer ? `Target: ${activeCareer}` : 'Select a target career in Discover'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            title={
              aiHealth.status === 'ready'
                ? 'Backend AI service connected'
                : aiHealth.status === 'unconfigured'
                  ? 'Backend connected, but GROQ_API_KEY is not configured'
                  : aiHealth.status === 'offline'
                    ? 'Backend AI server unreachable'
                    : 'Checking AI backend status'
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              aiHealth.status === 'ready'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : aiHealth.status === 'unconfigured'
                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                  : aiHealth.status === 'offline'
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                aiHealth.status === 'ready'
                  ? 'bg-emerald-600'
                  : aiHealth.status === 'unconfigured'
                    ? 'bg-amber-600'
                    : aiHealth.status === 'offline'
                      ? 'bg-red-600'
                      : 'bg-slate-400'
              }`}
            />
            {aiHealth.status === 'ready'
              ? 'AI Ready'
              : aiHealth.status === 'unconfigured'
                ? 'AI Key Missing'
                : aiHealth.status === 'offline'
                  ? 'AI Offline'
                  : 'AI Checking'}
          </span>

          {isDemoMode ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              Demo Mode
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Personal Profile
            </span>
          )}

          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Profile
          </button>

          {onOpenBackupModal && (
            <button
              type="button"
              onClick={onOpenBackupModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <DatabaseBackup className="h-3.5 w-3.5" />
              Backup
            </button>
          )}

          {isDemoMode ? (
            <>
              {hasSavedPersonalProfile ? (
                <button
                  type="button"
                  onClick={resumePersonalProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  My Profile ({savedPersonalProfile?.name})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCreatePersonalProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Create My Profile
                </button>
              )}
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 transition hover:bg-amber-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={startWithDemoProfile}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Explore Demo
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              exitToOnboarding();
              navigate('/');
            }}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Switch Profile
          </button>
        </div>
      </div>
    </header>
  );
}
