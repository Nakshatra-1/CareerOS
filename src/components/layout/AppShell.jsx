import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Info } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ProfileModal } from '../profile/ProfileModal';
import { useCareer } from '../../context/CareerContext';

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalState, setProfileModalState] = useState({
    open: false,
    mode: 'edit',
  });
  const { isDemoMode, hasSavedPersonalProfile, resumePersonalProfile, resetDemoData } =
    useCareer();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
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
        />

        {isDemoMode && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 sm:px-6 print:hidden">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong>Demo Mode:</strong> Exploring with pre-seeded sample student
                  data (Aarav Sharma). Your personal profile stays separate.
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
                  className="font-semibold text-teal-700 underline-offset-2 hover:underline"
                >
                  {hasSavedPersonalProfile ? 'Return to My Profile' : 'Create My Profile'}
                </button>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="font-semibold text-amber-800 underline-offset-2 hover:underline"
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
    </div>
  );
}
