import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { BotItem, CategoryMeta, RunMode } from '../types/bot';
import { BotAvatar } from './BotAvatar';

interface BotCardProps {
  bot: BotItem;
  category: CategoryMeta;
  onOpen: (bot: BotItem) => void;
  onCopy: (bot: BotItem, text: string) => void;
}

export const RUN_MODE_LABEL: Record<RunMode, { icon: string; label: string }> = {
  schedule: { icon: '⏰', label: '定时' },
  skill: { icon: '💬', label: '技能' },
  integration: { icon: '🔌', label: '接入' },
  group: { icon: '🤝', label: '拉群' },
};

export const BotCard: React.FC<BotCardProps> = ({ bot, category, onOpen, onCopy }) => {
  const [copied, setCopied] = useState(false);
  const modeInfo = RUN_MODE_LABEL[bot.runMode];

  const handleCopyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy(bot, bot.prompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article
      onClick={() => onOpen(bot)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(bot);
        }
      }}
      className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_10px_28px_-12px_rgba(15,23,42,0.14)] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
    >
      <div>
        {/* Top Row: Avatar + ID + Title + Badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <BotAvatar
              color={category.color}
              runMode={bot.runMode}
              size="md"
              hasCrown={bot.copies >= 1200 || bot.badge === '最推荐'}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-400">
                <span>{bot.id}</span>
                {bot.author && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-600">
                    👤 {bot.author} 投稿
                  </span>
                )}
              </div>
              <h3 className="mt-0.5 truncate text-[16px] font-bold tracking-tight text-slate-900 group-hover:text-sky-700">
                {bot.name}
              </h3>
            </div>
          </div>

          {bot.badge && (
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                bot.badge === '精选' || bot.badge === '最推荐'
                  ? 'bg-amber-100/90 text-amber-800'
                  : 'bg-rose-50 text-rose-700 border border-rose-200/70'
              }`}
            >
              {bot.badge}
            </span>
          )}
        </div>

        {/* Summary */}
        <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-slate-600">
          {bot.summary}
        </p>
      </div>

      {/* Bottom Row: Run mode + Difficulty + Copies + Copy CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
        <div className="flex items-center gap-2.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
            <span>{modeInfo.icon}</span>
            <span>{modeInfo.label}</span>
          </span>

          <span
            className="inline-flex items-center gap-1 text-[11px] text-slate-500"
            title={`上手难度 ${bot.difficulty}/3`}
          >
            <span className="flex items-center gap-0.5">
              {[1, 2, 3].map((lvl) => (
                <span
                  key={lvl}
                  className={`h-1.5 w-1.5 rounded-full ${
                    lvl <= bot.difficulty ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                />
              ))}
            </span>
            <span>难度 {bot.difficulty}/3</span>
          </span>

          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Copy className="h-3 w-3" />
            {bot.copies.toLocaleString()} 次复制
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyClick}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            copied
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-900 text-white hover:bg-slate-700 active:scale-[0.98]'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>复制 Prompt</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
};
