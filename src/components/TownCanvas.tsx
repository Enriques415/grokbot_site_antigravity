import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Play, Pause } from 'lucide-react';
import { BotItem, CategoryId, CategoryMeta } from '../types/bot';

interface TownCanvasProps {
  bots: BotItem[];
  categories: CategoryMeta[];
  onSelectBot: (bot: BotItem) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
}

interface ProjectedBot {
  bot: BotItem;
  sx: number;
  sy: number;
  radius: number;
  depth: number;
  color: string;
}

interface ProjectedPlot {
  cat: CategoryMeta;
  cx: number;
  cy: number;
  poly: Array<{ x: number; y: number }>;
  depth: number;
}

const PLOT_GRID: Array<{ id: CategoryId; gx: number; gz: number; tint: string; topTint: string }> = [
  { id: 'base', gx: -1, gz: -1, tint: '#cbd5e1', topTint: '#e2e8f0' },
  { id: 'office', gx: 0, gz: -1, tint: '#93c5fd', topTint: '#dbeafe' },
  { id: 'media', gx: 1, gz: -1, tint: '#fda4af', topTint: '#ffe4e6' },
  { id: 'ecommerce', gx: -1, gz: 0, tint: '#fcd34d', topTint: '#fef3c7' },
  { id: 'finance', gx: 0, gz: 0, tint: '#5eead4', topTint: '#ccfbf1' },
  { id: 'design', gx: 1, gz: 0, tint: '#c4b5fd', topTint: '#ede9fe' },
  { id: 'life', gx: -1, gz: 1, tint: '#bef264', topTint: '#ecfccb' },
  { id: 'group', gx: 0, gz: 1, tint: '#fdba74', topTint: '#ffedd5' },
  { id: 'compute', gx: 1, gz: 1, tint: '#67e8f9', topTint: '#cffafe' },
];

