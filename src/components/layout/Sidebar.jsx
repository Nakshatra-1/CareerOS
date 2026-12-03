import { NavLink } from 'react-router-dom';
import { Compass, LayoutDashboard, X } from 'lucide-react';
import { CAREER_BLOCKS, SIDEBAR_GROUPS } from '../../data/careerBlocks';
import { BLOCK_ICON_MAP } from '../shared/BlockIcons';
import { useCareer } from '../../context/CareerContext';

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const { profile, isOnboarded, isDemoMode } = useCareer();

  const navContent = (
    <div className="flex h-full flex-col border-r border-[#F1E5D5]/10 bg-[#1B1511] text-[#B6A695]">
      <div className="flex items-center justify-between border-b border-[#F1E5D5]/10 px-5 py-4">
        <NavLink
          to="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 font-bold tracking-tight text-[#F1E5D5]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B85C38] text-[#FFF8F0] shadow-xs">
            <Compass className="h-4 w-4" />
          </span>
          <span className="text-lg">CareerOS</span>
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-[#B6A695] hover:bg-[#30231C] hover:text-[#F1E5D5] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <NavLink
          to="/dashboard"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
              isActive
                ? 'bg-[#30231C] text-[#D99A52] ring-1 ring-[#D99A52]/25'
                : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
            }`
          }
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>Dashboard</span>
        </NavLink>

        {SIDEBAR_GROUPS.map((group) => {
          const items = CAREER_BLOCKS.filter((block) => block.group === group.id);
          return (
            <div key={group.id} className="pt-4">
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C7D6E]">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {items.map((block) => {
                  const Icon = BLOCK_ICON_MAP[block.id];
                  return (
                    <NavLink
                      key={block.id}
                      to={block.path}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                          isActive
                            ? 'bg-[#30231C] font-semibold text-[#D99A52] ring-1 ring-[#D99A52]/25'
                            : 'text-[#B6A695] hover:bg-[#221A15] hover:text-[#F1E5D5]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{block.shortTitle}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-[#F1E5D5]/10 p-4">
        <div className="rounded-xl border border-[#F1E5D5]/10 bg-[#221A15] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-[#F1E5D5]">
              {profile?.name || 'Guest Student'}
            </p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                !isOnboarded
                  ? 'border border-[#F1E5D5]/15 bg-[#171411] text-[#B6A695]'
                  : isDemoMode
                    ? 'border border-[#D99A52]/35 bg-[#3B2916] text-[#D99A52]'
                    : 'border border-[#7CA978]/35 bg-[#2A3A28] text-[#9CC997]'
              }`}
            >
              {!isOnboarded ? 'Visitor' : isDemoMode ? 'Demo' : 'Personal'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-[#8C7D6E]">
            {profile?.degreeBranch
              ? `${profile.degreeBranch} • ${profile.academicYear || ''}`
              : 'Create a profile to personalise'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block print:hidden">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{navContent}</div>
        </div>
      )}
    </>
  );
}
