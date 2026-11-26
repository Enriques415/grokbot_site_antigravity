export type CategoryId =
  | 'base'
  | 'office'
  | 'media'
  | 'ecommerce'
  | 'finance'
  | 'design'
  | 'life'
  | 'group'
  | 'compute';

export type RunMode = 'schedule' | 'skill' | 'integration' | 'group';

export type Difficulty = 1 | 2 | 3;

export type QuotaCost = '极低' | '低' | '中' | '高';

export interface BotItem {
  id: string;
  name: string;
  category: CategoryId;
  runMode: RunMode;
  difficulty: Difficulty;
  quotaCost: QuotaCost;
  summary: string;
  badge?: string;
  author?: string;
  copies: number;
  views: number;
  isFeatured?: boolean;
  isBeginner?: boolean;
  isTrending?: boolean;
  prep: string[];
  prompt: string;
  manualSteps: string[];
  verification: string[];
  notes: string[];
}

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortTitle: string;
  subtitle: string;
  emoji: string;
  color: string;
  pastelBg: string;
  pastelBorder: string;
  callout?: string;
  pipelineIds?: string[];
}

export interface DeveloperBot {
  id: string;
  name: string;
  tag: string;
  summary: string;
  prompt: string;
}

export interface GenericGuideCard {
  code: '通用 A' | '通用 B' | '通用 C' | '通用 D';
  title: string;
  subtitle: string;
  steps: string[];
}
