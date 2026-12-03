import { Compass, UserPlus } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { useCareer } from '../../context/CareerContext';

export function ProfileRequiredState({
  title = 'Create your student profile to personalise this module',
  description = 'Your profile (degree, interests, skills, and career goals) keeps every CareerOS module connected without needing an account or login.',
}) {
  const { startWithDemoProfile } = useCareer();
  const { openCreateProfile } = useOutletContext() || {};

  return (
    <div className="surface-card flex flex-col items-center justify-center rounded-2xl border-dashed border-[#D99A52]/30 px-6 py-12 text-center animate-card-enter">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/30">
        <Compass className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-[#F1E5D5]">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-[#B6A695]">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {openCreateProfile && (
          <button
            type="button"
            onClick={openCreateProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B85C38] px-5 py-2.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
          >
            <UserPlus className="h-4 w-4" />
            Create My Profile
          </button>
        )}
        <button
          type="button"
          onClick={startWithDemoProfile}
          className="inline-flex items-center gap-2 rounded-xl border border-[#F1E5D5]/15 bg-[#30231C] px-5 py-2.5 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40 hover:bg-[#3A2B22]"
        >
          Explore Demo Mode
        </button>
      </div>
    </div>
  );
}
