export interface OrchestratorConfig {
  ORCH: string;
  FOLDER_ID: number;
  AGENT_PROCESS_KEY: string;
}

export function getBootstrapConfig() {
  const base = import.meta.env.DEV
    ? ''
    : (import.meta.env.VITE_UIPATH_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
  return {
    ORCH: `${base}/${import.meta.env.VITE_UIPATH_ORG_NAME ?? ''}/${import.meta.env.VITE_UIPATH_TENANT_NAME ?? ''}/orchestrator_`,
    FOLDER_ID: Number(import.meta.env.VITE_UIPATH_FOLDER_ID ?? 0),
    AGENT_PROCESS_KEY: import.meta.env.VITE_UIPATH_AGENT_PROCESS_KEY ?? '',
  };
}

export function buildOrchestratorConfig(assets: { agentProcessKey: string }): OrchestratorConfig {
  const b = getBootstrapConfig();
  return {
    ORCH: b.ORCH,
    FOLDER_ID: b.FOLDER_ID,
    AGENT_PROCESS_KEY: assets.agentProcessKey || b.AGENT_PROCESS_KEY,
  };
}
