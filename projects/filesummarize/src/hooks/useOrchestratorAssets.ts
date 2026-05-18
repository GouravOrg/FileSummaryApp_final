import { useState, useEffect } from 'react';
import { Assets } from '@uipath/uipath-typescript/assets';
import { getBootstrapConfig } from '../settings';

export type AssetConfig = {
  agentProcessKey: string;
  loaded: boolean;
  error: string | null;
};

export function useOrchestratorAssets(sdk: any): AssetConfig {
  const bootstrap = getBootstrapConfig();
  const [config, setConfig] = useState<AssetConfig>({
    agentProcessKey: bootstrap.AGENT_PROCESS_KEY,
    loaded: false,
    error: null,
  });

  useEffect(() => {
    if (!sdk) return;
    const svc = new Assets(sdk);
    const folderId = bootstrap.FOLDER_ID;

    svc.getAll({ folderId }).then(res => {
      const byName = Object.fromEntries(res.items.map(a => [a.name, a.value]));
      setConfig({
        agentProcessKey: String(byName['FileSummary_AgentProcessKey'] ?? bootstrap.AGENT_PROCESS_KEY),
        loaded: true,
        error: null,
      });
    }).catch(err => {
      console.warn('[Assets] Failed to load from Orchestrator, using .env fallback:', err);
      setConfig(c => ({ ...c, loaded: true, error: err instanceof Error ? err.message : String(err) }));
    });
  }, [sdk]);

  return config;
}
