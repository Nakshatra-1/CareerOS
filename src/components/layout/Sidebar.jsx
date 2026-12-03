import { NavLink } from 'react-router-dom';
import { Compass, LayoutDashboard, X } from 'lucide-react';
import { CAREER_BLOCKS, SIDEBAR_GROUPS } from '../../data/careerBlocks';
import { BLOCK_ICON_MAP } from '../shared/BlockIcons';
import { useCareer } from '../../context/CareerContext';

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const { profile, isDemoMode } = useCareer();

  const navContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white text-slate-700">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <NavLink
          to="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Compass className="h-4 w-4" />
          </span>
          <span className="text-lg">CareerOS</span>
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <NavLink
          to="/dashboard"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
              isActive
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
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
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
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
                            ? 'bg-teal-50 font-semibold text-teal-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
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

      <div className="border-t border-slate-200 p-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-slate-900">
              {profile?.name || 'Student'}
            </p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                isDemoMode
                  ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
              }`}
            >
              {isDemoMode ? 'Demo' : 'Personal'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-600">
            {profile?.degreeBranch || 'Student'} • {profile?.academicYear || ''}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block print:hidden">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{navContent}</div>
        </div>
      )}
    </>
  );
}
