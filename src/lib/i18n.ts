import type {
  DegradationEvidenceItem,
  DegradationRisk,
  ModelStatusItem,
  Scenario,
  SpeedFeel,
  TrafficLight,
} from '../types/status.ts';

export type Lang = 'zh' | 'en' | 'ja' | 'ko' | 'es' | 'fr';

export const LANG_OPTIONS: Array<{ code: Lang; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'es', label: 'ES' },
  { code: 'fr', label: 'FR' },
];

export const VALID_LANGS = new Set<Lang>(['zh', 'en', 'ja', 'ko', 'es', 'fr']);
export const STORAGE_LANG_KEY = 'modelpulse:lang';

export function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  try {
    const urlLang = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (urlLang && VALID_LANGS.has(urlLang as Lang)) return urlLang as Lang;
    const saved = localStorage.getItem(STORAGE_LANG_KEY)?.toLowerCase();
    if (saved && VALID_LANGS.has(saved as Lang)) return saved as Lang;
    const nav = (navigator.language || '').toLowerCase();
    if (nav.startsWith('zh')) return 'zh';
    if (nav.startsWith('ja')) return 'ja';
    if (nav.startsWith('ko')) return 'ko';
    if (nav.startsWith('es')) return 'es';
    if (nav.startsWith('fr')) return 'fr';
    return 'en';
  } catch {
    return 'en';
  }
}

export interface UiDictionary {
  subtitle: string;
  manifesto: string;
  manifestoUrl: string;
  enableNotif: string;
  proSynced: string;
  desktopPro: string;
  switchAlertTitle: string;
  switchTo: string;
  decisionTitle: string;
  autoRefresh: string;
  refresh: string;
  refreshing: string;
  loading: string;
  justUpdated: string;
  secAgo: (s: number) => string;
  minAgo: (m: number) => string;
  regionAll: string;
  regionGlobal: string;
  regionCn: string;
  syncToDesktop: string;
  mySubs: (n: number) => string;
  loadingList: string;
  emptyList: string;
  globalTag: string;
  cnTag: string;
  subscribedTag: string;
  loadPrefix: string;
  speedPrefix: string;
  using: string;
  imUsing: string;
  reporting: string;
  slowBtn: string;
  degradedBtn: string;
  cooldown10m: string;
  reportFailed: string;
  reportedSlow: string;
  reportedDegraded: string;
  networkError: string;
  footerDefault: string;
  footerAction: string;
  sponsorPrefix: string;
  evidenceFallback: string;
  topPickText: (rec: ModelStatusItem, backup: ModelStatusItem | null) => string;
  switchAlertBody: (active: ModelStatusItem, rec: ModelStatusItem) => string;
  scenarios: Record<Scenario, string>;
  lights: Record<TrafficLight, string>;
  speeds: Record<SpeedFeel, string>;
  qualityLabels: Record<DegradationRisk, string>;
  subsModal: {
    title: string;
    desc: string;
    close: string;
    globalGroup: string;
    cnGroup: string;
    reset: string;
    done: (n: number) => string;
  };
  proModal: {
    title: string;
    close: string;
    freeTitle: string;
    freeItems: [string, string, string];
    proTitle: string;
    proItems: [string, string, string, string];
    syncTitle: string;
    activated: string;
    syncedDesc: string;
    deactivate: string;
    deactivatedMsg: string;
    placeholder: string;
    verifying: string;
    activateBtn: string;
    enterKeyMsg: string;
    activatedMsg: string;
    invalidKeyMsg: string;
    unnotarizedTip: string;
    comingSoonHint: string;
    downloadFree: string;
    buyPro: string;
  };
}

