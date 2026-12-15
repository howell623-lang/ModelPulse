import type { DegradationRisk, Scenario, SpeedFeel, TrafficLight } from '../types/status.ts';

export type Lang = 'zh' | 'en';

export const STORAGE_LANG_KEY = 'modelpulse:lang';

export function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'zh';
  try {
    const urlLang = new URLSearchParams(window.location.search).get('lang');
    if (urlLang === 'en' || urlLang === 'zh') return urlLang;
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
    const nav = (navigator.language || '').toLowerCase();
    return nav.startsWith('zh') ? 'zh' : 'en';
  } catch {
    return 'zh';
  }
}

export const UI_TEXT = {
  zh: {
    subtitle:
      'AI 订阅实时路况 · 负载 0-35% 绿 / 36-70% 橙 / 71-100% 红 · 智力 绿正常 / 黄降智风险 / 红疑似降智（点标签看依据）',
    manifesto: '宣言',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/docs/manifesto/MANIFESTO.zh-CN.md',
    enableNotif: '开启拥堵提醒',
    proSynced: 'Pro 已同步',
    desktopPro: '桌面版 / Pro',
    switchAlertTitle: '切换提醒：',
    switchTo: '切到',
    decisionTitle: '当前实时决策',
    autoRefresh: '每 60s 自动刷新',
    refresh: '刷新',
    refreshing: '刷新中...',
    loading: '加载中...',
    justUpdated: '刚刚更新',
    secAgo: (s: number) => `${s} 秒前更新`,
    minAgo: (m: number) => `${m} 分钟前更新`,
    regionAll: '全部',
    regionGlobal: '海外',
    regionCn: '国内',
    syncToDesktop: '同步到桌面端',
    mySubs: (n: number) => `我的订阅 (${n})`,
    loadingList: '正在聚合全球与国内模型实时路况...',
    emptyList: '当前筛选条件下暂无模型。',
    globalTag: '海外',
    cnTag: '国内',
    subscribedTag: '已订阅',
    loadPrefix: '负载',
    speedPrefix: '体感',
    using: '正在使用 ✓',
    imUsing: '我正在用',
    reporting: '上报中',
    slowBtn: '很卡',
    degradedBtn: '变傻',
    cooldown10m: '10分钟内已上报',
    reportFailed: '上报失败',
    reportedSlow: '已上报很卡 +1',
    reportedDegraded: '已上报变傻 +1',
    networkError: '网络异常',
    footerDefault: 'ModelPulse · 零账号、零 API Key 的实时 AI 订阅路况与智力看板',
    footerAction: '查看桌面版 & Pro 预览 →',
    evidenceFallback: '基于近期负载、官方状态与公开社区信号估算',
    scenarios: {
      general: '日常问答',
      writing: '深度写作',
      coding: '写代码',
    } as Record<Scenario, string>,
    lights: {
      green: '畅通',
      yellow: '偏挤',
      red: '拥堵',
    } as Record<TrafficLight, string>,
    speeds: {
      fast: '快',
      medium: '中',
      slow: '慢',
    } as Record<SpeedFeel, string>,
    qualityLabels: {
      none: '智力正常',
      watch: '降智风险',
      suspected: '疑似降智',
    } as Record<DegradationRisk, string>,
  },
  en: {
    subtitle:
      'Live AI Speed & Intelligence Monitor · Load 0-35% Green / 36-70% Amber / 71-100% Red · Intelligence Green Normal / Amber Risk / Red Suspected (click badge for evidence)',
    manifesto: 'Manifesto',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/MANIFESTO.md',
    enableNotif: 'Enable Alerts',
    proSynced: 'Pro Synced',
    desktopPro: 'macOS App / Pro',
    switchAlertTitle: 'Switch Alert: ',
    switchTo: 'Switch to',
    decisionTitle: 'LIVE DECISION',
    autoRefresh: 'Auto-refresh 60s',
    refresh: 'Refresh',
    refreshing: 'Refreshing...',
    loading: 'Loading...',
    justUpdated: 'Just now',
    secAgo: (s: number) => `${s}s ago`,
    minAgo: (m: number) => `${m}m ago`,
    regionAll: 'All',
    regionGlobal: 'Global',
    regionCn: 'CN',
    syncToDesktop: 'Sync to Mac',
    mySubs: (n: number) => `My Pool (${n})`,
    loadingList: 'Aggregating real-time AI load & intelligence signals...',
    emptyList: 'No models match the current filter.',
    globalTag: 'Global',
    cnTag: 'CN',
    subscribedTag: 'Subscribed',
    loadPrefix: 'Load',
    speedPrefix: 'Speed',
    using: 'Using ✓',
    imUsing: 'Using',
    reporting: 'Sending',
    slowBtn: 'Slow',
    degradedBtn: 'Dumbed',
    cooldown10m: 'Reported (<10m)',
    reportFailed: 'Failed',
    reportedSlow: 'Reported Slow +1',
    reportedDegraded: 'Reported Dumbed +1',
    networkError: 'Network error',
    footerDefault: 'ModelPulse · Login-free, zero-API-key AI speed & intelligence monitor',
    footerAction: 'macOS App & Pro →',
    evidenceFallback: 'Estimated from live load, official status, and public community signals',
    scenarios: {
      general: 'General',
      writing: 'Writing',
      coding: 'Coding',
    } as Record<Scenario, string>,
    lights: {
      green: 'Smooth',
      yellow: 'Busy',
      red: 'Congested',
    } as Record<TrafficLight, string>,
    speeds: {
      fast: 'Fast',
      medium: 'Med',
      slow: 'Slow',
    } as Record<SpeedFeel, string>,
    qualityLabels: {
      none: 'Normal IQ',
      watch: 'IQ Risk',
      suspected: 'Suspected Drop',
    } as Record<DegradationRisk, string>,
  },
} as const;
