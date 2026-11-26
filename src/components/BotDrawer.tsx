import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Sparkles,
  X,
  AlertTriangle,
  CheckCircle2,
  Wrench,
} from 'lucide-react';
import { BotItem, CategoryMeta } from '../types/bot';
import { BotAvatar } from './BotAvatar';
import { RUN_MODE_LABEL } from './BotCard';

interface BotDrawerProps {
  bot: BotItem | null;
  category: CategoryMeta | null;
  onClose: () => void;
  onCopy: (bot: BotItem, resolvedPrompt: string) => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

const TOKEN_REGEX = /(\{\{[^}]+\}\})/g;

export const BotDrawer: React.FC<BotDrawerProps> = ({
  bot,
  category,
  onClose,
  onCopy,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}) => {
  const [vars, setVars] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  // Extract unique {{variables}} from prompt
  const placeholders = useMemo(() => {
    if (!bot) return [];
    const matches = bot.prompt.match(TOKEN_REGEX) || [];
    const unique: string[] = [];
    matches.forEach((raw) => {
      const inner = raw.slice(2, -2).trim();
      if (!unique.includes(inner)) unique.push(inner);
    });
    return unique;
  }, [bot]);

  useEffect(() => {
    setVars({});
    setCopied(false);
  }, [bot?.id]);

  useEffect(() => {
    if (!bot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bot, onClose]);

  if (!bot || !category) return null;

  const modeInfo = RUN_MODE_LABEL[bot.runMode];

  const resolvedPrompt = bot.prompt.replace(TOKEN_REGEX, (full) => {
    const key = full.slice(2, -2).trim();
    const custom = vars[key]?.trim();
    return custom ? custom : full;
  });

  const handleCopy = () => {
    onCopy(bot, resolvedPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  // Render prompt with highlighted {{variable}} pills
  const renderHighlightedPrompt = () => {
    const parts = bot.prompt.split(TOKEN_REGEX);
    return parts.map((part, idx) => {
      if (part.startsWith('{{') && part.endsWith('}}')) {
        const key = part.slice(2, -2).trim();
        const custom = vars[key]?.trim();
        return (
          <span
            key={idx}
            className={`mx-0.5 inline-block rounded-md px-1.5 py-0.5 font-mono text-[12.5px] font-semibold ${
              custom
                ? 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300'
                : 'bg-sky-100 text-sky-800 ring-1 ring-sky-200'
            }`}
          >
            {custom || part}
          </span>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${bot.id} ${bot.name}`}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="flex items-start gap-3.5 min-w-0">
            <BotAvatar
              color={category.color}
              runMode={bot.runMode}
              size="lg"
              hasCrown={bot.copies >= 1200 || bot.badge === '最推荐'}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {bot.id}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {category.emoji} {category.name}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {modeInfo.icon} {modeInfo.label}
                </span>
                {bot.author && (
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                    👤 {bot.author} 投稿
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-xl font-bold text-slate-900">{bot.name}</h2>
              <p className="mt-1 text-sm text-slate-600">{bot.summary}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="关闭详情"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* 4 Stat Boxes */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">上手难度</div>
              <div className="mt-1 text-sm font-bold text-slate-900">{bot.difficulty} / 3</div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">耗额度</div>
              <div className="mt-1 text-sm font-bold text-slate-900">{bot.quotaCost}</div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">被认领复制</div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {bot.copies.toLocaleString()} 次
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">累计看过</div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {bot.views.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Prep Box */}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Wrench className="h-3.5 w-3.5 text-slate-600" />
              <span>开始前准备</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-[13px] text-slate-600">
              {bot.prep.map((p, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 1: Prompt with Interactive Variables */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                  1
                </span>
                <span>一键 Prompt</span>
              </h3>

              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 text-white hover:bg-slate-700'
                }`}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? '已复制到剪贴板' : '复制完整 Prompt'}</span>
              </button>
            </div>

            {placeholders.length > 0 && (
              <div className="mt-3 rounded-xl border border-sky-200/80 bg-sky-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-900">
                  <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                  <span>可直接填入蓝色变量再复制（留空则保留原占位符）：</span>
                </div>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {placeholders.map((key) => (
                    <label key={key} className="block">
                      <span className="block text-[11px] font-medium text-sky-800">{key}</span>
                      <input
                        type="text"
                        value={vars[key] || ''}
                        onChange={(e) => setVars((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder={`填写 ${key.split('，')[0]}...`}
                        className="mt-1 w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-500"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-[13.5px] leading-relaxed whitespace-pre-wrap text-slate-800">
              {renderHighlightedPrompt()}
            </div>
          </section>

          {/* Section 2: Manual Steps */}
          <section>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                2
              </span>
              <span>手动步骤</span>
            </h3>
            <ol className="mt-3 space-y-2.5">
              {bot.manualSteps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3 text-[13.5px] text-slate-700"
                >
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-700">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Section 3: Verification */}
          <section>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                3
              </span>
              <span>怎么算搭好了</span>
            </h3>
            <div className="mt-3 space-y-2">
              {bot.verification.map((v, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-3.5 text-[13.5px] text-emerald-950"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{v}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Notes */}
          <section>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                4
              </span>
              <span>注意</span>
            </h3>
            <div className="mt-3 space-y-2">
              {bot.notes.map((n, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50/70 p-3.5 text-[13.5px] text-amber-950"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{n}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Drawer Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-6 py-3.5">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>上一个</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? '已复制！' : '复制这个 Prompt'}</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasNext}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>下一个</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