export const UI_TEXT: Record<Lang, UiDictionary> = {
  zh: {
    subtitle:
      'AI 订阅实时路况 · 负载 0-35% 绿 / 36-70% 橙 / 71-100% 红 · 智力 绿正常 / 黄降智风险 / 红疑似降智（点标签看依据）',
    manifesto: '宣言',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/docs/manifesto/MANIFESTO.zh-CN.md',
    enableNotif: '开启拥堵提醒',
    proSynced: 'Pro 已同步',
    desktopPro: 'macOS 桌面版',
    switchAlertTitle: '切换提醒：',
    switchTo: '切到',
    decisionTitle: '当前实时决策',
    autoRefresh: '每 60s 自动刷新',
    refresh: '刷新',
    refreshing: '刷新中...',
    loading: '加载中...',
    justUpdated: '刚刚更新',
    secAgo: (s) => `${s} 秒前更新`,
    minAgo: (m) => `${m} 分钟前更新`,
    regionAll: '全部',
    regionGlobal: '海外',
    regionCn: '国内',
    syncToDesktop: '同步到桌面端',
    mySubs: (n) => `我的订阅 (${n})`,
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
    footerAction: '下载 macOS 免费版 →',
    sponsorPrefix: '赞助',
    evidenceFallback: '基于近期负载、官方状态与公开社区信号估算',
    topPickText: (rec, backup) =>
      `当前首选 ${rec.shortName}（负载 ${rec.congestionScore}%）${backup ? `，备选 ${backup.shortName}` : ''}。`,
    switchAlertBody: (active, rec) =>
      `你正在使用的 ${active.shortName} 当前负载 ${active.congestionScore}%，建议切换至 ${rec.shortName}（负载 ${rec.congestionScore}%）。`,
    scenarios: { general: '日常问答', writing: '深度写作', coding: '写代码' },
    lights: { green: '畅通', yellow: '偏挤', red: '拥堵' },
    speeds: { fast: '快', medium: '中', slow: '慢' },
    qualityLabels: { none: '智力正常', watch: '降智风险', suspected: '疑似降智' },
    subsModal: {
      title: '我的订阅池',
      desc: '配置仅保存在本地浏览器，顶部推荐与切换提醒严格只在已选池内计算。',
      close: '关闭',
      globalGroup: '海外主流 (Global)',
      cnGroup: '国内主流 (CN)',
      reset: '恢复默认主流组合',
      done: (n) => `完成 (${n})`,
    },
    proModal: {
      title: 'ModelPulse macOS 菜单栏客户端（完全免费）',
      close: '关闭',
      freeTitle: '全部功能 100% 免费开源',
      freeItems: [
        '顶部菜单栏实时状态圆点 + 弹出卡片查看负载与智力状态',
        '最多订阅 3 个常用模型，5 分钟自动刷新，支持众包“很卡/变傻”上报',
        '底部展示单行原生赞助位',
      ],
      proTitle: '桌面 Pro 版（License 激活）',
      proItems: [
        '顶部菜单栏常驻「圆点 + 负载 %」，1 分钟高频刷新，不限订阅模型数',
        '双向 macOS 原生通知（拥堵提醒切走 + 恢复绿灯提醒切回）',
        '12 小时双时区潮汐错峰参考 + 自动隐藏底部赞助条',
        '一键切换 Agent 模型：执行本地 CLI / JSON 脚本或直达网页',
      ],
      syncTitle: 'Pro 激活码云端同步',
      activated: '已激活',
      syncedDesc: '订阅池、场景与“我正在用”已开启云端自动同步',
      deactivate: '退出激活',
      deactivatedMsg: '已退出 Pro 同步',
      placeholder: '输入 Pro License Key',
      verifying: '验证中...',
      activateBtn: '激活同步',
      enterKeyMsg: '请输入有效的 Pro 激活码',
      activatedMsg: '已激活，正在与桌面端云端同步',
      invalidKeyMsg: '激活码无效或已过期',
      unnotarizedTip:
        '首次打开提示未公证时：右键点击 ModelPulse.app 选择“打开”，或执行 xattr -cr /Applications/ModelPulse.app。',
      comingSoonHint: '即将开放购买，敬请期待（支持内测激活码提前在桌面端激活体验）。',
      downloadFree: '下载 macOS 免费版 →',
      buyPro: '购买 Pro 激活码',
    },
  },
  en: {
    subtitle:
      'Live AI Speed & Intelligence Monitor · Load 0-35% Green / 36-70% Amber / 71-100% Red · Intelligence Green Normal / Amber Risk / Red Suspected (click badge for evidence)',
    manifesto: 'Manifesto',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/MANIFESTO.md',
    enableNotif: 'Enable Alerts',
    proSynced: 'Pro Synced',
    desktopPro: 'macOS App',
    switchAlertTitle: 'Switch Alert: ',
    switchTo: 'Switch to',
    decisionTitle: 'LIVE DECISION',
    autoRefresh: 'Auto-refresh 60s',
    refresh: 'Refresh',
    refreshing: 'Refreshing...',
    loading: 'Loading...',
    justUpdated: 'Just now',
    secAgo: (s) => `${s}s ago`,
    minAgo: (m) => `${m}m ago`,
    regionAll: 'All',
    regionGlobal: 'Global',
    regionCn: 'CN',
    syncToDesktop: 'Sync to Mac',
    mySubs: (n) => `My Pool (${n})`,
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
    footerAction: 'Download macOS App (Free) →',
    sponsorPrefix: 'Sponsor',
    evidenceFallback: 'Estimated from live load, official status, and public community signals',
    topPickText: (rec, backup) =>
      `Top pick: ${rec.shortName} (Load ${rec.congestionScore}%)${backup ? ` — Backup: ${backup.shortName}` : ''}.`,
    switchAlertBody: (active, rec) =>
      `Your active model ${active.shortName} is at ${active.congestionScore}% load. Consider switching to ${rec.shortName} (${rec.congestionScore}% load).`,
    scenarios: { general: 'General', writing: 'Writing', coding: 'Coding' },
    lights: { green: 'Smooth', yellow: 'Busy', red: 'Congested' },
    speeds: { fast: 'Fast', medium: 'Med', slow: 'Slow' },
    qualityLabels: { none: 'Normal IQ', watch: 'IQ Risk', suspected: 'Suspected Drop' },
    subsModal: {
      title: 'My Subscription Pool',
      desc: 'Saved locally in your browser. Decisions and alerts only evaluate models you pay for.',
      close: 'Close',
      globalGroup: 'Global Models',
      cnGroup: 'China Models (CN)',
      reset: 'Reset defaults',
      done: (n) => `Done (${n})`,
    },
    proModal: {
      title: 'ModelPulse for macOS (100% Free)',
      close: 'Close',
      freeTitle: 'All Features Free & Open Source',
      freeItems: [
        'Live menu bar status dot + popover with load % and intelligence badges',
        'Up to 3 subscribed models, 5-min auto-refresh, crowdsourced Slow/Dumbed reports',
        'Single-line native sponsor bar at bottom',
      ],
      proTitle: 'macOS Pro (License Key)',
      proItems: [
        'Always-on menu bar dot + load %, 1-min refresh, unlimited subscriptions',
        'Two-way native macOS alerts (degradation warning + recovery notice)',
        '12-hour dual-timezone off-peak forecast + ad-free experience',
        'One-click Agent Switch: run local CLI / JSON scripts or open web',
      ],
      syncTitle: 'Pro License Cloud Sync',
      activated: 'Active',
      syncedDesc: 'Your pool, scenario, and active model sync automatically across Web & Mac',
      deactivate: 'Sign out',
      deactivatedMsg: 'Signed out of Pro sync',
      placeholder: 'Enter Pro License Key',
      verifying: 'Verifying...',
      activateBtn: 'Activate',
      enterKeyMsg: 'Please enter a valid Pro License Key',
      activatedMsg: 'Activated! Syncing with macOS app...',
      invalidKeyMsg: 'Invalid or expired license key',
      unnotarizedTip:
        'First launch (unnotarized): Right-click ModelPulse.app → Open, or run xattr -cr /Applications/ModelPulse.app.',
      comingSoonHint: 'Checkout opening soon (test keys can activate immediately in Settings).',
      downloadFree: 'Download macOS Free →',
      buyPro: 'Buy Pro License',
    },
  },
  ja: {
    subtitle:
      'AIリアルタイム負荷・知性モニター · 負荷 0-35% 緑 / 36-70% 橙 / 71-100% 赤 · 知性 緑正常 / 黄リスク / 赤低下疑い（クリックで根拠）',
    manifesto: '宣言',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/docs/manifesto/MANIFESTO.ja.md',
    enableNotif: '通知を有効化',
    proSynced: 'Pro 同期中',
    desktopPro: 'macOS版（無料）',
    switchAlertTitle: '切替アラート：',
    switchTo: '切替先',
    decisionTitle: 'リアルタイム推奨',
    autoRefresh: '60秒自動更新',
    refresh: '更新',
    refreshing: '更新中...',
    loading: '読込中...',
    justUpdated: 'たった今',
    secAgo: (s) => `${s}秒前`,
    minAgo: (m) => `${m}分前`,
    regionAll: 'すべて',
    regionGlobal: '海外',
    regionCn: '中国',
    syncToDesktop: 'Macへ同期',
    mySubs: (n) => `購読中 (${n})`,
    loadingList: '世界中のAI負荷・知性シグナルを集計中...',
    emptyList: '条件に一致するモデルがありません。',
    globalTag: 'Global',
    cnTag: 'CN',
    subscribedTag: '購読中',
    loadPrefix: '負荷',
    speedPrefix: '速度',
    using: '使用中 ✓',
    imUsing: '使用中',
    reporting: '送信中',
    slowBtn: '遅い',
    degradedBtn: '劣化',
    cooldown10m: '10分以内に報告済',
    reportFailed: '失敗',
    reportedSlow: '遅延報告 +1',
    reportedDegraded: '劣化報告 +1',
    networkError: '通信エラー',
    footerDefault: 'ModelPulse · ログイン不要・APIキー不要のAI負荷＆知性モニター',
    footerAction: 'macOS 無料版をダウンロード →',
    sponsorPrefix: 'スポンサー',
    evidenceFallback: '負荷・公式ステータス・公開コミュニティ情報から推定',
    topPickText: (rec, backup) =>
      `現在の最有力：${rec.shortName}（負荷 ${rec.congestionScore}%）${backup ? `・代替：${backup.shortName}` : ''}。`,
    switchAlertBody: (active, rec) =>
      `使用中の ${active.shortName} は負荷 ${active.congestionScore}% です。${rec.shortName}（負荷 ${rec.congestionScore}%）への切替を推奨します。`,
    scenarios: { general: '日常質問', writing: '執筆', coding: 'コード' },
    lights: { green: '快適', yellow: 'やや混雑', red: '混雑' },
    speeds: { fast: '速い', medium: '普通', slow: '遅い' },
    qualityLabels: { none: '知性正常', watch: '低下リスク', suspected: '低下の疑い' },
    subsModal: {
      title: '購読モデル一覧',
      desc: 'ブラウザにローカル保存され、推奨とアラートは選択モデル内でのみ計算されます。',
      close: '閉じる',
      globalGroup: '海外モデル (Global)',
      cnGroup: '中国モデル (CN)',
      reset: '初期設定に戻す',
      done: (n) => `完了 (${n})`,
    },
    proModal: {
      title: 'ModelPulse macOS メニューバー版（完全無料）',
      close: '閉じる',
      freeTitle: '全機能 100% 無料・オープンソース',
      freeItems: [
        'メニューバーに状態ドット常駐＋ポップオーバーで負荷と知性状態を表示',
        '最大3モデル購読・5分自動更新・遅延/劣化報告に対応',
        '下部に1行のスポンサー表示あり',
      ],
      proTitle: 'Pro版（ライセンス認証）',
      proItems: [
        'メニューバーに「ドット＋負荷%」常駐・1分更新・モデル数無制限',
        '双方向ネイティブ通知（混雑アラート＋回復通知）',
        '12時間オフピーク予測＋スポンサー非表示',
        'ワンクリック Agent 切替（ローカル CLI / JSON / Web）',
      ],
      syncTitle: 'Pro ライセンス クラウド同期',
      activated: '有効',
      syncedDesc: '購読プール・シナリオ・使用中モデルを Web と Mac で自動同期中',
      deactivate: '解除',
      deactivatedMsg: 'Pro 同期を解除しました',
      placeholder: 'Pro ライセンスキーを入力',
      verifying: '確認中...',
      activateBtn: '有効化',
      enterKeyMsg: 'ライセンスキーを入力してください',
      activatedMsg: '有効化しました。クラウド同期を開始します',
      invalidKeyMsg: '無効または期限切れのキーです',
      unnotarizedTip:
        '初回起動時：ModelPulse.app を右クリック→「開く」、または xattr -cr /Applications/ModelPulse.app を実行。',
      comingSoonHint: '購入ページはまもなく公開予定です。',
      downloadFree: 'macOS 無料版をダウンロード →',
      buyPro: 'Pro ライセンスを購入',
    },
  },
  ko: {
    subtitle:
      '실시간 AI 속도·지능 모니터 · 부하 0-35% 초록 / 36-70% 주황 / 71-100% 빨강 · 지능 정상 / 위험 / 저하 의심 (배지 클릭 시 근거)',
    manifesto: '선언문',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/docs/manifesto/MANIFESTO.ko.md',
    enableNotif: '알림 켜기',
    proSynced: 'Pro 동기화됨',
    desktopPro: 'macOS 앱 (무료)',
    switchAlertTitle: '전환 알림: ',
    switchTo: '전환',
    decisionTitle: '실시간 추천',
    autoRefresh: '60초 자동 새로고침',
    refresh: '새로고침',
    refreshing: '갱신 중...',
    loading: '로딩 중...',
    justUpdated: '방금 전',
    secAgo: (s) => `${s}초 전`,
    minAgo: (m) => `${m}분 전`,
    regionAll: '전체',
    regionGlobal: '글로벌',
    regionCn: '중국',
    syncToDesktop: 'Mac 동기화',
    mySubs: (n) => `내 구독 (${n})`,
    loadingList: '실시간 AI 부하 및 지능 신호를 집계하는 중...',
    emptyList: '조건에 맞는 모델이 없습니다.',
    globalTag: 'Global',
    cnTag: 'CN',
    subscribedTag: '구독 중',
    loadPrefix: '부하',
    speedPrefix: '속도',
    using: '사용 중 ✓',
    imUsing: '사용 중',
    reporting: '전송 중',
    slowBtn: '느림',
    degradedBtn: '저하',
    cooldown10m: '10분 내 제보됨',
    reportFailed: '실패',
    reportedSlow: '느림 제보 +1',
    reportedDegraded: '저하 제보 +1',
    networkError: '네트워크 오류',
    footerDefault: 'ModelPulse · 로그인·API 키 없는 실시간 AI 부하 & 지능 모니터',
    footerAction: 'macOS 무료 앱 다운로드 →',
    sponsorPrefix: '스폰서',
    evidenceFallback: '실시간 부하, 공식 상태 및 커뮤니티 신호 기반 추정',
    topPickText: (rec, backup) =>
      `추천 모델: ${rec.shortName} (부하 ${rec.congestionScore}%)${backup ? ` · 대안: ${backup.shortName}` : ''}.`,
    switchAlertBody: (active, rec) =>
      `사용 중인 ${active.shortName} 부하가 ${active.congestionScore}%입니다. ${rec.shortName} (부하 ${rec.congestionScore}%) 전환을 권장합니다.`,
    scenarios: { general: '일반', writing: '글쓰기', coding: '코딩' },
    lights: { green: '원활', yellow: '혼잡', red: '과부하' },
    speeds: { fast: '빠름', medium: '보통', slow: '느림' },
    qualityLabels: { none: '지능 정상', watch: '저하 위험', suspected: '저하 의심' },
    subsModal: {
      title: '내 구독 모델',
      desc: '브라우저에 로컬 저장되며 추천 및 알림은 선택한 모델 내에서만 계산됩니다.',
      close: '닫기',
      globalGroup: '글로벌 모델',
      cnGroup: '중국 모델 (CN)',
      reset: '기본값 복원',
      done: (n) => `완료 (${n})`,
    },
    proModal: {
      title: 'ModelPulse macOS 메뉴바 앱 (100% 무료)',
      close: '닫기',
      freeTitle: '모든 기능 100% 무료 · 오픈소스',
      freeItems: [
        '메뉴바 상태 점 표시 + 팝오버에서 부하 및 지능 상태 확인',
        '최대 3개 모델 구독, 5분 자동 갱신, 느림/저하 제보 지원',
        '하단 1줄 스폰서 배너 표시',
      ],
      proTitle: 'Pro 버전 (라이선스 키)',
      proItems: [
        '메뉴바에 상태 점 + 부하% 상시 표시, 1분 갱신, 무제한 구독',
        '양방향 macOS 네이티브 알림 (혼잡 경고 + 회복 알림)',
        '12시간 한산 시간대 예측 + 스폰서 숨김',
        '원클릭 Agent 전환 (로컬 CLI / JSON / 웹)',
      ],
      syncTitle: 'Pro 라이선스 클라우드 동기화',
      activated: '활성화됨',
      syncedDesc: '구독 풀, 시나리오, 사용 중 모델이 웹과 Mac 간 자동 동기화됩니다',
      deactivate: '해제',
      deactivatedMsg: 'Pro 동기화가 해제되었습니다',
      placeholder: 'Pro 라이선스 키 입력',
      verifying: '확인 중...',
      activateBtn: '활성화',
      enterKeyMsg: '유효한 라이선스 키를 입력하세요',
      activatedMsg: '활성화 완료! 클라우드 동기화 중...',
      invalidKeyMsg: '유효하지 않거나 만료된 키입니다',
      unnotarizedTip:
        '첫 실행 시: ModelPulse.app 우클릭 → 열기, 또는 xattr -cr /Applications/ModelPulse.app 실행.',
      comingSoonHint: '결제 페이지가 곧 오픈됩니다.',
      downloadFree: 'macOS 무료 다운로드 →',
      buyPro: 'Pro 라이선스 구매',
    },
  },
  es: {
    subtitle:
      'Monitor de Velocidad e Inteligencia IA · Carga 0-35% Verde / 36-70% Ámbar / 71-100% Rojo · Inteligencia Normal / Riesgo / Degradada (clic para ver evidencia)',
    manifesto: 'Manifiesto',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/docs/manifesto/MANIFESTO.es.md',
    enableNotif: 'Activar alertas',
    proSynced: 'Pro sincronizado',
    desktopPro: 'App macOS (Gratis)',
    switchAlertTitle: 'Alerta de cambio: ',
    switchTo: 'Cambiar a',
    decisionTitle: 'DECISIÓN EN VIVO',
    autoRefresh: 'Auto 60s',
    refresh: 'Actualizar',
    refreshing: 'Actualizando...',
    loading: 'Cargando...',
    justUpdated: 'Ahora',
    secAgo: (s) => `hace ${s}s`,
    minAgo: (m) => `hace ${m}m`,
    regionAll: 'Todos',
    regionGlobal: 'Global',
    regionCn: 'CN',
    syncToDesktop: 'Sincronizar Mac',
    mySubs: (n) => `Mi lista (${n})`,
    loadingList: 'Agregando señales en tiempo real de carga e inteligencia...',
    emptyList: 'No hay modelos con este filtro.',
    globalTag: 'Global',
    cnTag: 'CN',
    subscribedTag: 'Suscrito',
    loadPrefix: 'Carga',
    speedPrefix: 'Vel.',
    using: 'En uso ✓',
    imUsing: 'Usar',
    reporting: 'Enviando',
    slowBtn: 'Lento',
    degradedBtn: 'Torpe',
    cooldown10m: 'Reportado (<10m)',
    reportFailed: 'Error',
    reportedSlow: 'Lento +1',
    reportedDegraded: 'Degradado +1',
    networkError: 'Error de red',
    footerDefault: 'ModelPulse · Monitor de IA sin cuenta ni API key',
    footerAction: 'Descargar App macOS Gratis →',
    sponsorPrefix: 'Patrocinador',
    evidenceFallback: 'Estimado según carga, estado oficial y comunidad',
    topPickText: (rec, backup) =>
      `Mejor opción: ${rec.shortName} (Carga ${rec.congestionScore}%)${backup ? ` — Alternativa: ${backup.shortName}` : ''}.`,
    switchAlertBody: (active, rec) =>
      `${active.shortName} está al ${active.congestionScore}% de carga. Considera cambiar a ${rec.shortName} (${rec.congestionScore}%).`,
    scenarios: { general: 'General', writing: 'Escritura', coding: 'Código' },
    lights: { green: 'Fluido', yellow: 'Ocupado', red: 'Saturado' },
    speeds: { fast: 'Rápido', medium: 'Medio', slow: 'Lento' },
    qualityLabels: { none: 'IQ Normal', watch: 'Riesgo IQ', suspected: 'Posible caída' },
    subsModal: {
      title: 'Mis Suscripciones',
      desc: 'Guardado localmente. Las recomendaciones solo evalúan los modelos que pagas.',
      close: 'Cerrar',
      globalGroup: 'Modelos Globales',
      cnGroup: 'Modelos China (CN)',
      reset: 'Restablecer',
      done: (n) => `Listo (${n})`,
    },
    proModal: {
      title: 'ModelPulse para macOS (100% Gratis)',
      close: 'Cerrar',
      freeTitle: 'Todas las funciones gratis y open source',
      freeItems: [
        'Punto de estado en la barra superior + panel de carga e inteligencia',
        'Hasta 3 modelos, actualización cada 5 min y reportes comunitarios',
        'Línea discreta de patrocinador abajo',
      ],
      proTitle: 'macOS Pro (Licencia)',
      proItems: [
        'Punto + carga % siempre visible, actualización cada 1 min, modelos ilimitados',
        'Alertas nativas bidireccionales (saturación y recuperación)',
        'Previsión de horas valle 12h + sin patrocinador',
        'Cambio de agente en 1 clic (CLI / JSON / web)',
      ],
      syncTitle: 'Sincronización en la nube Pro',
      activated: 'Activo',
      syncedDesc: 'Sincronización automática entre Web y Mac activada',
      deactivate: 'Salir',
      deactivatedMsg: 'Sesión Pro cerrada',
      placeholder: 'Introduce tu Pro License Key',
      verifying: 'Verificando...',
      activateBtn: 'Activar',
      enterKeyMsg: 'Introduce una clave válida',
      activatedMsg: '¡Activado! Sincronizando...',
      invalidKeyMsg: 'Clave inválida o expirada',
      unnotarizedTip:
        'Primer inicio: clic derecho en ModelPulse.app → Abrir, o ejecuta xattr -cr /Applications/ModelPulse.app.',
      comingSoonHint: 'Compra disponible muy pronto.',
      downloadFree: 'Descargar macOS Gratis →',
      buyPro: 'Comprar Licencia Pro',
    },
  },
  fr: {
    subtitle:
      'Moniteur IA Vitesse & Intelligence · Charge 0-35% Vert / 36-70% Ambre / 71-100% Rouge · Intelligence Normale / Risque / Dégradée (cliquer pour preuves)',
    manifesto: 'Manifeste',
    manifestoUrl: 'https://github.com/howell623-lang/ModelPulse/blob/main/docs/manifesto/MANIFESTO.fr.md',
    enableNotif: 'Activer alertes',
    proSynced: 'Pro synchronisé',
    desktopPro: 'App macOS (Gratuit)',
    switchAlertTitle: 'Alerte bascule : ',
    switchTo: 'Passer à',
    decisionTitle: 'DÉCISION EN DIRECT',
    autoRefresh: 'Auto 60s',
    refresh: 'Actualiser',
    refreshing: 'Actualisation...',
    loading: 'Chargement...',
    justUpdated: "À l'instant",
    secAgo: (s) => `il y a ${s}s`,
    minAgo: (m) => `il y a ${m}m`,
    regionAll: 'Tous',
    regionGlobal: 'Global',
    regionCn: 'CN',
    syncToDesktop: 'Sync Mac',
    mySubs: (n) => `Mes abos (${n})`,
    loadingList: 'Agrégation des signaux de charge et intelligence IA...',
    emptyList: 'Aucun modèle pour ce filtre.',
    globalTag: 'Global',
    cnTag: 'CN',
    subscribedTag: 'Abonné',
    loadPrefix: 'Charge',
    speedPrefix: 'Vit.',
    using: 'Actif ✓',
    imUsing: 'Utiliser',
    reporting: 'Envoi',
    slowBtn: 'Lent',
    degradedBtn: 'Dégradé',
    cooldown10m: 'Signalé (<10m)',
    reportFailed: 'Échec',
    reportedSlow: 'Lent +1',
    reportedDegraded: 'Dégradé +1',
    networkError: 'Erreur réseau',
    footerDefault: 'ModelPulse · Moniteur IA sans compte ni clé API',
    footerAction: 'Télécharger App macOS Gratuit →',
    sponsorPrefix: 'Sponsor',
    evidenceFallback: 'Estimé selon la charge, le statut officiel et la communauté',
    topPickText: (rec, backup) =>
      `Meilleur choix : ${rec.shortName} (Charge ${rec.congestionScore}%)${backup ? ` — Secours : ${backup.shortName}` : ''}.`,
    switchAlertBody: (active, rec) =>
      `${active.shortName} est à ${active.congestionScore}% de charge. Passez plutôt sur ${rec.shortName} (${rec.congestionScore}%).`,
    scenarios: { general: 'Général', writing: 'Rédaction', coding: 'Code' },
    lights: { green: 'Fluide', yellow: 'Chargé', red: 'Saturé' },
    speeds: { fast: 'Rapide', medium: 'Moyen', slow: 'Lent' },
    qualityLabels: { none: 'IQ Normal', watch: 'Risque IQ', suspected: 'Baisse suspectée' },
    subsModal: {
      title: 'Mes Abonnements',
      desc: 'Stocké localement. Les recommandations ne concernent que vos modèles.',
      close: 'Fermer',
      globalGroup: 'Modèles Globaux',
      cnGroup: 'Modèles Chine (CN)',
      reset: 'Réinitialiser',
      done: (n) => `Terminé (${n})`,
    },
    proModal: {
      title: 'ModelPulse pour macOS (100% Gratuit)',
      close: 'Fermer',
      freeTitle: 'Toutes les fonctionnalités gratuites & open source',
      freeItems: [
        'Point de statut dans la barre de menus + charge et intelligence',
        "Jusqu'à 3 modèles, actualisation 5 min et signalements communautaires",
        'Bandeau sponsor discret en bas',
      ],
      proTitle: 'macOS Pro (Licence)',
      proItems: [
        'Point + charge % permanent, actualisation 1 min, modèles illimités',
        'Alertes natives bidirectionnelles (saturation et retour au vert)',
        'Prévision heures creuses 12h + sans sponsor',
        'Bascule Agent en 1 clic (CLI / JSON / web)',
      ],
      syncTitle: 'Synchronisation cloud Pro',
      activated: 'Actif',
      syncedDesc: 'Synchronisation automatique entre Web et Mac activée',
      deactivate: 'Déconnecter',
      deactivatedMsg: 'Synchronisation Pro désactivée',
      placeholder: 'Clé de licence Pro',
      verifying: 'Vérification...',
      activateBtn: 'Activer',
      enterKeyMsg: 'Veuillez saisir une clé valide',
      activatedMsg: 'Activé ! Synchronisation en cours...',
      invalidKeyMsg: 'Clé invalide ou expirée',
      unnotarizedTip:
        'Premier lancement : clic droit sur ModelPulse.app → Ouvrir, ou xattr -cr /Applications/ModelPulse.app.',
      comingSoonHint: 'Achat bientôt disponible.',
      downloadFree: 'Télécharger macOS Gratuit →',
      buyPro: 'Acheter Licence Pro',
    },
  },
};

