# BotTown · AI 工具小镇

灵感参考自 `https://www.mdldm.club/grok-bots`，基于 React + TypeScript + Vite + Tailwind CSS 构建的交互式 AI Bot Prompt 目录与 3D 小镇展示站点。

## 功能特性

- **交互式 3D 小镇画布**：基于 HTML5 Canvas 实现的等距 3D 小镇，支持拖拽旋转、悬浮提示、按岗位地块跳转、点击 3D 小人直达详情。
- **按岗位与运行方式筛选**：内置 37 个精选 Prompt（底座、打工人、自媒体、电商、财务、设计、生活、拉群、算力接入），支持 `⌘K` 全局搜索与运行模式筛选。
- **在线变量填空 & 一键复制**：详情抽屉自动识别 `{{变量}}` 占位符并支持在线填入后一键复制。
- **社区投稿与本地持久化**：支持在线投稿新 Bot（持久化至 `localStorage`），并即时入住 3D 小镇。

## 本地运行

```bash
npm install
npm run dev
```

## 生产构建

```bash
npm run build
```
