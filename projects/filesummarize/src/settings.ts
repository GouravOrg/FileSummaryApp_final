export interface AppSettings {
  orgName: string;
  tenantName: string;
  folderId: string;
  bucketId: string;
  agentProcessKey: string;
  robotId: string;
}

export interface OrchestratorConfig {
  ORCH: string;
  FOLDER_ID: number;
  BUCKET_ID: number;
  AGENT_PROCESS_KEY: string;
  ROBOT_ID: number;
}

const SETTINGS_KEY = 'filesummary_app_settings';

export function defaultSettings(): AppSettings {
  return {
    orgName: import.meta.env.VITE_UIPATH_ORG_NAME ?? '',
    tenantName: import.meta.env.VITE_UIPATH_TENANT_NAME ?? '',
    folderId: import.meta.env.VITE_UIPATH_FOLDER_ID ?? '',
    bucketId: import.meta.env.VITE_UIPATH_BUCKET_ID ?? '',
    agentProcessKey: import.meta.env.VITE_UIPATH_AGENT_PROCESS_KEY ?? '',
    robotId: import.meta.env.VITE_UIPATH_ROBOT_ID ?? '',
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch { return defaultSettings(); }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getOrchestratorConfig(): OrchestratorConfig {
  const s = loadSettings();
  const base = import.meta.env.DEV
    ? ''
    : (import.meta.env.VITE_UIPATH_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
  return {
    ORCH: `${base}/${s.orgName}/${s.tenantName}/orchestrator_`,
    FOLDER_ID: Number(s.folderId),
    BUCKET_ID: Number(s.bucketId),
    AGENT_PROCESS_KEY: s.agentProcessKey,
    ROBOT_ID: Number(s.robotId) || 0,
  };
}