export function localizeAdvice(m: ModelStatusItem, lang: Lang): string {
  if (lang === 'zh') return m.advice;
  const ind = m.signals.officialIndicator;
  const name = m.shortName;
  if (ind === 'major' || ind === 'critical') {
    const map: Record<Exclude<Lang, 'zh'>, string> = {
      en: `${name} official status reports a major incident — switch to a backup.`,
      ja: `${name} 公式ステータスで重大な障害が発生中。代替モデルを推奨します。`,
      ko: `${name} 공식 상태 페이지에 중대 장애가 보고되었습니다. 대안을 권장합니다.`,
      es: `${name} reporta un incidente grave en su estado oficial. Usa una alternativa.`,
      fr: `${name} signale un incident majeur officiel — privilégiez un secours.`,
    };
    return map[lang];
  }
  if (ind === 'minor') {
    const map: Record<Exclude<Lang, 'zh'>, string> = {
      en: `${name} official status reports partial degradation — backup recommended.`,
      ja: `${name} 公式ステータスで一部機能低下が報告されています。代替推奨。`,
      ko: `${name} 공식 상태에 부분 성능 저하가 보고되었습니다. 대안 권장.`,
      es: `${name} reporta degradación parcial oficial — alternativa recomendada.`,
      fr: `${name} signale une dégradation partielle officielle — secours conseillé.`,
    };
    return map[lang];
  }
  if (m.light === 'red') {
    const map: Record<Exclude<Lang, 'zh'>, string> = {
      en: `Heavy load (${m.congestionScore}%) — expect throttling, switch to a green backup.`,
      ja: `高負荷（${m.congestionScore}%）のため遅延・制限の可能性あり。緑モデル推奨。`,
      ko: `과부하(${m.congestionScore}%) 상태입니다. 초록불 대안 모델로 전환하세요.`,
      es: `Alta carga (${m.congestionScore}%) — posible lentitud, cambia a un modelo en verde.`,
      fr: `Forte charge (${m.congestionScore}%) — ralentissements probables, passez au vert.`,
    };
    return map[lang];
  }
  if (m.light === 'yellow') {
    const map: Record<Exclude<Lang, 'zh'>, string> = {
      en: `Moderate peak load (${m.congestionScore}%) — usable, green backup is faster.`,
      ja: `やや混雑（負荷 ${m.congestionScore}%）。利用可能ですが緑モデルがより快適です。`,
      ko: `다소 혼잡(부하 ${m.congestionScore}%)합니다. 초록불 모델이 더 빠릅니다.`,
      es: `Carga moderada (${m.congestionScore}%) — usable, pero un modelo verde es más rápido.`,
      fr: `Charge modérée (${m.congestionScore}%) — utilisable, un modèle vert sera plus rapide.`,
    };
    return map[lang];
  }
  const smoothMap: Record<Exclude<Lang, 'zh'>, string> = {
    en: 'Smooth & stable right now — good to go.',
    ja: '現在スムーズで安定しています。安心して利用できます。',
    ko: '현재 원활하고 안정적입니다. 바로 사용하셔도 좋습니다.',
    es: 'Fluido y estable ahora mismo — listo para usar.',
    fr: 'Fluide et stable en ce moment — prêt à l’emploi.',
  };
  return smoothMap[lang];
}

