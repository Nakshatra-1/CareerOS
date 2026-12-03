import { CAREER_BLOCKS } from '../../data/careerBlocks';
import { BLOCK_ICON_MAP } from './BlockIcons';

export function BlockPageHeader({ blockId, subtitle, action }) {
  const block = CAREER_BLOCKS.find((item) => item.id === blockId);
  if (!block) return null;

  const Icon = BLOCK_ICON_MAP[block.id];

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1E5D5]/10 pb-5 print:hidden">
      <div className="flex items-center gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D99A52]/25 bg-[#30231C] text-[#D99A52]">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#F1E5D5] sm:text-2xl">
            {block.title}
          </h1>
          <p className="mt-0.5 text-sm text-[#B6A695]">
            {subtitle || block.description}
          </p>
        </div>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
