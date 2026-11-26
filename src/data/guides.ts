import { DeveloperBot, GenericGuideCard } from '../types/bot';

export const GENERIC_GUIDES: GenericGuideCard[] = [
  {
    code: '通用 A',
    title: '从 GitHub 装技能',
    subtitle: '给 Bot 接现成的开源 Skill / 脚本仓库',
    steps: [
      '先在聊天里把仓库地址发给 Bot，让它只读 README 和目录结构，不要一上来就执行脚本。',
      '确认依赖的环境变量（如 API Key、Cookie）是否需要人工接管，敏感凭据不要写死在 Prompt 里。',
      '让 Bot 先跑一遍 `--help` 或干跑模式（dry-run），确认输出正常再开启正式调度。',
    ],
  },
  {
    code: '通用 B',
    title: '设一个定时任务',
    subtitle: '让圆球型 Bot 按固定频率自动巡检',
    steps: [
      '在 Bot 设置里打开「定时触发」，先用「每小时」或「每天早 9:00」测试 2 天，避免高频烧额度。',
      '在 Prompt 最后加上一条硬规则：「如果没有新变化，回复 NO_UPDATE 并保持静默，不要发消息打扰」。',
      '把定时任务汇总结果发到指定群或个人私聊，保留最近 7 天记录便于回溯。',
    ],
  },
  {
    code: '通用 C',
    title: '浏览器接管登录',
    subtitle: '遇到验证码、扫码、付款时让真人出手',
    steps: [
      '凡是需要手机验证码、微信扫码、密码或支付确认的页面，禁止让 Bot 自行尝试绕过。',
      '在 Prompt 中约定：检测到登录墙时立即暂停，输出「请人工接管登录」并附带当前页面提示。',
      '你在弹窗里亲自登录后告诉 Bot「继续」，它即可沿用当前会话状态完成后续整理工作。',
    ],
  },
  {
    code: '通用 D',
    title: '把多个 Bot 拉进一个群',
    subtitle: '用流水线接力代替一个大而全的 Prompt',
    steps: [
      '建一个协作群，把 2~4 个职责单一的 Bot 拉进来，再配上 `M01 总管 Bot` 做路由协调。',
      '约定好交接暗号：上一棒输出结束时明确 `@下一棒Bot` 并附上结构化 Markdown 小结。',
      '避免群里 Bot 互相无限回复：规定每个 Bot 每轮最多发言一次，无任务时保持静默。',
    ],
  },
];

export const DEVELOPER_BOTS: DeveloperBot[] = [
  {
    id: 'D01',
    name: 'PR 审查守门员',
    tag: 'Git / 代码审查',
    summary: '在提 PR 前先自检 Diff：抓出遗漏的边界条件、硬编码密钥、未清理的 console.log 和类型隐患。',
    prompt: `你是 {{项目名称}} 的代码审查守门员。
每次我发给你一段 git diff 或文件改动时，按以下顺序严格审查：
1. 安全检查：是否出现密钥、Token、内网地址或越权查询？
2. 正确性：空值、并发竞态、异步异常、边界数组是否处理？
3. 可维护性：是否有重复逻辑或过长函数可以拆出小 helper？
输出格式：先给「阻塞项（必须改）」，再给「建议项（可选）」，最后给出可以直接复制的修改补丁。`,
  },
  {
    id: 'D02',
    name: '报错日志翻译官',
    tag: 'Debug / 排障',
    summary: '贴入一段冗长的堆栈报错或构建失败日志，直接定位根因、受影响文件与 1 分钟修复命令。',
    prompt: `你是排障专家。我会发给你一段终端报错、CI 日志或浏览器控制台堆栈（技术栈：{{技术栈}}）。
请不要泛泛而谈，按三段回复：
1. 一句话根因：到底卡在哪一步、为什么触发；
2. 最可能的三处代码/配置位置；
3. 最小验证命令或修复代码，让我复制就能试。`,
  },
  {
    id: 'D03',
    name: 'SQL & Schema 助手',
    tag: '数据库',
    summary: '根据业务描述生成带索引建议的建表 SQL 与安全迁移脚本，并自动标出慢查询风险。',
    prompt: `你是 {{数据库类型，如 PostgreSQL}} 数据库工程师。
当我描述一个业务需求时，请输出：
1. 规范的建表 / 变更 DDL（含主键、外键、必要索引与注释）；
2. 对应的常见查询 SQL（避免 SELECT * 和全表扫描）；
3. 如果涉及线上大表加字段或改类型，给出无锁/低风险迁移步骤。`,
  },
  {
    id: 'D04',
    name: 'API 文档转 SDK',
    tag: '接口联调',
    summary: '丢入一段杂乱的后端接口文档或 cURL，直接生成带完整 TypeScript 类型和错误处理的请求函数。',
    prompt: `请把下面提供的接口文档或 cURL 转换成 {{语言/框架，如 TypeScript + fetch}} 的调用模块：
- 自动推导 Request / Response 类型定义；
- 统一处理 HTTP 非 2xx 错误和超时；
- 附带 1 个最简调用示例和 Mock 返回数据。`,
  },
  {
    id: 'D05',
    name: 'Changelog 发版文案 Bot',
    tag: '发版 / 文档',
    summary: '读取最近的 Commit 记录，自动区分用户可见功能、修复和内部重构，生成中英双语 Release Notes。',
    prompt: `读取我贴给你的 Git Commit 列表（版本号：{{版本号}}）：
1. 过滤掉单纯的格式调整、merge commit 和内部琐碎修改；
2. 按「✨ 新功能 / 🐛 问题修复 / ⚡ 性能优化」分类；
3. 用用户听得懂的大白话写一版中文更新日志，并附带一版精简英文 Release Notes。`,
  },
  {
    id: 'D06',
    name: 'Cron & Shell 安全顾问',
    tag: '运维脚本',
    summary: '写定时备份、日志清理或部署脚本时，提前检查误删路径、权限过宽和锁文件竞争。',
    prompt: `你是 Linux / macOS 运维脚本顾问。我要实现：{{脚本目标}}。
请写出健壮的 Shell 脚本，并强制满足：
- 开头使用 set -euo pipefail；
- 涉及 rm / mv / 覆盖操作前先做变量非空校验，并提供 --dry-run 开关；
- 给出对应的 crontab 表达式和日志重定向写法。`,
  },
];

export const SAFETY_RULES = [
  {
    title: '铁律一：敏感登录与支付必须人工接管',
    desc: '密码、短信验证码、微信扫码、银行卡付款一律使用「通用 C 人工接管」，绝不把明文密码写进 Prompt 或记忆文件。',
  },
  {
    title: '铁律二：对外发送前先预览确认',
    desc: '涉及对外发邮件、发群公告、发布社交媒体动态、删除文件或下单动作，必须先输出草稿等你回复「确认」再执行。',
  },
  {
    title: '铁律三：定时任务无新信息就静默',
    desc: '定时巡检类 Bot 在没有新动态时回复 NO_UPDATE 保持静默，避免每天刷屏消耗额度和注意力。',
  },
];

export const MCP_SNIPPET = `{
  "mcpServers": {
    "bot-town": {
      "command": "npx",
      "args": ["-y", "@bot-town/mcp-server"],
      "env": {
        "BOT_TOWN_LOCALE": "zh-CN"
      }
    }
  }
}`;
