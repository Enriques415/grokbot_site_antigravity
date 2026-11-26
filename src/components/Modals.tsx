import React, { useState } from 'react';
import { Check, Copy, Terminal, X, Sparkles, MessageSquare } from 'lucide-react';
import { BotItem, CategoryId, CategoryMeta, Difficulty, RunMode } from '../types/bot';
import { MCP_SNIPPET } from '../data/guides';

interface SubmitBotModalProps {
  open: boolean;
  categories: CategoryMeta[];
  onClose: () => void;
  onSubmit: (bot: BotItem) => void;
}

export const SubmitBotModal: React.FC<SubmitBotModalProps> = ({
  open,
  categories,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryId>('office');
  const [runMode, setRunMode] = useState<RunMode>('skill');
  const [difficulty, setDifficulty] = useState<Difficulty>(1);
  const [author, setAuthor] = useState('');
  const [summary, setSummary] = useState('');
  const [prompt, setPrompt] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !summary.trim() || !prompt.trim()) return;

    const uid = `U${String(Math.floor(100 + Math.random() * 899))}`;
    const newBot: BotItem = {
      id: uid,
      name: name.trim(),
      category,
      runMode,
      difficulty,
      quotaCost: '低',
      summary: summary.trim(),
      author: author.trim() || '社区贡献者',
      copies: 1,
      views: 1,
      prep: ['复制下方 Prompt，按实际情况替换 {{变量}} 即可开始试用'],
      prompt: prompt.trim(),
      manualSteps: ['新建一个 Bot 并粘贴 Prompt，先用 1 条真实输入跑通效果。'],
      verification: ['连续测试 2 条真实场景均能按预期格式稳定输出。'],
      notes: ['社区投稿模板，请根据你的个人工作流适当微调参数。'],
    };

    onSubmit(newBot);
    setName('');
    setSummary('');
    setPrompt('');
    setAuthor('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-slate-900">投稿我的 Bot 到小镇</h3>
              <p className="text-xs text-slate-500">提交后会立刻住进对应的 3D 小镇地块并加入目录</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Bot 名称 *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：播客逐字稿总结官"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">你的署名</span>
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="昵称（选填）"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">所属岗位</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">运行方式</span>
              <select
                value={runMode}
                onChange={(e) => setRunMode(e.target.value as RunMode)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
              >
                <option value="skill">💬 叫它就干</option>
                <option value="schedule">⏰ 定时自己跑</option>
                <option value="integration">🔌 接外部工具</option>
                <option value="group">🤝 多 Bot 拉群</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">上手难度</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(Number(e.target.value) as Difficulty)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
              >
                <option value={1}>1 / 3 非常简单</option>
                <option value={2}>2 / 3 需要简单配置</option>
                <option value={3}>3 / 3 进阶组合</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">一句话介绍它能干嘛 *</span>
            <input
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="说清楚适用场景和产出的结果..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">
              一键 Prompt（建议把要填的内容写成 {'{{变量名}}'}）*
            </span>
            <textarea
              required
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="你是我的 {{岗位}} 助手。每当我发给你..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs leading-relaxed outline-none focus:border-slate-900"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-700"
            >
              发布并入住小镇
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface McpModalProps {
  open: boolean;
  onClose: () => void;
}

export const McpModal: React.FC<McpModalProps> = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const copyConfig = () => {
    navigator.clipboard?.writeText(MCP_SNIPPET);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-950 p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
              <Terminal className="h-5 w-5" />
            </span>
            <div>
              <span className="inline-block rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                新 · MCP Server
              </span>
              <h3 className="mt-0.5 text-lg font-bold">在 Claude / Cursor 里直接用小镇</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          把下面这段配置添加到你的 MCP 客户端配置文件中，就能直接在对话里检索并拉取任意岗位 Bot 的 Prompt 模板。
        </p>

        <div className="relative mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-sky-200">
            {MCP_SNIPPET}
          </pre>
          <button
            type="button"
            onClick={copyConfig}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-200"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? '已复制配置' : '复制 MCP 配置'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  onSent: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ open, onClose, onSent }) => {
  const [text, setText] = useState('');
  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setText('');
    onSent();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-slate-900" />
            <h3 className="text-base font-bold text-slate-900">许愿新 Bot 或留言反馈</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <textarea
            required
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="想让小镇增加什么岗位的 Bot？或者哪条 Prompt 觉得还可以再优化？"
            className="w-full rounded-2xl border border-slate-200 p-3 text-sm outline-none focus:border-slate-900"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              发送留言
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
