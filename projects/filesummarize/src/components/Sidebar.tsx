import { useEffect, useState } from 'react';
import type { QueueItem } from '../types';

export type Tab = 'home' | 'history' | 'settings';

function usernameFromToken(token: string): string {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.email ?? payload.preferred_username ?? payload.sub ?? 'User';
  } catch { return 'User'; }
}

function initials(name: string): string {
  const parts = name.split(/[@.\s]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function FileTypeBadge({ name }: { name: string }) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return (
    <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 text-red-400 text-[9px] font-bold" style={{ background: 'rgba(239,68,68,0.18)' }}>PDF</div>
  );
  if (ext === 'xlsx' || ext === 'csv') return (
    <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 text-green-400 text-[9px] font-bold" style={{ background: 'rgba(34,197,94,0.18)' }}>XLS</div>
  );
  if (ext === 'docx' || ext === 'doc') return (
    <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 text-blue-400 text-[9px] font-bold" style={{ background: 'rgba(59,130,246,0.18)' }}>DOC</div>
  );
  return (
    <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 text-white/40" style={{ background: 'rgba(255,255,255,0.10)' }}>
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    </div>
  );
}

const NAV: { id: Tab; label: string; icon: React.ReactNode }[] = [
  {
    id: 'home',
    label: 'Home',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    id: 'history',
    label: 'History',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

interface SidebarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  queue: QueueItem[];
  sdk: { getToken: () => string | null | undefined };
  onLogout: () => void;
}

export function Sidebar({ activeTab, onTabChange, queue, sdk, onLogout }: SidebarProps) {
  const [username, setUsername] = useState('');

  useEffect(() => {
    const token = sdk.getToken();
    if (token) setUsername(usernameFromToken(token));
  }, [sdk]);

  const recentItems = queue.slice(0, 5);

  return (
    <aside
      className="w-64 flex-shrink-0 flex flex-col h-screen overflow-hidden"
      style={{ background: 'linear-gradient(170deg, #1a3d2b 0%, #152040 100%)' }}
    >
      {/* Logo */}
      <div className="px-5 pt-5 pb-4 flex items-center gap-3 flex-shrink-0">
        <div className="w-8 h-8 rounded-xl bg-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg">
          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">File Summary</p>
          <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>AI-powered</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="px-3 space-y-0.5 mb-6 flex-shrink-0">
        {NAV.map(item => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150"
              style={
                isActive
                  ? { background: 'rgba(255,255,255,0.13)', color: 'white' }
                  : { color: 'rgba(255,255,255,0.50)' }
              }
            >
              <span style={{ color: isActive ? 'white' : 'rgba(255,255,255,0.35)' }}>{item.icon}</span>
              {item.label}
              {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />}
            </button>
          );
        })}
      </nav>

      {/* Divider */}
      <div className="mx-4 mb-4 flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }} />

      {/* Recent Summaries */}
      <div className="px-3 flex-1 overflow-y-auto min-h-0">
        <p
          className="text-[10px] font-semibold uppercase tracking-widest mb-3 px-1 flex-shrink-0"
          style={{ color: 'rgba(255,255,255,0.28)' }}
        >
          Recent Summaries
        </p>
        {recentItems.length === 0 ? (
          <p className="text-xs px-1" style={{ color: 'rgba(255,255,255,0.18)' }}>No files processed yet</p>
        ) : (
          <div className="space-y-1">
            {recentItems.map(item => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl group cursor-default"
                style={{ background: 'rgba(255,255,255,0.05)' }}
              >
                <FileTypeBadge name={item.name} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate" style={{ color: 'rgba(255,255,255,0.75)' }}>{item.name}</p>
                  <p className={`text-[10px] mt-0.5 ${
                    item.status === 'complete' ? 'text-green-400/70' :
                    item.status === 'error' ? 'text-red-400/70' : 'text-blue-400/80'
                  }`}>
                    {item.status === 'complete' ? 'Completed' :
                     item.status === 'error' ? 'Failed' : 'Processing…'}
                  </p>
                </div>
                <button className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.3)' }}>
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                    <circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* User info */}
      <div className="px-3 pb-4 pt-3 flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
        <div
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
            {initials(username)}
          </div>
          <p className="text-xs font-medium flex-1 truncate" style={{ color: 'rgba(255,255,255,0.65)' }}>{username}</p>
          <button
            onClick={onLogout}
            title="Sign out"
            className="flex-shrink-0 transition-colors hover:text-red-400"
            style={{ color: 'rgba(255,255,255,0.25)' }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
