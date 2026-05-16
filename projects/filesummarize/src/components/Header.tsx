import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';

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

export const Header = () => {
  const { isAuthenticated, logout, sdk } = useAuth();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAuthenticated) {
      const token = sdk.getToken();
      if (token) setUsername(usernameFromToken(token));
    }
  }, [isAuthenticated, sdk]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-[95rem] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-16 relative">
          <h1 className="absolute left-1/2 -translate-x-1/2 text-2xl font-bold text-blue-600">
            File Summarization App
          </h1>

          <div className="ml-auto">
            {isAuthenticated && (
              <div className="relative" ref={ref}>
                <button
                  onClick={() => setOpen(o => !o)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-1.5 hover:bg-gray-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {initials(username)}
                  </div>
                  <span className="text-sm font-medium text-gray-700 max-w-[160px] truncate">{username}</span>
                  <svg
                    className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {open && (
                  <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-xs text-gray-400">Signed in as</p>
                      <p className="text-sm font-medium text-gray-800 truncate mt-0.5">{username}</p>
                    </div>
                    <button
                      onClick={() => { setOpen(false); logout(); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
