import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AlertTriangle, Info, RefreshCw } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ProfileModal } from '../profile/ProfileModal';
import { BackupModal } from '../profile/BackupModal';
import { useCareer } from '../../context/CareerContext';
import { fetchBackendHealth } from '../../services/apiClient';

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalState, setProfileModalState] = useState({
    open: false,
    mode: 'edit',
  });
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [aiHealth, setAiHealth] = useState({
    status: 'checking',
    aiConfigured: false,
  });
  const [healthBannerDismissed, setHealthBannerDismissed] = useState(false);

  const { pathname } = useLocation();
  const { isDemoMode, hasSavedPersonalProfile, resumePersonalProfile, resetDemoData } =
    useCareer();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  const checkHealth = useCallback(async () => {
    setAiHealth((prev) => ({ ...prev, status: 'checking' }));
    try {
      const data = await fetchBackendHealth();
      if (data?.ok && data?.aiConfigured) {
        setAiHealth({ status: 'ready', aiConfigured: true });
      } else {
        setAiHealth({ status: 'unconfigured', aiConfigured: false });
      }
    } catch {
      setAiHealth({ status: 'offline', aiConfigured: false });
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return (
    <div className="flex min-h-screen bg-[#171411] text-[#F1E5D5]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onEditProfile={() =>
            setProfileModalState({ open: true, mode: 'edit' })
          }
          onCreatePersonalProfile={() =>
            setProfileModalState({ open: true, mode: 'create' })
          }
          onOpenBackupModal={() => setBackupModalOpen(true)}
          aiHealth={aiHealth}
        />

        {(aiHealth.status === 'offline' || aiHealth.status === 'unconfigured') &&
          !healthBannerDismissed && (
            <div className="border-b border-[#D96B52]/30 bg-[#3A1F1A]/85 px-4 py-2 text-xs text-[#F1E5D5] sm:px-6 print:hidden">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#D99A52]" />
                  <span>
                    {aiHealth.status === 'offline'
                      ? 'Backend server is currently unreachable. Local profile tracking, projects, and saved applications still work.'
                      : 'Groq AI features are not configured on the server yet (GROQ_API_KEY missing). Live job browsing and local tracking remain active.'}
                  </span>
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={checkHealth}
                    className="inline-flex items-center gap-1 font-semibold text-[#D99A52] underline-offset-2 hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => setHealthBannerDismissed(true)}
                    className="font-semibold text-[#B6A695] underline-offset-2 hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

        {isDemoMode && (
          <div className="border-b border-[#D99A52]/25 bg-[#3B2916]/75 px-4 py-2 text-xs text-[#EEDCC5] sm:px-6 print:hidden">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-[#D99A52]" />
                <span>
                  <strong>Demo Mode:</strong> Exploring with pre-seeded demo student
                  profile (Aarav Sharma). Your personal profile stays separate.
                </span>
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (hasSavedPersonalProfile) {
                      resumePersonalProfile();
                    } else {
                      setProfileModalState({ open: true, mode: 'create' });
                    }
                  }}
                  className="font-semibold text-[#D99A52] underline-offset-2 hover:underline"
                >
                  {hasSavedPersonalProfile ? 'Return to My Profile' : 'Create My Profile'}
                </button>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="font-semibold text-[#F1E5D5] underline-offset-2 hover:underline"
                >
                  Reset Demo
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet
            context={{
              openEditProfile: () =>
                setProfileModalState({ open: true, mode: 'edit' }),
              openCreateProfile: () =>
                setProfileModalState({ open: true, mode: 'create' }),
            }}
          />
        </main>
      </div>

      <ProfileModal
        isOpen={profileModalState.open}
        mode={profileModalState.mode}
        onClose={() => setProfileModalState({ open: false, mode: 'edit' })}
      />

      <BackupModal
        isOpen={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
      />
    </div>
  );
}
