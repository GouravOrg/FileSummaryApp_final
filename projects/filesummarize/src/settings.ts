export interface OrchestratorConfig {
  ORCH: string;
  FOLDER_ID: number;
  BUCKET_ID: number;
  AGENT_PROCESS_KEY: string;
  ROBOT_ID: number;
}

export function getOrchestratorConfig(): OrchestratorConfig {
  const base = import.meta.env.DEV
    ? ''
    : (import.meta.env.VITE_UIPATH_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
  const orgName = import.meta.env.VITE_UIPATH_ORG_NAME ?? '';
  const tenantName = import.meta.env.VITE_UIPATH_TENANT_NAME ?? '';
  return {
    ORCH: `${base}/${orgName}/${tenantName}/orchestrator_`,
    FOLDER_ID: Number(import.meta.env.VITE_UIPATH_FOLDER_ID ?? 0),
    BUCKET_ID: Number(import.meta.env.VITE_UIPATH_BUCKET_ID ?? 0),
    AGENT_PROCESS_KEY: import.meta.env.VITE_UIPATH_AGENT_PROCESS_KEY ?? '',
    ROBOT_ID: Number(import.meta.env.VITE_UIPATH_ROBOT_ID ?? 0) || 0,
  };
}
