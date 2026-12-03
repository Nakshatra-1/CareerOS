import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useCareer } from '../../context/CareerContext';
import { EMPTY_PROFILE } from '../../data/seedData';
import { ProfileForm } from './ProfileForm';

export function ProfileModal({ isOpen, mode = 'edit', onClose }) {
  const { profile, isDemoMode, updateProfile, switchToPersonalProfile } = useCareer();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isCreatingNew = mode === 'create';

  const handleSubmit = (formData) => {
    if (isCreatingNew) {
      switchToPersonalProfile(formData);
    } else {
      updateProfile(formData);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs print:hidden"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#F1E5D5]/15 bg-[#221A15] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#F1E5D5]/10 pb-4">
          <div>
            <h2 id="profile-modal-title" className="text-lg font-bold text-[#F1E5D5]">
              {isCreatingNew ? 'Create My Profile' : 'Edit Student Profile'}
            </h2>
            <p className="mt-1 text-sm text-[#B6A695]">
              {isCreatingNew
                ? 'Save your personal student profile locally in your browser without overwriting Demo data.'
                : isDemoMode
                  ? 'Updating Demo Mode profile locally. Your personal profile remains separate.'
                  : 'Changes carry across all 8 CareerOS blocks.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="rounded-lg p-1.5 text-[#B6A695] transition hover:bg-[#30231C] hover:text-[#F1E5D5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">
          <ProfileForm
            key={`${mode}-${isDemoMode ? 'demo' : 'personal'}-${profile?.name || ''}`}
            idPrefix={isCreatingNew ? 'modal-create' : 'modal-edit'}
            initialProfile={isCreatingNew || !profile ? EMPTY_PROFILE : profile}
            submitLabel={isCreatingNew ? 'Save My Profile' : 'Save Changes'}
            onSubmit={handleSubmit}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
