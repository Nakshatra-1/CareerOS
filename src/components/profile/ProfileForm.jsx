import { useState } from 'react';
import { EMPTY_PROFILE } from '../../data/seedData';

const ACADEMIC_YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Graduate / Masters'];

function parseTagList(raw) {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ProfileForm({
  initialProfile = EMPTY_PROFILE,
  submitLabel = 'Save & Continue',
  onSubmit,
  onCancel,
  idPrefix = 'profile',
}) {
  const [name, setName] = useState(initialProfile.name || '');
  const [college, setCollege] = useState(initialProfile.college || '');
  const [degreeBranch, setDegreeBranch] = useState(initialProfile.degreeBranch || '');
  const [academicYear, setAcademicYear] = useState(
    initialProfile.academicYear || 'Year 2'
  );
  const [graduationYear, setGraduationYear] = useState(
    initialProfile.graduationYear || '2028'
  );
  const [interestsText, setInterestsText] = useState(
    Array.isArray(initialProfile.interests) ? initialProfile.interests.join(', ') : ''
  );
  const [skillsText, setSkillsText] = useState(
    Array.isArray(initialProfile.skills) ? initialProfile.skills.join(', ') : ''
  );
  const [careerGoals, setCareerGoals] = useState(initialProfile.careerGoals || '');
  const [weeklyHours, setWeeklyHours] = useState(initialProfile.weeklyHours ?? 8);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCollege = college.trim();
    const trimmedDegree = degreeBranch.trim();
    const trimmedGoals = careerGoals.trim();

    if (!trimmedName || !trimmedCollege || !trimmedDegree || !trimmedGoals) {
      setError('Please fill in your name, college, degree/branch, and career goals.');
      return;
    }

    const parsedHours = Math.min(60, Math.max(1, Number(weeklyHours) || 8));

    setError('');
    onSubmit({
      name: trimmedName,
      college: trimmedCollege,
      degreeBranch: trimmedDegree,
      academicYear,
      graduationYear: graduationYear.trim() || '2028',
      interests: parseTagList(interestsText),
      skills: parseTagList(skillsText),
      careerGoals: trimmedGoals,
      weeklyHours: parsedHours,
      targetRole: initialProfile.targetRole || '',
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#D96B52]/40 bg-[#3A1F1A] px-4 py-2.5 text-sm text-[#F1A391]"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Full Name *
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Priya Nair"
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-college`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            College / University *
          </label>
          <input
            id={`${idPrefix}-college`}
            type="text"
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            placeholder="e.g., State Institute of Technology"
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`${idPrefix}-degree`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Degree / Branch *
          </label>
          <input
            id={`${idPrefix}-degree`}
            type="text"
            value={degreeBranch}
            onChange={(e) => setDegreeBranch(e.target.value)}
            placeholder="e.g., BTech CSE"
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-year`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Academic Year
          </label>
          <select
            id={`${idPrefix}-year`}
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          >
            {ACADEMIC_YEARS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-grad`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Graduation Year
          </label>
          <input
            id={`${idPrefix}-grad`}
            type="text"
            value={graduationYear}
            onChange={(e) => setGraduationYear(e.target.value)}
            placeholder="e.g., 2027"
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-interests`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Interests (comma-separated)
          </label>
          <input
            id={`${idPrefix}-interests`}
            type="text"
            value={interestsText}
            onChange={(e) => setInterestsText(e.target.value)}
            placeholder="e.g., AI Products, Web Dev, Cloud"
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-skills`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Existing Skills (comma-separated)
          </label>
          <input
            id={`${idPrefix}-skills`}
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="e.g., Python, React, SQL, Git"
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-goals`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Career Goals *
          </label>
          <textarea
            id={`${idPrefix}-goals`}
            rows={2}
            value={careerGoals}
            onChange={(e) => setCareerGoals(e.target.value)}
            placeholder="What roles, internships, or skills are you aiming for?"
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-hours`}
            className="block text-xs font-semibold uppercase tracking-wide text-[#B6A695]"
          >
            Weekly Hours
          </label>
          <input
            id={`${idPrefix}-hours`}
            type="number"
            min={1}
            max={60}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(e.target.value)}
            className="warm-input mt-1.5 w-full rounded-xl px-3.5 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-[#8C7D6E]">Study hours/week.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[#F1E5D5]/15 bg-[#171411] px-4 py-2 text-sm font-medium text-[#B6A695] transition hover:bg-[#30231C] hover:text-[#F1E5D5]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="rounded-xl bg-[#B85C38] px-5 py-2 text-sm font-semibold text-[#FFF8F0] shadow-xs transition hover:bg-[#C96A44]"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