export function localizeDegradation(
  m: ModelStatusItem,
  lang: Lang,
): { reason: string; evidence: DegradationEvidenceItem[] } {
  if (lang === 'zh') {
    return {
      reason: m.degradationReason || UI_TEXT.zh.evidenceFallback,
      evidence: m.degradationEvidence ?? [],
    };
  }

  const ind = m.signals.officialIndicator;
  const reports = m.signals.degradedReports30m ?? 0;
  const hits = m.signals.communityDegradeHits ?? 0;
  const risk = m.degradationRisk ?? 'none';

  const labelMap: Record<
    Exclude<Lang, 'zh'>,
    { crowd: string; official: string; load: string; news: string; community: string }
  > = {
    en: { crowd: 'Crowd', official: 'Official', load: 'Load', news: 'News/Community', community: 'Community' },
    ja: { crowd: '報告', official: '公式状態', load: '負荷', news: 'ニュース/SNS', community: 'コミュニティ' },
    ko: { crowd: '제보', official: '공식 상태', load: '부하', news: '뉴스/커뮤니티', community: '커뮤니티' },
    es: { crowd: 'Usuarios', official: 'Oficial', load: 'Carga', news: 'Noticias', community: 'Comunidad' },
    fr: { crowd: 'Utilisateurs', official: 'Officiel', load: 'Charge', news: 'Actualités', community: 'Communauté' },
  };
  const L = labelMap[lang];

  const reasonByRisk: Record<Exclude<Lang, 'zh'>, Record<DegradationRisk, string>> = {
    en: {
      none: 'Normal IQ · No degradation spike in 30m crowd reports or public community discussions.',
      watch: 'IQ Risk · Elevated signals detected (official incident, high load, or user reports).',
      suspected: 'Suspected Intelligence Drop · Multiple degradation signals active — backup recommended.',
    },
    ja: {
      none: '知性正常 · 直近30分の劣化報告・公開コミュニティでの集中議論はありません。',
      watch: '低下リスク · 公式障害・高負荷・または劣化報告が検知されています。',
      suspected: '知性低下の疑い · 複数の劣化シグナルを検知。代替モデル推奨。',
    },
    ko: {
      none: '지능 정상 · 최근 30분 저하 제보 및 공개 커뮤니티 이상 신호 없음.',
      watch: '저하 위험 · 공식 장애, 고부하 또는 사용자 제보가 감지되었습니다.',
      suspected: '지능 저하 의심 · 다수의 저하 신호가 감지되어 대안 전환을 권장합니다.',
    },
    es: {
      none: 'IQ Normal · Sin reportes de degradación en 30m ni alertas en comunidad.',
      watch: 'Riesgo IQ · Señales elevadas (incidente oficial, alta carga o reportes).',
      suspected: 'Posible caída de inteligencia · Múltiples señales activas — usa alternativa.',
    },
    fr: {
      none: 'IQ Normal · Aucun pic de signalement (30m) ni discussion anormale détectée.',
      watch: 'Risque IQ · Signaux détectés (incident officiel, forte charge ou retours).',
      suspected: 'Baisse d’intelligence suspectée · Plusieurs signaux actifs — secours conseillé.',
    },
  };

  const localizedEvidence: DegradationEvidenceItem[] = [];
  for (const ev of m.degradationEvidence ?? []) {
    if (ev.source === 'news' || ev.source === 'community') {
      if (ev.url) {
        localizedEvidence.push({ ...ev, label: ev.label });
      } else {
        localizedEvidence.push({
          source: ev.source,
          label: L.news,
          title:
            hits > 0
              ? `HN / Reddit: ${hits} degradation mentions in last 48h`
              : lang === 'ja'
                ? '直近48時間 HN / Reddit で集中した劣化議論なし'
                : lang === 'ko'
                  ? '최근 48시간 HN / Reddit 집중 저하 논의 없음'
                  : lang === 'es'
                    ? 'Sin discusiones concentradas en HN / Reddit (48h)'
                    : lang === 'fr'
                      ? 'Aucune discussion concentrée sur HN / Reddit (48h)'
                      : 'No concentrated degradation threads on HN / Reddit (48h)',
        });
      }
    } else if (ev.source === 'official') {
      localizedEvidence.push({
        source: 'official',
        label: L.official,
        title:
          ind === 'minor'
            ? lang === 'ja'
              ? '公式ステータスページで「一部サービス低下」を報告中'
              : lang === 'ko'
                ? '공식 상태 페이지에서 부분 서비스 저하 보고 중'
                : lang === 'es'
                  ? 'Estado oficial reporta degradación parcial del servicio'
                  : lang === 'fr'
                    ? 'Le statut officiel signale une dégradation partielle'
                    : 'Official status page reports partial service degradation'
            : `Official status page reports ${ind} incident`,
        url: ev.url,
      });
    } else if (ev.source === 'crowd') {
      localizedEvidence.push({
        source: 'crowd',
        label: L.crowd,
        title:
          reports > 0
            ? `${reports} "Dumbed" reports in last 30m`
            : lang === 'ja'
              ? '直近30分の「劣化」ユーザー報告は 0 件'
              : lang === 'ko'
                ? '최근 30분 사용자 저하 제보 0건'
                : lang === 'es'
                  ? '0 reportes de degradación en los últimos 30m'
                  : lang === 'fr'
                    ? '0 signalement de dégradation ces 30 dernières min'
                    : '0 user "Dumbed" reports in the last 30m',
      });
    } else if (ev.source === 'load') {
      localizedEvidence.push({
        source: 'load',
        label: L.load,
        title:
          m.congestionScore >= 70
            ? `High load (${m.congestionScore}%) — elevated risk of throttling/truncation`
            : `Current load ${m.congestionScore}% (below 70% red threshold)`,
      });
    }
  }

  return {
    reason: reasonByRisk[lang][risk],
    evidence: localizedEvidence,
  };
}
