import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LoginScreen } from './components/LoginScreen';
import { FileSummary } from './components/FileSummary';
import { HistoryView } from './components/HistoryView';
import { Sidebar } from './components/Sidebar';
import type { Tab } from './components/Sidebar';
import { useOrchestratorAssets } from './hooks/useOrchestratorAssets';
import type { UiPathSDKConfig } from '@uipath/uipath-typescript';
import type { QueueItem } from './types';
import { loadPersistedQueue, persistQueue } from './types';

const authConfig: UiPathSDKConfig = {
  clientId: import.meta.env.VITE_UIPATH_CLIENT_ID || 'your-client-id',
  orgName: import.meta.env.VITE_UIPATH_ORG_NAME || 'your-organization',
  tenantName: import.meta.env.VITE_UIPATH_TENANT_NAME || 'your-tenant',
  baseUrl: import.meta.env.VITE_UIPATH_BASE_URL || window.location.origin,
  redirectUri: import.meta.env.VITE_UIPATH_REDIRECT_URI || (window.location.origin + window.location.pathname).replace(/\/$/, ''),
  scope: import.meta.env.VITE_UIPATH_SCOPE || 'offline_access',
};

function AppContent() {
  const { isAuthenticated, isLoading, sdk, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [queue, setQueue] = useState<QueueItem[]>(loadPersistedQueue);
  const assetConfig = useOrchestratorAssets(isAuthenticated ? sdk : null);

  useEffect(() => { persistQueue(queue); }, [queue]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <span className="text-gray-600 font-medium">Initializing UiPath SDK...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        queue={queue}
        sdk={sdk}
        onLogout={logout}
      />

      <main className="flex-1 overflow-y-auto">
        <div className={activeTab === 'home' ? 'p-8' : 'hidden p-8'}>
          <FileSummary queue={queue} setQueue={setQueue} assetConfig={assetConfig} />
        </div>
        <div className={activeTab === 'history' ? 'p-8' : 'hidden p-8'}>
          <HistoryView />
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider config={authConfig}>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
