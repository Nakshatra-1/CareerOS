import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  DatabaseBackup,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { DEMO_PROFILE, EMPTY_PROFILE } from '../data/seedData';
import { ProfileForm } from '../components/profile/ProfileForm';
import { BackupModal } from '../components/profile/BackupModal';

export function OnboardingPage() {
  const {
    savedPersonalProfile,
    hasSavedPersonalProfile,
    startWithPersonalProfile,
    resumePersonalProfile,
    startWithDemoProfile,
  } = useCareer();
  const [backupOpen, setBackupOpen] = useState(false);
  const navigate = useNavigate();

  const handlePersonalSubmit = (profileData) => {
    startWithPersonalProfile(profileData);
    navigate('/dashboard');
  };

  const handleResumePersonal = () => {
    resumePersonalProfile();
    navigate('/dashboard');
  };

  const handleDemoStart = () => {
    startWithDemoProfile();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#171411] px-4 py-10 text-[#F1E5D5] sm:px-6 lg:px-8 animate-page-enter">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D99A52] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </div>

        <header className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D99A52]/30 bg-[#30231C] px-3.5 py-1 text-xs font-semibold text-[#D99A52]">
            <Compass className="h-3.5 w-3.5" />
            CareerOS • Personal Career Companion
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#F1E5D5] sm:text-4xl">
            Set up your student career workspace
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm text-[#B6A695] sm:text-base">
            No login or account required. Create your profile or explore the demo
            profile—everything persists locally in your browser.
          </p>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Option A: Create My Profile */}
          <section className="surface-card rounded-2xl p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-start gap-3 border-b border-[#F1E5D5]/10 pb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D99A52]/30 bg-[#30231C] text-[#D99A52]">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#D99A52]">
                  Option 1
                </span>
                <h2 className="text-xl font-bold text-[#F1E5D5]">
                  Create My Profile
                </h2>
                <p className="mt-1 text-sm text-[#B6A695]">
                  Personalise Discover, Roadmap, Learn, Projects, Resume, Readiness,
                  and your AI Career Agent.
                </p>
              </div>
            </div>

            {hasSavedPersonalProfile && savedPersonalProfile && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#7CA978]/35 bg-[#2A3A28]/70 px-4 py-3 text-sm">
                <div className="flex items-center gap-2 text-[#E5F2E4]">
                  <UserCheck className="h-4 w-4 shrink-0 text-[#8EC089]" />
                  <span>
                    Saved personal profile found:{' '}
                    <strong>{savedPersonalProfile.name}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResumePersonal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#B85C38] px-3.5 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
                >
                  Continue as {savedPersonalProfile.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="mt-5">
              <ProfileForm
                key={savedPersonalProfile?.name || 'empty-personal'}
                idPrefix="onboarding"
                initialProfile={savedPersonalProfile || EMPTY_PROFILE}
                submitLabel={
                  hasSavedPersonalProfile
                    ? 'Update Profile & Open Dashboard'
                    : 'Save Profile & Open Dashboard'
                }
                onSubmit={handlePersonalSubmit}
              />
            </div>
          </section>

          {/* Option B: Explore Demo */}
          <section className="surface-card flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-start gap-3 border-b border-[#F1E5D5]/10 pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D99A52]/30 bg-[#3B2916] text-[#D99A52]">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#D99A52]">
                    Option 2 • Demo Workspace
                  </span>
                  <h2 className="text-xl font-bold text-[#F1E5D5]">Explore Demo</h2>
                  <p className="mt-1 text-sm text-[#B6A695]">
                    Test every CareerOS AI block immediately using a sample student
                    profile.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#F1E5D5]">{DEMO_PROFILE.name}</p>
                  <span className="rounded-full border border-[#D99A52]/35 bg-[#3B2916] px-2.5 py-0.5 text-[11px] font-semibold text-[#D99A52]">
                    Demo Profile
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#B6A695]">
                  {DEMO_PROFILE.degreeBranch} • {DEMO_PROFILE.academicYear} (Class of{' '}
                  {DEMO_PROFILE.graduationYear})
                </p>
                <p className="mt-0.5 text-xs text-[#8C7D6E]">{DEMO_PROFILE.college}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {DEMO_PROFILE.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-[#F1E5D5]/10 bg-[#221A15] px-2 py-0.5 text-xs font-medium text-[#F1E5D5]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <ul className="mt-4 space-y-1 text-xs text-[#B6A695]">
                  <li>• Target career: {DEMO_PROFILE.targetRole}</li>
                  <li>• Starter roadmap &amp; portfolio examples included</li>
                  <li>• Live jobs &amp; official opportunities remain real external data</li>
                </ul>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={handleDemoStart}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B85C38] px-5 py-3 text-sm font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
              >
                Explore Demo Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-center text-xs text-[#8C7D6E]">
                Separate from your personal profile. Reset Demo anytime.
              </p>
              <button
                type="button"
                onClick={() => setBackupOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#30231C] px-4 py-2 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40"
              >
                <DatabaseBackup className="h-3.5 w-3.5 text-[#D99A52]" />
                Restore from JSON Backup
              </button>
            </div>
          </section>
        </div>
      </div>

      <BackupModal isOpen={backupOpen} onClose={() => setBackupOpen(false)} />
    </div>
  );
}
