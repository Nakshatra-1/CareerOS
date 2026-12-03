import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, DatabaseBackup, UserCheck, UserPlus } from 'lucide-react';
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
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-700">
            <Compass className="h-3.5 w-3.5" />
            CareerOS • Personal Career Companion
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            One calm workspace for your student career journey
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm text-slate-600 sm:text-base">
            No login or account required. Create your profile or explore the pre-seeded
            demo immediately—everything persists locally in your browser.
          </p>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Option A: Create My Profile */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            <div className="flex items-start gap-3 border-b border-slate-200 pb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Option 1
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  Create My Profile
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Personalise Discover, Roadmap, Learn, Projects, Resume, and your AI
                  Career Agent.
                </p>
              </div>
            </div>

            {hasSavedPersonalProfile && savedPersonalProfile && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
                <div className="flex items-center gap-2 text-emerald-800">
                  <UserCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Saved personal profile found: <strong>{savedPersonalProfile.name}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResumePersonal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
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
          <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-start gap-3 border-b border-slate-200 pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    Option 2 • Instant Demo
                  </span>
                  <h2 className="text-xl font-bold text-slate-900">Explore Demo</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Explore every connected block immediately with pre-seeded student
                    progress.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{DEMO_PROFILE.name}</p>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                    Demo Data
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {DEMO_PROFILE.degreeBranch} • {DEMO_PROFILE.academicYear} (Class of{' '}
                  {DEMO_PROFILE.graduationYear})
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{DEMO_PROFILE.college}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {DEMO_PROFILE.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <ul className="mt-4 space-y-1 text-xs text-slate-600">
                  <li>• Target career selected: {DEMO_PROFILE.targetRole}</li>
                  <li>• 2 roadmap milestones completed, 1 showcase project built</li>
                  <li>• 2 saved opportunities, 1 tracked internship, sample resume</li>
                </ul>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={handleDemoStart}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Explore Demo Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-center text-xs text-slate-500">
                Separate from your personal profile. Reset Demo anytime.
              </p>
              <button
                type="button"
                onClick={() => setBackupOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <DatabaseBackup className="h-3.5 w-3.5" />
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
