import { useState, useEffect, useCallback } from 'react';
import { Entities } from '@uipath/uipath-typescript/entities';
import { useAuth } from '../hooks/useAuth';

type SdkArg = ConstructorParameters<typeof Entities>[0];

function usernameFromToken(token: string): string {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.email ?? payload.preferred_username ?? payload.sub ?? '';
  } catch { return ''; }
}

async function resolveEntityId(sdk: SdkArg): Promise<string> {
  const svc = new Entities(sdk);
  const all = await svc.getAll();
  const list = all as any[];
  const entity = list.find((e: any) =>
    e.name?.toLowerCase() === 'filesummary' ||
    e.displayName?.toLowerCase() === 'filesummary'
  );
  if (!entity?.id) throw new Error(`FileSummary entity not found. Available: ${list.map((e: any) => e.name).join(', ')}`);
  return entity.id as string;
}

type HistoryRecord = {
  id: string;
  filename: string;
  username: string;
  summary: string;
  createdAt: string;
  grade: string | null;
  score: string | null;
};

function parseStoredSummary(raw: string): { grade: string | null; score: string | null; bullets: string[] } {
  const gradeMatch = raw.match(/^Grade:\s*(\w+)\s*\((\d+)\/100\)/m);
  const bullets = raw
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('Grade:') && !l.startsWith('Record:') && !l.startsWith('Date'));
  return {
    grade: gradeMatch?.[1] ?? null,
    score: gradeMatch?.[2] ?? null,
    bullets,
  };
}

const GRADE_STYLE: Record<string, { bg: string; color: string }> = {
  Pass:       { bg: '#eaf3de', color: '#3b6d11' },
  Borderline: { bg: '#faeeda', color: '#854f0b' },
  Fail:       { bg: '#fcebeb', color: '#a32d2d' },
};

function GradePill({ grade }: { grade: string }) {
  const s = GRADE_STYLE[grade] ?? { bg: '#f1efe8', color: '#5f5e5a' };
  return (
    <span style={{ display: 'inline-block', fontSize: 11, padding: '2px 8px', borderRadius: 5, fontWeight: 500, background: s.bg, color: s.color }}>
      {grade}
    </span>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
}

const PAGE_SIZE = 10;

export function HistoryView() {
  const { sdk } = useAuth();
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    if (!sdk) return;
    setLoading(true);
    setError(null);
    try {
      const token = sdk.getToken();
      const currentUser = token ? usernameFromToken(token) : '';
      const entityId = await resolveEntityId(sdk);
      const svc = new Entities(sdk);
      const result = await svc.getAllRecords(entityId);
      console.debug('[History] raw result:', result);
      const r = result as any;
      const rows: any[] = r?.items ?? r?.value ?? r?.data ?? (Array.isArray(r) ? r : []);
      console.debug('[History] rows:', rows.length, rows[0]);
      const filtered: HistoryRecord[] = rows
        .filter((r: any) => !currentUser || r.username === currentUser || r.Username === currentUser)
        .map((r: any): HistoryRecord => {
          const summary = r.summary ?? '';
          const { grade, score } = parseStoredSummary(summary);
          return {
            id: r.Id ?? r.id ?? String(Math.random()),
            filename: r.filename ?? '—',
            username: r.username ?? '—',
            summary,
            createdAt: r.CreateTime ?? r.createTime ?? r.createdAt ?? '',
            grade,
            score,
          };
        })
        .sort((a: HistoryRecord, b: HistoryRecord) => (b.createdAt > a.createdAt ? 1 : -1));
      setRecords(filtered);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [sdk]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Processing History</h2>
          <p className="text-sm text-gray-500 mt-0.5">Records processed by you, stored in Data Fabric.</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50 font-medium"
        >
          <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 rounded-xl p-3 text-xs text-red-700 flex gap-2 items-start">
          <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      )}

      {loading && !records.length ? (
        <div className="flex items-center justify-center py-16 gap-3 text-gray-400">
          <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-sm">Loading history…</span>
        </div>
      ) : !records.length ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-300">
          <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-gray-400">No records found yet. Process a file first.</p>
        </div>
      ) : (() => {
        const totalPages = Math.ceil(records.length / PAGE_SIZE);
        const pageRecords = records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
        return (
          <>
            <div className="space-y-3">
              {pageRecords.map(rec => {
                const { bullets } = parseStoredSummary(rec.summary);
                const isOpen = expanded === rec.id;
                return (
                  <div key={rec.id} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                    <button
                      onClick={() => setExpanded(isOpen ? null : rec.id)}
                      className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-9 h-9 bg-red-50 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{rec.filename}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{rec.createdAt ? formatDate(rec.createdAt) : '—'}</p>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        {rec.grade && <GradePill grade={rec.grade} />}
                        {rec.score && <span className="text-sm font-bold text-gray-700">{rec.score}<span className="text-xs font-normal text-gray-400">/100</span></span>}
                        <svg className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </button>
                    {isOpen && (
                      <div className="border-t border-gray-100 px-5 py-4 bg-gray-50">
                        <p className="text-xs font-bold tracking-widest text-gray-400 uppercase mb-3">Key Findings</p>
                        {bullets.length > 0 ? (
                          <ul className="space-y-2">
                            {bullets.map((b, i) => (
                              <li key={i} className="flex gap-2 items-start">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                                <p className="text-sm text-gray-600 leading-relaxed">{b}</p>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-gray-400">No findings available.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-gray-400">
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, records.length)} of {records.length} records
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors
                        ${p === page ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </>
        );
      })()}
    </div>
  );
}
