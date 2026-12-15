export type Region = 'global' | 'cn';

export type Scenario = 'general' | 'writing' | 'coding';

export type TrafficLight = 'green' | 'yellow' | 'red';

export type SpeedFeel = 'fast' | 'medium' | 'slow';

export type DegradationRisk = 'none' | 'watch' | 'suspected';

export type DegradationEvidenceSource = 'crowd' | 'load' | 'official' | 'news' | 'community';

export interface DegradationEvidenceItem {
  source: DegradationEvidenceSource;
  label: string;
  title: string;
  url?: string;
}

export type CrowdReportType = 'slow' | 'degraded';

export type OfficialIndicator = 'none' | 'minor' | 'major' | 'critical' | 'unknown';

export type OfficialStatusType =
  | 'statuspage_v2'
  | 'gcp_incidents'
  | 'rss'
  | 'html_check'
  | 'none';

export type FallbackStrategy =
  | 'telemetry_plus_status'
  | 'status_plus_tidal'
  | 'tidal_plus_crowd';

export type TidalProfile = 'us_eu' | 'cn' | 'global_mixed';

export interface ModelConfig {
  id: string;
  name: string;
  shortName: string;
  provider: string;
  region: Region;
  defaultSelected: boolean;
  tidalProfile: TidalProfile;
  scenarioAffinity: Record<Scenario, number>;
  telemetry: {
    openRouterSlugs: string[];
    openRouterPrefixes?: string[];
  };
  officialStatus: {
    type: OfficialStatusType;
    url?: string;
    pageUrl?: string;
    componentKeywords?: string[];
  };
  fallbackStrategy: FallbackStrategy;
}

export interface ModelSignals {
  hasLiveTelemetry: boolean;
  hasOfficialStatus: boolean;
  officialIndicator: OfficialIndicator;
  uptime30m: number | null;
  healthyEndpoints: number | null;
  totalEndpoints: number | null;
  ttftMs: number | null;
  tps: number | null;
  crowdReports15m: number;
  degradedReports30m?: number;
  communityDegradeHits?: number;
  sourceMode: 'live' | 'status_only' | 'tidal_crowd';
}

export interface SponsorInfo {
  enabled: boolean;
  text?: string;
  url?: string;
}

export interface ModelStatusItem {
  id: string;
  name: string;
  shortName: string;
  region: Region;
  light: TrafficLight;
  congestionScore: number;
  speedFeel: SpeedFeel;
  advice: string;
  degradationRisk?: DegradationRisk;
  degradationReason?: string;
  degradationEvidence?: DegradationEvidenceItem[];
  scenarioScores: Record<Scenario, number>;
  signals: ModelSignals;
}

export interface StatusApiResponse {
  updatedAt: string;
  ttlSeconds: number;
  scenario: Scenario;
  sponsor?: SponsorInfo;
  models: ModelStatusItem[];
}
