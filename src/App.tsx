import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { CATEGORIES, INITIAL_BOTS } from './data/bots';
import { DEVELOPER_BOTS, GENERIC_GUIDES, SAFETY_RULES } from './data/guides';
import { BotItem, CategoryId, RunMode } from './types/bot';
import { BotAvatar } from './components/BotAvatar';
import { TownCanvas } from './components/TownCanvas';
import { BotCard } from './components/BotCard';
import { BotDrawer } from './components/BotDrawer';
import { FeedbackModal, McpModal, SubmitBotModal } from './components/Modals';

const STORAGE_CUSTOM_BOTS = 'bottown_custom_bots_v1';
const STORAGE_COPY_COUNTS = 'bottown_copy_counts_v1';

export function App() {
  // Load custom community bots & copy counts from localStorage
  const [customBots, setCustomBots] = useState<BotItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_BOTS);
      return raw ? (JSON.parse(raw) as BotItem[]) : [];
    } catch {
      return [];
    }
  });

  const [copyCounts, setCopyCounts] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COPY_COUNTS);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const bots = useMemo(() => {
    return [...INITIAL_BOTS, ...customBots].map((b) => ({
      ...b,
      copies: b.copies + (copyCounts[b.id] || 0),
    }));
  }, [customBots, copyCounts]);

  const categoryMap = useMemo(() => new Map(CATEGORIES.map((c) => [c.id, c])), []);

  // Filters & UI states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [selectedRunMode, setSelectedRunMode] = useState<RunMode | 'all'>('all');
  const [guideExpanded, setGuideExpanded] = useState(false);
  const [activeBotId, setActiveBotId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('bot');
  });

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showMcpModal, setShowMcpModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showUpdatesPopover, setShowUpdatesPopover] = useState(false);
  const [copiedDevId, setCopiedDevId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const directoryRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  // Persist custom bots & copy increments
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_BOTS, JSON.stringify(customBots));
    } catch {
      // ignore storage errors
    }
  }, [customBots]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COPY_COUNTS, JSON.stringify(copyCounts));
    } catch {
      // ignore storage errors
    }
  }, [copyCounts]);

  // Sync ?bot=ID in URL
  useEffect(() => {
    const url = new URL(window.location.href);
    if (activeBotId) {
      url.searchParams.set('bot', activeBotId);
    } else {
      url.searchParams.delete('bot');
    }
    window.history.replaceState({}, '', url.toString());
  }, [activeBotId]);

  const focusSearchAndScroll = () => {
    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 120);
  };

  // Keyboard shortcut Cmd/Ctrl + K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        focusSearchAndScroll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredBots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bots.filter((bot) => {
      if (selectedCategory !== 'all' && bot.category !== selectedCategory) return false;
      if (selectedRunMode !== 'all' && bot.runMode !== selectedRunMode) return false;
      if (!q) return true;
      const cat = categoryMap.get(bot.category);
      return (
        bot.id.toLowerCase().includes(q) ||
        bot.name.toLowerCase().includes(q) ||
        bot.summary.toLowerCase().includes(q) ||
        bot.prompt.toLowerCase().includes(q) ||
        (bot.author && bot.author.toLowerCase().includes(q)) ||
        (cat && (cat.name.toLowerCase().includes(q) || cat.subtitle.toLowerCase().includes(q)))
      );
    });
  }, [bots, searchQuery, selectedCategory, selectedRunMode, categoryMap]);

  const filteredDevBots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DEVELOPER_BOTS;
    if (selectedCategory !== 'all' || selectedRunMode !== 'all') return [];
    return DEVELOPER_BOTS.filter(
      (dev) =>
        dev.id.toLowerCase().includes(q) ||
        dev.name.toLowerCase().includes(q) ||
        dev.tag.toLowerCase().includes(q) ||
        dev.summary.toLowerCase().includes(q) ||
        dev.prompt.toLowerCase().includes(q)
    );
  }, [searchQuery, selectedCategory, selectedRunMode]);

  const activeBot = useMemo(
    () => (activeBotId ? bots.find((b) => b.id === activeBotId) || null : null),
    [bots, activeBotId]
  );

  const activeBotIndex = useMemo(() => {
    if (!activeBot) return -1;
    const idx = filteredBots.findIndex((b) => b.id === activeBot.id);
    return idx !== -1 ? idx : bots.findIndex((b) => b.id === activeBot.id);
  }, [activeBot, filteredBots, bots]);

  const drawerList = useMemo(() => {
    if (!activeBot) return filteredBots;
    return filteredBots.some((b) => b.id === activeBot.id) ? filteredBots : bots;
  }, [activeBot, filteredBots, bots]);

  const handleCopyPrompt = (bot: BotItem, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopyCounts((prev) => ({ ...prev, [bot.id]: (prev[bot.id] || 0) + 1 }));
    showToast(`已复制「${bot.name}」的 Prompt，粘贴到你的 AI 助手即可使用`);
  };

  const handleCopyDevPrompt = (id: string, name: string, prompt: string) => {
    navigator.clipboard?.writeText(prompt);
    setCopiedDevId(id);
    showToast(`已复制「${name}」的 Prompt`);
    window.setTimeout(() => setCopiedDevId(null), 1800);
  };

  const handleJumpToCategory = (catId: CategoryId) => {
    setSelectedCategory(catId);
    setSelectedRunMode('all');
    window.setTimeout(() => {
      directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleAddBot = (newBot: BotItem) => {
    setCustomBots((prev) => [newBot, ...prev]);
    setSelectedCategory('all');
    setSelectedRunMode('all');
    setSearchQuery('');
    setActiveBotId(newBot.id);
    showToast(`「${newBot.name}」已成功入住小镇！`);
  };

  // Curated groups
  const beginnerBots = useMemo(() => bots.filter((b) => b.isBeginner).slice(0, 4), [bots]);
  const featuredBots = useMemo(() => bots.filter((b) => b.isFeatured).slice(0, 8), [bots]);
  const trendingBots = useMemo(
    () => [...bots].sort((a, b) => b.copies - a.copies).slice(0, 6),
    [bots]
  );

  // Totals for hero stats
  const totalCopies = useMemo(() => bots.reduce((sum, b) => sum + b.copies, 0), [bots]);
  const totalViews = useMemo(() => bots.reduce((sum, b) => sum + b.views, 0), [bots]);

  const hasActiveFilter =
    selectedCategory !== 'all' || selectedRunMode !== 'all' || searchQuery.trim() !== '';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      {/* ================= STICKY HEADER ================= */}
      <header className="sticky top-0 z-40 h-[69px] border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-sm font-bold tracking-tight text-slate-900"
          >
            <BotAvatar color="#0f172a" runMode="skill" size="sm" />
            <span>BotTown · AI 工具小镇</span>
          </a>

          <nav className="hidden items-center gap-6 text-[13.5px] font-medium text-slate-600 md:flex">
            <a href="#roles" className="transition hover:text-slate-900">
              按岗位找
            </a>
            <a href="#directory" className="transition hover:text-slate-900">
              全部 Bot
            </a>
            <a href="#generic-guides" className="transition hover:text-slate-900">
              通用规则
            </a>
            <a href="#dev-appendix" className="transition hover:text-slate-900">
              开发者附录
            </a>
            <button
              type="button"
              onClick={() => setShowMcpModal(true)}
              className="inline-flex items-center gap-1.5 transition hover:text-slate-900"
            >
              <span>MCP</span>
              <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                NEW
              </span>
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={focusSearchAndScroll}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="搜索 (⌘K)"
            >
              <Search className="h-4 w-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUpdatesPopover((v) => !v)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                title="小镇动态"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" />
              </button>

              {showUpdatesPopover && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">小镇最近更新</span>
                    <button
                      type="button"
                      onClick={() => setShowUpdatesPopover(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-600">
                    <li className="rounded-xl bg-slate-50 p-2">
                      ✨ 新增 <strong className="text-slate-900">MCP 一键接入</strong>，支持 Claude / Cursor 直接调用目录。
                    </li>
                    <li className="rounded-xl bg-slate-50 p-2">
                      🎬 上线 <strong className="text-slate-900">口播 5 步流水线</strong>，点自媒体区芯片可逐棒查看。
                    </li>
                    <li className="rounded-xl bg-slate-50 p-2">
                      🛠️ 详情抽屉支持 <strong className="text-slate-900">蓝色变量在线填值</strong>后再复制。
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>投稿 Bot</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= HERO SECTION ================= */}
      <section
        id="top"
        className="bg-gradient-to-b from-sky-100/80 via-sky-50/40 to-[#f8fafc] pt-8 pb-10 sm:pt-12 sm:pb-14"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Hero Content */}
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white/90 px-3 py-1 text-xs font-semibold text-sky-900 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-sky-600" />
              <span>AI Bot 小镇 · 全部免费直接复制</span>
            </span>

            <h1 className="mt-4 text-3xl leading-[1.18] font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]">
              {bots.length} 个精选 Bot
              <br />
              <span className="text-slate-700">复制 Prompt 就能上岗</span>
            </h1>

            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
              这里是一座由不同岗位 AI Bot 组成的 3D 小镇。认领复制越多的 Bot，在小镇里长得越大。点击右边的地块或小人，或者按岗位挑选，填好蓝色{' '}
              <code className="rounded bg-sky-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-sky-800">
                {'{{变量}}'}
              </code>{' '}
              就能直接跑起来。
            </p>

            {/* Inline Stats */}
            <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-xs backdrop-blur">
              <div>
                <div className="text-lg font-extrabold text-slate-900 sm:text-xl">
                  {(totalViews / 10000).toFixed(1)}万
                </div>
                <div className="text-[11px] text-slate-500">累计浏览</div>
              </div>
              <div className="border-x border-slate-100 px-3">
                <div className="text-lg font-extrabold text-slate-900 sm:text-xl">
                  {bots.length} 个
                </div>
                <div className="text-[11px] text-slate-500">可用岗位 Bot</div>
              </div>
              <div className="pl-1">
                <div className="text-lg font-extrabold text-slate-900 sm:text-xl">
                  {(totalCopies / 10000).toFixed(2)}万
                </div>
                <div className="text-[11px] text-slate-500">Prompt 被复制</div>
              </div>
            </div>

            {/* Hero CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href="#roles"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
              >
                <span>按岗位找 Bot</span>
                <ArrowDown className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => setActiveBotId('M01')}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
              >
                <span>先看 M01 总管</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-1 rounded-full px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-white/70 hover:text-slate-900"
              >
                <span>+ 投稿我的 Bot</span>
              </button>
            </div>
          </div>

          {/* Right Interactive 3D Town Canvas */}
          <div className="lg:col-span-7">
            <TownCanvas
              bots={bots}
              categories={CATEGORIES}
              onSelectBot={(bot) => setActiveBotId(bot.id)}
              onSelectCategory={handleJumpToCategory}
            />
          </div>
        </div>
      </section>

      {/* ================= ONBOARDING & DISCOVERY ================= */}
      <section className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* 3-Step Horizontal Onboarding */}
        <div className="grid gap-3.5 md:grid-cols-3">
          {[
            {
              num: '1',
              title: '挑一个顺手的岗位 Bot',
              desc: '从下方 9 个岗位或「新手先搭这 4 个」里挑一个最解决你当前麻烦的 Bot。',
            },
            {
              num: '2',
              title: '填好蓝色变量，一键复制',
              desc: '点开卡片查看准备清单，直接在抽屉里填完 {{变量}} 后点复制，无需自己从头写。',
            },
            {
              num: '3',
              title: '按验收标准跑通一次',
              desc: '把 Prompt 贴进你的对话/Bot 工具里，用卡片第 3 步给出的测试语料试跑一遍就上岗。',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-extrabold text-white">
                {step.num}
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">{step.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Collapsible Usage + 3 Safety Rules Accordion */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setGuideExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-bold text-slate-900 transition hover:bg-slate-50"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>完整用法 + 三条安全铁律（第一次用必看）</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform ${
                guideExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          {guideExpanded && (
            <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                {SAFETY_RULES.map((rule) => (
                  <div
                    key={rule.title}
                    className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-3.5"
                  >
                    <div className="text-xs font-bold text-amber-950">{rule.title}</div>
                    <p className="mt-1 text-xs leading-relaxed text-amber-900/80">{rule.desc}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">小镇图标形状图例：</span>
                <span>● 圆球 = ⏰ 定时自己跑（周期巡检）</span>
                <span>■ 方块 = 💬 叫它就干（随时触发技能）</span>
                <span>⬡ 六边形 = 🔌 接外部工具 / API</span>
                <span>◎ 带卫星 = 🤝 多 Bot 拉群接力</span>
              </div>
            </div>
          )}
        </div>

        {/* Dark MCP Banner */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-slate-900 px-5 py-4 text-white shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5 sm:items-center">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
              <Terminal className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                  新 · MCP
                </span>
                <h2 className="text-sm font-bold sm:text-base">在 Claude、Cursor 里直接用小镇</h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                配置一段 JSON 后，写代码或日常对话时可直接按岗位检索并调用这里的 Prompt 模板。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowMcpModal(true)}
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-200 sm:self-auto"
          >
            <span>查看配置</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 3 Curated Chip-List Cards */}
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { title: '🔰 新手先搭这 4 个', items: beginnerBots },
            { title: '⭐ 精选推荐', items: featuredBots.slice(0, 6) },
            { title: '🔥 本周热门', items: trendingBots },
          ].map((box) => (
            <div
              key={box.title}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <h3 className="text-xs font-bold tracking-wide text-slate-800">{box.title}</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {box.items.map((bot) => {
                  const cat = categoryMap.get(bot.category);
                  return (
                    <button
                      key={bot.id}
                      type="button"
                      onClick={() => setActiveBotId(bot.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 py-1 pr-3 pl-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
                    >
                      <BotAvatar
                        color={cat?.color || '#1e293b'}
                        runMode={bot.runMode}
                        size="xs"
                      />
                      <span className="truncate max-w-[120px]">{bot.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* 3x3 Role Category Grid */}
        <div id="roles" className="pt-4 scroll-mt-20">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                按岗位找你的 Bot
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                9 大生活与工作场景，点任意卡片快速筛选并定位
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((cat) => {
              const count = bots.filter((b) => b.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleJumpToCategory(cat.id)}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${cat.pastelBg} ${cat.pastelBorder}`}
                >
                  <div className="flex w-full items-start justify-between">
                    <BotAvatar color={cat.color} runMode="skill" size="sm" />
                    <span className="text-xl leading-none">{cat.emoji}</span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-slate-900 group-hover:underline">
                        {cat.name}
                      </h3>
                      <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {count} 个
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{cat.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= STICKY SEARCH & FILTER BAR ================= */}
      <div
        id="directory"
        ref={directoryRef}
        className="sticky top-[69px] z-30 border-y border-slate-200/80 bg-[#f8fafc]/90 py-3.5 backdrop-blur-md scroll-mt-[69px]"
      >
        <div className="mx-auto max-w-6xl space-y-3 px-4 sm:px-6">
          {/* Search Bar */}
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (val.trim()) {
                  const mainEl = directoryRef.current?.nextElementSibling;
                  if (mainEl && mainEl.getBoundingClientRect().top < 150) {
                    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              placeholder="搜一下：周报、发票、小红书、闲鱼、钩子、MCP……（⌘K）"
              className="w-full rounded-full border border-slate-200 bg-white py-2.5 pr-20 pl-10 text-sm text-slate-900 shadow-xs outline-none transition focus:border-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
              >
                清除
              </button>
            )}
          </div>

          {/* Horizontal Filter Pills */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              全部 ({bots.length})
            </button>

            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategory((curr) => (curr === cat.id ? 'all' : cat.id))
                }
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
              </button>
            ))}

            <span className="mx-1 h-4 w-px shrink-0 bg-slate-300" />

            {(
              [
                { mode: 'schedule', label: '⏰ 定时自己跑' },
                { mode: 'skill', label: '💬 叫它就干' },
                { mode: 'integration', label: '🔌 接外部工具' },
              ] as const
            ).map((item) => (
              <button
                key={item.mode}
                type="button"
                onClick={() =>
                  setSelectedRunMode((curr) => (curr === item.mode ? 'all' : item.mode))
                }
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedRunMode === item.mode
                    ? 'bg-sky-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {hasActiveFilter && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                共找到{' '}
                <strong className="text-slate-900">
                  {filteredBots.length + (searchQuery.trim() ? filteredDevBots.length : 0)}
                </strong>{' '}
                个匹配的 Bot
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedRunMode('all');
                  setSearchQuery('');
                }}
                className="font-semibold text-sky-700 hover:underline"
              >
                重置全部筛选
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================= MAIN BOT DIRECTORY ================= */}
      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        {filteredBots.length === 0 && (!searchQuery.trim() || filteredDevBots.length === 0) ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="text-3xl">🔍</div>
            <h3 className="mt-3 text-base font-bold text-slate-900">没有找到匹配的 Bot</h3>
            <p className="mt-1 text-xs text-slate-500">
              {selectedCategory !== 'all' || selectedRunMode !== 'all'
                ? '当前启用了岗位或运行方式筛选，试试切回「全部」再搜。'
                : '试试换个关键词，或者直接在右上角「投稿 Bot」创建一个自己专属的。'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {(selectedCategory !== 'all' || selectedRunMode !== 'all') && searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedRunMode('all');
                  }}
                  className="rounded-full bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-600"
                >
                  在全部分类中搜索「{searchQuery.trim()}」
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedRunMode('all');
                  setSearchQuery('');
                }}
                className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                查看全部 {bots.length} 个 Bot
              </button>
            </div>
          </div>
        ) : (
          CATEGORIES.map((cat) => {
            const catBots = filteredBots.filter((b) => b.category === cat.id);
            if (catBots.length === 0) return null;

            return (
              <React.Fragment key={cat.id}>
                <section id={`cat-${cat.id}`} className="scroll-mt-40">
                  {/* Category Section Heading */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      {cat.emoji} {cat.shortTitle}
                    </h2>
                    <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {catBots.length} 个
                    </span>
                  </div>

                  {cat.callout && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-4 py-2.5 text-xs text-slate-600">
                      <span>{cat.callout}</span>
                      {cat.pipelineIds && (
                        <div className="flex flex-wrap items-center gap-1">
                          {cat.pipelineIds.map((pid, idx) => {
                            const pBot = bots.find((b) => b.id === pid);
                            if (!pBot) return null;
                            return (
                              <React.Fragment key={pid}>
                                <button
                                  type="button"
                                  onClick={() => setActiveBotId(pid)}
                                  className="rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100"
                                >
                                  {pid} {pBot.name.replace(/手|师|机|润色/g, '')}
                                </button>
                                {idx < cat.pipelineIds!.length - 1 && (
                                  <span className="text-slate-400">→</span>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2-Column Bot Cards Grid */}
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {catBots.map((bot) => (
                      <BotCard
                        key={bot.id}
                        bot={bot}
                        category={cat}
                        onOpen={(b) => setActiveBotId(b.id)}
                        onCopy={handleCopyPrompt}
                      />
                    ))}
                  </div>
                </section>

                {/* Mid-page callout banner after office section */}
                {cat.id === 'office' && !hasActiveFilter && (
                  <div className="flex flex-col justify-between gap-4 rounded-3xl border border-sky-200/80 bg-gradient-to-r from-sky-50 via-white to-amber-50/70 p-6 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        看中了哪个？点击卡片填好蓝色变量，一键复制直接用
                      </h3>
                      <p className="mt-1 text-xs text-slate-600">
                        每个 Bot 都附带「开始前准备 + 手动步骤 + 验收测试」，照着 2 分钟就能搭好。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSubmitModal(true)}
                      className="shrink-0 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700"
                    >
                      分享我自创的 Bot →
                    </button>
                  </div>
                )}
              </React.Fragment>
            );
          })
        )}

        {/* ================= GENERIC GUIDES A/B/C/D ================= */}
        <section id="generic-guides" className="scroll-mt-24 pt-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                卡片里常说的「通用 A / B / C / D」
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                4 个跨 Bot 通用基础动作，学会之后所有高阶玩法都通用
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {GENERIC_GUIDES.map((g) => (
              <div
                key={g.code}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {g.code}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{g.title}</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">{g.subtitle}</p>
                <ol className="mt-3 space-y-2 text-[13px] text-slate-700">
                  {g.steps.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                        {idx + 1}
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        {/* ================= DEVELOPER APPENDIX D01-D06 ================= */}
        {filteredDevBots.length > 0 && (
          <section id="dev-appendix" className="scroll-mt-24 pt-2">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                附录：写代码的朋友看这里（D01 – D06）
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                面向研发同学的日常工程提效 Prompt，展开即用、一键复制
              </p>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {filteredDevBots.map((dev) => {
              const isCopied = copiedDevId === dev.id;
              return (
                <div
                  key={dev.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                          {dev.id}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{dev.name}</h3>
                      </div>
                      <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800">
                        {dev.tag}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{dev.summary}</p>
                    <pre className="mt-3 max-h-40 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-slate-700">
                      {dev.prompt}
                    </pre>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleCopyDevPrompt(dev.id, dev.name, dev.prompt)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        isCopied
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 text-white hover:bg-slate-700'
                      }`}
                    >
                      {isCopied ? (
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
                </div>
              );
            })}
          </div>
        </section>
        )}

        {/* ================= BOTTOM PROMO CARDS ================= */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6">
            <div>
              <span className="inline-block rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700">
                MCP 生态接入
              </span>
              <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                把整座小镇接进你的编辑器与 AI 客户端
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                支持 Claude Desktop、Cursor、Antigravity 等 MCP 客户端，对话时直接按任务场景调取对应 Prompt。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMcpModal(true)}
              className="mt-4 self-start rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
            >
              获取 MCP 配置 →
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white">
            <div>
              <span className="inline-block rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                共建社区目录
              </span>
              <h3 className="mt-2 text-lg font-extrabold">你也有顺手的私藏 Bot？</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                把你打磨过的 Prompt 投稿上来，它会自动拥有一个带署名的 3D 小人形象，住进对应的岗位地块。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="mt-4 self-start rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-200"
            >
              投稿我的 Bot →
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        BotTown AI 工具小镇 · 所有 Prompt 模板支持自由复制与本地定制 · 支持按岗位筛选与 3D 小镇漫游
      </footer>

      {/* Floating Feedback Button with Signature Yellow Accent Shadow */}
      <button
        type="button"
        onClick={() => setShowFeedbackModal(true)}
        className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-[0_4px_0_#facc15] transition hover:-translate-y-0.5 hover:bg-slate-800"
      >
        <MessageSquare className="h-3.5 w-3.5 text-amber-300" />
        <span>留言 / 许愿 Bot</span>
      </button>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Slide-Over Detail Drawer */}
      <BotDrawer
        bot={activeBot}
        category={activeBot ? categoryMap.get(activeBot.category) || null : null}
        onClose={() => setActiveBotId(null)}
        onCopy={handleCopyPrompt}
        hasPrev={activeBotIndex > 0}
        hasNext={activeBotIndex >= 0 && activeBotIndex < drawerList.length - 1}
        onPrev={() => {
          if (activeBotIndex > 0) {
            setActiveBotId(drawerList[activeBotIndex - 1].id);
          }
        }}
        onNext={() => {
          if (activeBotIndex >= 0 && activeBotIndex < drawerList.length - 1) {
            setActiveBotId(drawerList[activeBotIndex + 1].id);
          }
        }}
      />

      {/* Modals */}
      <SubmitBotModal
        open={showSubmitModal}
        categories={CATEGORIES}
        onClose={() => setShowSubmitModal(false)}
        onSubmit={handleAddBot}
      />

      <McpModal open={showMcpModal} onClose={() => setShowMcpModal(false)} />

      <FeedbackModal
        open={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        onSent={() => showToast('收到你的留言！感谢为小镇出谋划策')}
      />
    </div>
  );
}

export default App;
