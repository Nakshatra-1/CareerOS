import {
  DatabaseBackup,
  Menu,
  Pencil,
  RotateCcw,
  UserCheck,
  UserPlus,
} from 'lucide-react';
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
    isOnboarded,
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
  const pageTitle = currentBlock ? currentBlock.title : 'CareerOS Dashboard';

  return (
    <header className="sticky top-0 z-30 border-b border-[#F1E5D5]/10 bg-[#171411]/92 px-4 py-3 backdrop-blur-xs sm:px-6 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg border border-[#F1E5D5]/15 p-2 text-[#B6A695] hover:bg-[#30231C] hover:text-[#F1E5D5] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <p className="text-sm font-semibold text-[#F1E5D5]">{pageTitle}</p>
            <p className="text-xs text-[#8C7D6E]">
              {activeCareer
                ? `Target: ${activeCareer}`
                : isOnboarded
                  ? 'Select a target career in Discover'
                  : 'Explore live opportunities or create your profile'}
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
                ? 'border-[#7CA978]/35 bg-[#2A3A28]/70 text-[#9CC997]'
                : aiHealth.status === 'unconfigured'
                  ? 'border-[#D99A52]/35 bg-[#3B2916]/70 text-[#D99A52]'
                  : aiHealth.status === 'offline'
                    ? 'border-[#D96B52]/35 bg-[#3A1F1A]/70 text-[#F1A391]'
                    : 'border-[#F1E5D5]/15 bg-[#221A15] text-[#8C7D6E]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                aiHealth.status === 'ready'
                  ? 'bg-[#8EC089]'
                  : aiHealth.status === 'unconfigured'
                    ? 'bg-[#D99A52]'
                    : aiHealth.status === 'offline'
                      ? 'bg-[#D96B52]'
                      : 'bg-[#8C7D6E]'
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

          {!isOnboarded ? (
            <>
              {hasSavedPersonalProfile ? (
                <button
                  type="button"
                  onClick={resumePersonalProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#B85C38] px-3 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Resume ({savedPersonalProfile?.name})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCreatePersonalProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#B85C38] px-3 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Create Profile
                </button>
              )}
              <button
                type="button"
                onClick={startWithDemoProfile}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E5D5]/15 bg-[#221A15] px-3 py-1.5 text-xs font-medium text-[#F1E5D5] transition hover:border-[#D99A52]/40"
              >
                Demo Mode
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E5D5]/15 bg-[#221A15] px-3 py-1.5 text-xs font-medium text-[#F1E5D5] transition hover:border-[#D99A52]/40 hover:bg-[#30231C]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </button>

              {isDemoMode ? (
                <>
                  {hasSavedPersonalProfile ? (
                    <button
                      type="button"
                      onClick={resumePersonalProfile}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B85C38] px-3 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      My Profile ({savedPersonalProfile?.name})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onCreatePersonalProfile}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B85C38] px-3 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Create My Profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetDemoData}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D99A52]/30 bg-[#3B2916]/70 px-3 py-1.5 text-xs font-medium text-[#D99A52] transition hover:bg-[#3B2916]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Demo
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={startWithDemoProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E5D5]/15 bg-[#221A15] px-3 py-1.5 text-xs font-medium text-[#B6A695] transition hover:border-[#D99A52]/40 hover:text-[#F1E5D5]"
                >
                  Explore Demo
                </button>
              )}
            </>
          )}

          {onOpenBackupModal && (
            <button
              type="button"
              onClick={onOpenBackupModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E5D5]/15 bg-[#221A15] px-3 py-1.5 text-xs font-medium text-[#F1E5D5] transition hover:border-[#D99A52]/40 hover:bg-[#30231C]"
            >
              <DatabaseBackup className="h-3.5 w-3.5 text-[#D99A52]" />
              Backup
            </button>
          )}

          {isOnboarded && (
            <button
              type="button"
              onClick={() => {
                exitToOnboarding();
                navigate('/onboarding');
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#8C7D6E] transition hover:bg-[#221A15] hover:text-[#F1E5D5]"
            >
              Switch Profile
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