// Deterministic pseudo-random offset within a plot
function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function shadeHex(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

function pointInPolygon(px: number, py: number, poly: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export const TownCanvas: React.FC<TownCanvasProps> = ({
  bots,
  categories,
  onSelectBot,
  onSelectCategory,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const yawRef = useRef<number>(0.68);
  const pitchRef = useRef<number>(0.56);
  const autoRotateRef = useRef<boolean>(true);
  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
  });

  const projectedBotsRef = useRef<ProjectedBot[]>([]);
  const projectedPlotsRef = useRef<ProjectedPlot[]>([]);
  const hoverStateRef = useRef<{ botId: string | null; plotId: CategoryId | null }>({
    botId: null,
    plotId: null,
  });

  const [autoRotate, setAutoRotate] = useState(true);
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    title: string;
    subtitle: string;
    color: string;
  } | null>(null);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let startTime = performance.now();

    const categoryMap = new Map(categories.map((c) => [c.id, c]));

    const render = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      if (autoRotateRef.current && !draggingRef.current.active) {
        yawRef.current += 0.0022;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) {
        animId = requestAnimationFrame(render);
        return;
      }
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const centerX = width * 0.5;
      const centerY = height * 0.54;
      const scale = Math.min(width, height) * 0.145;
      const yaw = yawRef.current;
      const pitch = pitchRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const project = (wx: number, wy: number, wz: number) => {
        const rx = wx * cosY - wz * sinY;
        const rz = wx * sinY + wz * cosY;
        const py = wy * cosP - rz * sinP;
        const pz = wy * sinP + rz * cosP;
        return {
          x: centerX + rx * scale,
          y: centerY - py * scale,
          depth: pz,
        };
      };

      // Soft floating clouds in background
      for (let i = 0; i < 4; i++) {
        const cx = ((width * (0.15 + i * 0.24) + elapsed * (5 + i * 1.4)) % (width + 120)) - 60;
        const cy = 36 + (i % 2) * 26 + Math.sin(elapsed + i) * 3;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy - 5, 20, 0, Math.PI * 2);
        ctx.arc(cx + 34, cy, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw master wooden/stone base board
      const boardHalf = 2.68;
      const boardThick = 0.24;
      const bTop = [
        project(-boardHalf, 0, -boardHalf),
        project(boardHalf, 0, -boardHalf),
        project(boardHalf, 0, boardHalf),
        project(-boardHalf, 0, boardHalf),
      ];
      const bBot = [
        project(-boardHalf, -boardThick, -boardHalf),
        project(boardHalf, -boardThick, -boardHalf),
        project(boardHalf, -boardThick, boardHalf),
        project(-boardHalf, -boardThick, boardHalf),
      ];

      // Ambient board drop shadow
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.09)';
      ctx.beginPath();
      bBot.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y + 14) : ctx.lineTo(p.x, p.y + 14)));
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Draw visible side skirts of the board
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        const edgeDepth = (bTop[i].depth + bTop[j].depth) * 0.5;
        if (edgeDepth > -0.2) {
          ctx.fillStyle = i % 2 === 0 ? '#cbd5e1' : '#dbe3ec';
          ctx.beginPath();
          ctx.moveTo(bTop[i].x, bTop[i].y);
          ctx.lineTo(bTop[j].x, bTop[j].y);
          ctx.lineTo(bBot[j].x, bBot[j].y);
          ctx.lineTo(bBot[i].x, bBot[i].y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Board top surface
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      bTop.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sort plots back-to-front by center depth
      const plotEntries = PLOT_GRID.map((pg) => {
        const wx = pg.gx * 1.65;
        const wz = pg.gz * 1.65;
        const c = project(wx, 0.05, wz);
        return { pg, wx, wz, depth: c.depth };
      }).sort((a, b) => a.depth - b.depth);

      const newProjectedPlots: ProjectedPlot[] = [];

      // Draw plots & small trees
      for (const item of plotEntries) {
        const { pg, wx, wz } = item;
        const cat = categoryMap.get(pg.id);
        if (!cat) continue;
        const half = 0.68;
        const h = 0.08;
        const isPlotHovered = hoverStateRef.current.plotId === pg.id;

        const topPts = [
          project(wx - half, h, wz - half),
          project(wx + half, h, wz - half),
          project(wx + half, h, wz + half),
          project(wx - half, h, wz + half),
        ];
        const botPts = [
          project(wx - half, 0, wz - half),
          project(wx + half, 0, wz - half),
          project(wx + half, 0, wz + half),
          project(wx - half, 0, wz + half),
        ];

        // Side walls of tile
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          const d = (topPts[i].depth + topPts[j].depth) * 0.5;
          if (d > item.depth - 0.05) {
            ctx.fillStyle = pg.tint;
            ctx.beginPath();
            ctx.moveTo(topPts[i].x, topPts[i].y);
            ctx.lineTo(topPts[j].x, topPts[j].y);
            ctx.lineTo(botPts[j].x, botPts[j].y);
            ctx.lineTo(botPts[i].x, botPts[i].y);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Top tile surface
        ctx.fillStyle = isPlotHovered ? pg.tint : pg.topTint;
        ctx.strokeStyle = isPlotHovered ? cat.color : '#ffffff';
        ctx.lineWidth = isPlotHovered ? 2 : 1.4;
        ctx.beginPath();
        topPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const centerProj = project(wx, h, wz);
        newProjectedPlots.push({
          cat,
          cx: centerProj.x,
          cy: centerProj.y,
          poly: topPts.map((p) => ({ x: p.x, y: p.y })),
          depth: item.depth,
        });

        // Subtle label on front-facing edge of plot
        ctx.save();
        ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillText(`${cat.emoji} ${cat.name}`, centerProj.x, centerProj.y + 18);
        ctx.restore();
      }
      projectedPlotsRef.current = newProjectedPlots;

      // Group bots by plot & compute 3D positions
      const botsByCat = new Map<CategoryId, BotItem[]>();
      bots.forEach((b) => {
        const list = botsByCat.get(b.category) || [];
        list.push(b);
        botsByCat.set(b.category, list);
      });

      const drawList: Array<{
        bot: BotItem;
        cat: CategoryMeta;
        proj: { x: number; y: number; depth: number };
        radius: number;
        bob: number;
      }> = [];

      PLOT_GRID.forEach((pg) => {
        const list = (botsByCat.get(pg.id) || []).slice(0, 6);
        const cat = categoryMap.get(pg.id);
        if (!cat) return;

        list.forEach((bot, idx) => {
          const total = list.length;
          const angle = (idx / Math.max(1, total)) * Math.PI * 2 + hashSeed(bot.id) * 0.8;
          const dist = total === 1 ? 0 : 0.24 + (idx % 2) * 0.14;
          const wx = pg.gx * 1.65 + Math.cos(angle) * dist;
          const wz = pg.gz * 1.65 + Math.sin(angle) * dist;

          // Popularity scales bot size!
          const popFactor = Math.min(1.38, Math.max(0.84, 0.8 + bot.copies / 2100));
          const bob = Math.sin(elapsed * 2.4 + idx * 1.3 + hashSeed(bot.id) * 5) * 0.04;
          const proj = project(wx, 0.14 + bob, wz);
          const radius = Math.max(10, Math.min(19, scale * 0.22 * popFactor));

          drawList.push({ bot, cat, proj, radius, bob });
        });
      });

      // Painter's algorithm sort: back to front
      drawList.sort((a, b) => a.proj.depth - b.proj.depth);

      const newProjectedBots: ProjectedBot[] = [];

      for (const item of drawList) {
        const { bot, cat, proj, radius } = item;
        const { x, y } = proj;
        const isHovered = hoverStateRef.current.botId === bot.id;
        const color = cat.color;

        // Ground shadow ellipse
        ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.beginPath();
        ctx.ellipse(x, y + radius * 0.85, radius * 0.78, radius * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isHovered) {
          ctx.save();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.shadowColor = color;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(x, y, radius + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Body shape by RunMode
        const grad = ctx.createRadialGradient(
          x - radius * 0.32,
          y - radius * 0.38,
          radius * 0.12,
          x,
          y,
          radius * 1.15
        );
        grad.addColorStop(0, shadeHex(color, 55));
        grad.addColorStop(0.55, color);
        grad.addColorStop(1, shadeHex(color, -45));

        ctx.fillStyle = grad;

        if (bot.runMode === 'schedule' || bot.runMode === 'group') {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (bot.runMode === 'skill') {
          const r = radius * 0.48;
          const s = radius * 0.94;
          ctx.beginPath();
          ctx.roundRect(x - s, y - s, s * 2, s * 2, r);
          ctx.fill();
        } else {
          // Hexagon
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k - Math.PI / 6;
            const hx = x + Math.cos(a) * radius * 1.04;
            const hy = y + Math.sin(a) * radius * 1.04;
            k === 0 ? ctx.moveTo(hx, hy) : ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.fill();
        }

        // Glossy specular dot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.beginPath();
        ctx.ellipse(x - radius * 0.32, y - radius * 0.4, radius * 0.24, radius * 0.12, -0.45, 0, Math.PI * 2);
        ctx.fill();

        // Cute white pill eyes
        ctx.fillStyle = '#ffffff';
        const eyeW = Math.max(2, radius * 0.16);
        const eyeH = Math.max(4, radius * 0.36);
        ctx.beginPath();
        ctx.roundRect(x - radius * 0.12, y - radius * 0.25, eyeW, eyeH, eyeW / 2);
        ctx.roundRect(x + radius * 0.22, y - radius * 0.28, eyeW, eyeH, eyeW / 2);
        ctx.fill();

        // Orbiting blue satellite for group bots
        if (bot.runMode === 'group') {
          const satAngle = elapsed * 1.9 + hashSeed(bot.id) * 4;
          const satX = x + Math.cos(satAngle) * (radius + 6);
          const satY = y - radius * 0.45 + Math.sin(satAngle) * 3.5;
          ctx.fillStyle = '#2563eb';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(satX, satY, Math.max(4.5, radius * 0.34), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Golden crown for top trending / high-copy bots
        if (bot.copies >= 1200 || bot.badge === '最推荐') {
          ctx.save();
          ctx.font = `${Math.round(radius * 0.82)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('👑', x, y - radius - 2);
          ctx.restore();
        }

        newProjectedBots.push({
          bot,
          sx: x,
          sy: y,
          radius: radius + 4,
          depth: proj.depth,
          color,
        });
      }

      projectedBotsRef.current = newProjectedBots;
      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [bots, categories]);

  const hitTest = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { bot: null as ProjectedBot | null, plot: null as ProjectedPlot | null };
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Check bots front-to-back
    const pBots = projectedBotsRef.current;
    for (let i = pBots.length - 1; i >= 0; i--) {
      const b = pBots[i];
      const dx = x - b.sx;
      const dy = y - b.sy;
      if (dx * dx + dy * dy <= b.radius * b.radius) {
        return { bot: b, plot: null };
      }
    }

    // Check plots front-to-back
    const pPlots = projectedPlotsRef.current;
    for (let i = pPlots.length - 1; i >= 0; i--) {
      if (pointInPolygon(x, y, pPlots[i].poly)) {
        return { bot: null, plot: pPlots[i] };
      }
    }

    return { bot: null, plot: null };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (draggingRef.current.active) {
      const dx = e.clientX - draggingRef.current.lastX;
      const dy = e.clientY - draggingRef.current.lastY;
      draggingRef.current.moved += Math.hypot(dx, dy);
      draggingRef.current.lastX = e.clientX;
      draggingRef.current.lastY = e.clientY;

      yawRef.current += dx * 0.0085;
      pitchRef.current = Math.min(0.92, Math.max(0.28, pitchRef.current + dy * 0.0045));
      setTooltip(null);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const { bot, plot } = hitTest(e.clientX, e.clientY);

    if (bot) {
      hoverStateRef.current = { botId: bot.bot.id, plotId: null };
      canvas.style.cursor = 'pointer';
      setTooltip({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        title: `${bot.bot.id} · ${bot.bot.name}`,
        subtitle: `${bot.bot.copies.toLocaleString()} 次复制 · 点击查看 Prompt`,
        color: bot.color,
      });
    } else if (plot) {
      hoverStateRef.current = { botId: null, plotId: plot.cat.id };
      canvas.style.cursor = 'pointer';
      setTooltip({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        title: `${plot.cat.emoji} ${plot.cat.name}区`,
        subtitle: `${plot.cat.subtitle} · 点击跳转`,
        color: plot.cat.color,
      });
    } else {
      hoverStateRef.current = { botId: null, plotId: null };
      canvas.style.cursor = 'grab';
      setTooltip(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const moved = draggingRef.current.moved;
    draggingRef.current.active = false;
    if (moved < 6) {
      const { bot, plot } = hitTest(e.clientX, e.clientY);
      if (bot) {
        onSelectBot(bot.bot);
      } else if (plot) {
        onSelectCategory(plot.cat.id);
      }
    }
  };

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-3xl border border-sky-200/70 bg-gradient-to-b from-sky-100/80 via-sky-50/70 to-white shadow-[0_18px_50px_-20px_rgba(14,116,144,0.2)] sm:h-[430px] lg:h-[470px]">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          draggingRef.current.active = false;
          hoverStateRef.current = { botId: null, plotId: null };
          setTooltip(null);
        }}
        className="h-full w-full touch-none select-none"
      />

      {/* Top-right controls */}
      <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs backdrop-blur transition hover:bg-white"
          title={autoRotate ? '暂停旋转' : '继续旋转'}
        >
          {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          <span>{autoRotate ? '旋转中' : '已暂停'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            yawRef.current = 0.68;
            pitchRef.current = 0.56;
          }}
          className="inline-flex items-center justify-center rounded-full border border-slate-200/80 bg-white/90 p-1.5 text-slate-700 shadow-xs backdrop-blur transition hover:bg-white"
          title="重置视角"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Top-left interaction hint */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 rounded-full border border-white/80 bg-white/85 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur">
        拖动旋转 · 点地块看岗位 · 点 Bot 看详情
      </div>

      {/* Bottom-left shape legend */}
      <div className="pointer-events-none absolute bottom-3.5 left-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-slate-200/70 bg-white/90 px-3 py-1.5 text-[11px] text-slate-600 shadow-xs backdrop-blur">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-800" /> 定时跑
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-blue-600" /> 叫它干
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="text-[11px] leading-none text-cyan-600">⬡</span> 接工具
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="text-[11px] leading-none text-orange-500">◎</span> 拉群
        </span>
        <span className="inline-flex items-center gap-1">👑 热门</span>
      </div>

      {/* Hover tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 max-w-[220px] -translate-x-1/2 -translate-y-full rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-lg backdrop-blur"
          style={{
            left: Math.min(Math.max(tooltip.x, 110), 460),
            top: Math.max(tooltip.y - 12, 60),
          }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: tooltip.color }}
            />
            <span className="truncate">{tooltip.title}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">{tooltip.subtitle}</p>
        </div>
      )}
    </div>
  );
};
