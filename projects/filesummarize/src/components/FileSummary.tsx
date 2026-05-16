import { useState, useRef, useCallback, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { DeviationReport } from './report/DeviationReport';
import { Entities } from '@uipath/uipath-typescript/entities';
import type { QueueItem } from '../types';
import { getOrchestratorConfig } from '../settings';
import type { OrchestratorConfig } from '../settings';

type UploadStatus = 'idle' | 'uploading' | 'starting' | 'processing' | 'success' | 'error';
type JobState = 'Pending' | 'Running' | 'Stopping' | 'Terminating' | 'Faulted' | 'Successful' | 'Stopped' | 'Suspended' | 'Resumed';

// ── Data Fabric helpers ───────────────────────────────────────────────────────

let _entityId: string | null = null;

type SdkArg = ConstructorParameters<typeof Entities>[0];

async function resolveFileSummaryEntityId(sdk: SdkArg): Promise<string> {
  if (_entityId) return _entityId;
  const svc = new Entities(sdk);
  const all = await svc.getAll();
  const list = all as any[];
  console.debug('[DataFabric] available entities:', list.map((e: any) => `${e.name} / ${e.displayName}`));
  const entity = list.find((e: any) =>
    e.name?.toLowerCase() === 'filesummary' ||
    e.displayName?.toLowerCase() === 'filesummary'
  );
  if (!entity?.id) throw new Error(`FileSummary entity not found. Available: ${list.map((e: any) => e.name).join(', ')}`);
  _entityId = entity.id as string;
  return _entityId;
}

function buildStorageSummary(rawSummary: string): string {
  try {
    const parsed = JSON.parse(rawSummary);
    if (parsed.meta && parsed.grade) {
      const lines = [
        `Grade: ${parsed.grade.overall} (${parsed.grade.score}/100)`,
        `Record: ${parsed.meta.recordId} | Site: ${parsed.meta.site}`,
        `Date occurred: ${parsed.meta.dateOccurred} | Opened: ${parsed.meta.dateOpened}`,
        '',
        ...(Array.isArray(parsed.summary) ? parsed.summary : []),
      ];
      return lines.join('\n').slice(0, 9900);
    }
  } catch { /* not a deviation report — fall through */ }
  return rawSummary.slice(0, 9900);
}

function usernameFromToken(token: string): string {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.email ?? payload.preferred_username ?? payload.sub ?? 'unknown';
  } catch { return 'unknown'; }
}

async function saveProcessingRecord(
  sdk: SdkArg,
  token: string,
  file: File,
  summary: string,
): Promise<void> {
  const svc = new Entities(sdk);
  const entityId = await resolveFileSummaryEntityId(sdk);
  const username = usernameFromToken(token);
  const response = await svc.insertRecordById(entityId, {
    username,
    filename: file.name,
    summary: buildStorageSummary(summary),
  });
  const recordId: string | undefined = (response as any)?.id ?? (response as any)?.Id;
  if (recordId) {
    await svc.uploadAttachment(entityId, recordId, 'fileprocessed', file);
  }
}

// ── Orchestrator config ───────────────────────────────────────────────────────

const POLL_TIMEOUT_MS = 20 * 60 * 1000;

function pollInterval(elapsedMs: number): number {
  if (elapsedMs < 60_000)  return 4_000;
  if (elapsedMs < 300_000) return 8_000;
  return 15_000;
}

function orchHeaders(token: string, folderId?: number): Record<string, string> {
  const h: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (folderId) h['X-UIPATH-OrganizationUnitId'] = String(folderId);
  return h;
}

async function assertOk(res: Response, label: string): Promise<void> {
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${label} failed (${res.status}): ${body || res.statusText}`);
  }
}

async function uploadFileToBucket(file: File, remotePath: string, token: string, cfg: OrchestratorConfig): Promise<void> {
  const uriRes = await fetch(
    `${cfg.ORCH}/odata/Buckets(${cfg.BUCKET_ID})/UiPath.Server.Configuration.OData.GetWriteUri` +
    `?path=${encodeURIComponent(remotePath)}`,
    { headers: { ...orchHeaders(token, cfg.FOLDER_ID), 'Content-Type': 'application/json' } }
  );
  await assertOk(uriRes, 'GetWriteUri');

  const { Uri, Headers: rawHeaders, RequiresAuth } = await uriRes.json() as {
    Uri: string;
    Headers?: { Keys: string[]; Values: string[] } | { keys: string[]; values: string[] } | Array<{ Name: string; Value: string }> | Record<string, string>;
    RequiresAuth?: boolean;
  };

  const blobHeaders: Record<string, string> = {};
  if (rawHeaders) {
    if (Array.isArray(rawHeaders)) {
      for (const h of rawHeaders) { if (h.Name) blobHeaders[h.Name] = h.Value; }
    } else {
      const raw = rawHeaders as any;
      const keys: string[] | undefined = raw.Keys ?? raw.keys;
      const vals: string[] | undefined = raw.Values ?? raw.values;
      if (Array.isArray(keys) && Array.isArray(vals)) {
        keys.forEach((k, i) => { if (k) blobHeaders[k] = vals[i] ?? ''; });
      } else {
        Object.assign(blobHeaders, rawHeaders);
      }
    }
  }

  const uploadRes = import.meta.env.DEV
    ? await fetch('/api/blob-upload', {
        method: 'POST',
        body: file,
        headers: {
          'X-Blob-Url': Uri,
          'X-Blob-Headers': btoa(JSON.stringify(blobHeaders)),
          'Content-Type': file.type || 'application/octet-stream',
          ...(RequiresAuth ? { 'X-Blob-Auth': `Bearer ${token}` } : {}),
        },
      })
    : await fetch(Uri, {
        method: 'PUT',
        body: file,
        headers: {
          ...blobHeaders,
          'Content-Type': file.type || 'application/octet-stream',
          ...(RequiresAuth ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
  await assertOk(uploadRes, 'File upload');
}

async function createAttachment(file: File, token: string, cfg: OrchestratorConfig): Promise<string> {
  // Step 1: Create the attachment record → get Id + SAS blob URI
  const res = await fetch(`${cfg.ORCH}/odata/Attachments`, {
    method: 'POST',
    headers: { ...orchHeaders(token, cfg.FOLDER_ID), 'Content-Type': 'application/json' },
    body: JSON.stringify({ Name: file.name }),
  });
  await assertOk(res, 'Create attachment');
  const data = await res.json();
  const id: string = data.Id ?? data.id;
  if (!id) throw new Error('Attachment creation did not return an ID');

  // Step 2: PUT the file bytes to the SAS URI returned in BlobFileAccess
  const blobAccess = data.BlobFileAccess;
  if (blobAccess?.Uri) {
    const blobHeaders: Record<string, string> = {};
    const raw = blobAccess.Headers;
    if (raw) {
      const keys: string[] | undefined = raw.Keys ?? raw.keys;
      const vals: string[] | undefined = raw.Values ?? raw.values;
      if (Array.isArray(keys) && Array.isArray(vals)) {
        keys.forEach((k: string, i: number) => { if (k) blobHeaders[k] = vals[i] ?? ''; });
      }
    }
    const uploadRes = import.meta.env.DEV
      ? await fetch('/api/blob-upload', {
          method: 'POST',
          body: file,
          headers: {
            'X-Blob-Url': blobAccess.Uri,
            'X-Blob-Headers': btoa(JSON.stringify(blobHeaders)),
            'Content-Type': file.type || 'application/octet-stream',
          },
        })
      : await fetch(blobAccess.Uri, {
          method: 'PUT',
          body: file,
          headers: {
            ...blobHeaders,
            'Content-Type': file.type || 'application/octet-stream',
          },
        });
    await assertOk(uploadRes, 'Attachment blob upload');
  }

  return id;
}

async function startAgentProcess(
  token: string,
  attachmentId: string,
  file: { FullName: string; MimeType: string; size: number },
  cfg: OrchestratorConfig,
): Promise<string> {
  const res = await fetch(
    `${cfg.ORCH}/odata/Jobs/UiPath.Server.Configuration.OData.StartJobs`,
    {
      method: 'POST',
      headers: { ...orchHeaders(token, cfg.FOLDER_ID), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        startInfo: {
          ReleaseKey: cfg.AGENT_PROCESS_KEY,
          RunAsMe: true,
          ...(cfg.ROBOT_ID ? { RobotIds: [cfg.ROBOT_ID] } : {}),
          SpecificPriorityValue: 45,
          EnvironmentVariables: '',
          Attachments: [{ attachmentId }],
          InputArguments: JSON.stringify({
            file: {
              ID: attachmentId,
              FullName: file.FullName,
              MimeType: file.MimeType,
              Metadata: { size: String(file.size) },
            },
          }),
        },
      }),
    }
  );
  await assertOk(res, 'Start agent process');
  const data = await res.json();
  const job = data.value?.[0];
  if (!job?.Key) throw new Error('Agent process did not return a job key.');
  return job.Key as string;
}

async function pollForCompletion(
  jobKey: string,
  token: string,
  deadline: number,
  cfg: OrchestratorConfig,
  onElapsed?: (ms: number) => void,
): Promise<string | null> {
  const startedAt = Date.now();
  while (Date.now() < deadline) {
    const elapsed = Date.now() - startedAt;
    onElapsed?.(elapsed);
    await new Promise(r => setTimeout(r, pollInterval(elapsed)));
    const res = await fetch(
      `${cfg.ORCH}/odata/Jobs/UiPath.Server.Configuration.OData.GetByKey(identifier=${jobKey})` +
      `?$select=State,OutputArguments,Key`,
      { headers: orchHeaders(token, cfg.FOLDER_ID) }
    );
    if (!res.ok) continue;
    const job = await res.json() as { State: JobState; OutputArguments: string | null };
    if (job.State === 'Successful') {
      if (!job.OutputArguments) return '(Process completed with no output)';
      try {
        const out = JSON.parse(job.OutputArguments);
        const val = out['outputSummary'] ?? out['OutputSummary'] ?? out['summary'] ?? out['Summary'] ?? out['result'] ?? out['Result'] ?? out['output'] ?? out['Output'];
        if (val === undefined) return JSON.stringify(out, null, 2);
        return typeof val === 'object' ? JSON.stringify(val) : String(val);
      } catch { return job.OutputArguments; }
    }
    if (job.State === 'Faulted') throw new Error(`Process faulted — check Orchestrator logs for job ${jobKey}.`);
    if (job.State === 'Stopped') throw new Error('Process was stopped before completing.');
  }
  throw new Error('Process timed out after 20 minutes. The job may still be running — check Orchestrator for the result.');
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(ms: number): string {
  return ms < 60000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StructuredSummary({ text }: { text: string }) {
  const sentences = text.match(/[^.!?]+[.!?]+/g)?.map(s => s.trim()).filter(Boolean) ?? [text];
  const takeaways = sentences.slice(0, Math.min(2, sentences.length));
  const mainPoints = sentences.slice(Math.min(2, sentences.length));

  const numMatch = takeaways[0]?.match(/\$[\d,.]+[MBKmk]?|[\d,.]+\s*(?:percent|%)|[\d,.]+\s*[MBK]\b/i);
  const titleWords = takeaways[0]?.split(' ') ?? [];
  const title = numMatch
    ? numMatch[0] + ' ' + titleWords.slice(1, 5).join(' ')
    : titleWords.slice(0, 6).join(' ') + (titleWords.length > 6 ? '…' : '');

  function splitPoint(s: string): [string, string] {
    const ci = s.indexOf(':');
    if (ci > 0 && ci < 50) return [s.slice(0, ci), s.slice(ci + 1).trim()];
    const words = s.split(' ');
    return [words.slice(0, 3).join(' '), words.slice(3).join(' ')];
  }

  function highlightAcronyms(s: string) {
    const parts = s.split(/(\b[A-Z]{2,}\b)/g);
    return parts.map((p, i) =>
      /^\b[A-Z]{2,}\b$/.test(p)
        ? <mark key={i} className="bg-blue-50 text-blue-700 font-semibold rounded px-0.5 not-italic">{p}</mark>
        : p
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
          <h4 className="text-xs font-bold tracking-widest text-gray-400 uppercase">Key Takeaways</h4>
        </div>
        <div className="bg-blue-50 rounded-xl p-4 flex gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-blue-800 mb-1 leading-snug">{title}</p>
            <p className="text-xs text-blue-700 leading-relaxed">{takeaways.join(' ')}</p>
          </div>
        </div>
      </section>
      {mainPoints.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h7" />
            </svg>
            <h4 className="text-xs font-bold tracking-widest text-gray-400 uppercase">Main Points</h4>
          </div>
          <ul className="space-y-3">
            {mainPoints.map((point, i) => {
              const [label, rest] = splitPoint(point);
              return (
                <li key={i} className="flex gap-3 items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                  <p className="text-sm text-gray-600 leading-relaxed">
                    <strong className="font-semibold text-gray-900">{label}</strong>
                    {rest && <>: {highlightAcronyms(rest)}</>}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function isHtmlContent(text: string): boolean {
  const t = text.trimStart();
  return t.startsWith('<!DOCTYPE') || t.startsWith('<!doctype') || t.startsWith('<html');
}

function HtmlPreview({ html }: { html: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(600);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const resize = () => {
      try {
        const body = iframe.contentDocument?.body;
        if (body) setHeight(body.scrollHeight + 24);
      } catch { /* cross-origin guard */ }
    };
    iframe.addEventListener('load', resize);
    return () => iframe.removeEventListener('load', resize);
  }, [html]);

  return (
    <iframe
      ref={iframeRef}
      srcDoc={html}
      sandbox="allow-same-origin"
      style={{ height }}
      className="w-full border-0 rounded-xl"
      title="Summary Report"
    />
  );
}

function parseDeviationReport(text: string): object | null {
  try {
    const parsed = JSON.parse(text);
    if (parsed.meta && parsed.grade && parsed.sections) return parsed;
    if (typeof parsed.summary === 'string') {
      const inner = JSON.parse(parsed.summary);
      if (inner.meta && inner.grade && inner.sections) return inner;
    }
    return null;
  } catch { return null; }
}

// ── Main component ────────────────────────────────────────────────────────────

interface FileSummaryProps {
  queue: QueueItem[];
  setQueue: React.Dispatch<React.SetStateAction<QueueItem[]>>;
}

export function FileSummary({ queue, setQueue }: FileSummaryProps) {
  const { sdk } = useAuth();
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dataFabricError, setDataFabricError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isRunning = status === 'uploading' || status === 'starting' || status === 'processing';

  const completedCount = queue.filter(q => q.status === 'complete').length;
  const avgMs = (() => {
    const done = queue.filter(q => q.status === 'complete' && q.finishedAt);
    if (!done.length) return null;
    return done.reduce((s, q) => s + (q.finishedAt! - q.startedAt), 0) / done.length;
  })();

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    setSelectedFile(file);
    setErrorMessage(null);
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => handleFileChange(e.target.files?.[0] ?? null);
  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFileChange(e.dataTransfer.files?.[0] ?? null);
  }, []);

  const handleRun = async () => {
    if (!selectedFile || !sdk) return;
    const cfg = getOrchestratorConfig();
    if (!cfg.FOLDER_ID || !cfg.BUCKET_ID || !cfg.AGENT_PROCESS_KEY) {
      setErrorMessage('Missing configuration. Open Settings and fill in all required fields.');
      setStatus('error');
      return;
    }
    const token = sdk.getToken();
    if (!token) { setErrorMessage('Not authenticated.'); setStatus('error'); return; }

    const itemId = Date.now().toString();
    const startedAt = Date.now();
    setQueue(q => [{ id: itemId, name: selectedFile.name, size: selectedFile.size, startedAt, status: 'processing' as const }, ...q].slice(0, 6));
    setSummary(null);
    setErrorMessage(null);

    try {
      setStatus('uploading');
      await uploadFileToBucket(selectedFile, selectedFile.name, token, cfg);

      setStatus('starting');
      const attachmentId = await createAttachment(selectedFile, token, cfg);
      const key = await startAgentProcess(token, attachmentId, {
        FullName: selectedFile.name,
        MimeType: selectedFile.type || 'application/octet-stream',
        size: selectedFile.size,
      }, cfg);

      setStatus('processing');
      setElapsedMs(0);
      const result = await pollForCompletion(key, token, Date.now() + POLL_TIMEOUT_MS, cfg, setElapsedMs);
      setSummary(result);
      setStatus('success');
      setQueue(q => q.map(item => item.id === itemId ? { ...item, status: 'complete', finishedAt: Date.now() } : item));

      saveProcessingRecord(sdk, token, selectedFile, result ?? '').catch(err => {
        const msg = err instanceof Error ? err.message : String(err);
        console.error('Data Fabric save failed:', msg);
        setDataFabricError(msg);
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
      setStatus('error');
      setQueue(q => q.map(item => item.id === itemId ? { ...item, status: 'error' } : item));
    }
  };

  return (
    <div className="space-y-6 h-full">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">File Summary</h1>
        <p className="text-sm text-gray-400 mt-1">Upload documents and get AI-powered summaries using UiPath Agents.</p>
      </div>

      <div className="grid grid-cols-[360px_1fr] gap-6 items-start">

        {/* ── LEFT PANEL ── */}
        <div className="space-y-4">

          {/* Upload zone */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => !isRunning && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 transition-colors select-none
                ${isRunning ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}
                ${dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-gray-50/50 hover:border-blue-300 hover:bg-blue-50/30'}`}
            >
              <input ref={fileInputRef} type="file" className="hidden" onChange={onInputChange} disabled={isRunning} />
              <div className="w-14 h-14 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center">
                <svg className="w-7 h-7 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              {selectedFile ? (
                <>
                  <p className="font-medium text-gray-800 text-sm truncate max-w-[220px]">{selectedFile.name}</p>
                  <p className="text-xs text-gray-400">{formatFileSize(selectedFile.size)}</p>
                </>
              ) : (
                <>
                  <p className="font-medium text-gray-700 text-sm">Drag & drop your file here</p>
                  <p className="text-xs text-gray-400 text-center">PDF, CSV, XLSX, DOCX · Max 50 MB</p>
                </>
              )}
              <button
                onClick={e => { e.stopPropagation(); selectedFile && !isRunning ? handleRun() : (!isRunning && fileInputRef.current?.click()); }}
                disabled={isRunning}
                className="mt-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold px-7 py-2.5 rounded-xl transition-colors flex items-center gap-2 shadow-sm"
              >
                {isRunning && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {isRunning ? 'Processing…' : selectedFile ? 'Upload & Summarize' : 'Browse Files'}
              </button>
            </div>
            {errorMessage && (
              <p className="mt-3 text-xs text-red-600 flex gap-2 items-start">
                <svg className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {errorMessage}
              </p>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-400">Processed Today</p>
                <p className="text-lg font-bold text-gray-900">{completedCount}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
              <div className="w-9 h-9 bg-purple-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-400">Avg. Time</p>
                <p className="text-lg font-bold text-gray-900">{avgMs !== null ? formatDuration(avgMs) : '—'}</p>
              </div>
            </div>
          </div>

          {/* Data Fabric error banner */}
          {dataFabricError && (
            <div className="bg-red-50 rounded-2xl p-3 flex gap-2 items-start border border-red-100">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-red-700">Data Fabric save failed</p>
                <p className="text-xs text-red-600 mt-0.5 break-words">{dataFabricError}</p>
              </div>
              <button onClick={() => setDataFabricError(null)} className="text-red-400 hover:text-red-600 flex-shrink-0 text-xs">✕</button>
            </div>
          )}
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Summary</h2>
            <svg className="w-4 h-4 text-gray-300" fill="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" />
            </svg>
          </div>

          <div className="p-6 min-h-[420px] flex flex-col">
            {isRunning ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-400">
                <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-500 rounded-full animate-spin" />
                <p className="text-sm text-gray-500">
                  {status === 'uploading' ? 'Uploading file…'
                    : status === 'starting' ? 'Starting agent…'
                    : 'Analysing document…'}
                </p>
                {status === 'processing' && elapsedMs > 0 && (
                  <p className="text-xs text-gray-300">{formatDuration(elapsedMs)} elapsed</p>
                )}
              </div>
            ) : summary ? (
              (() => {
                if (isHtmlContent(summary)) return <HtmlPreview html={summary} />;
                const report = parseDeviationReport(summary);
                return report
                  ? <DeviationReport report={report} />
                  : <StructuredSummary text={summary} />;
              })()
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-200">
                {/* AI document icon skeleton */}
                <div className="relative">
                  <svg className="w-20 h-20 text-gray-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.75} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-400 text-[9px] font-bold">AI</span>
                  </div>
                </div>
                {/* Skeleton text lines */}
                <div className="w-full max-w-xs space-y-2.5 mt-2">
                  <div className="h-2.5 bg-gray-100 rounded-full w-full" />
                  <div className="h-2.5 bg-gray-100 rounded-full w-4/5" />
                  <div className="h-2.5 bg-gray-100 rounded-full w-5/6" />
                  <div className="h-2.5 bg-gray-100 rounded-full w-3/4 mt-4" />
                  <div className="h-2.5 bg-gray-100 rounded-full w-full" />
                  <div className="h-2.5 bg-gray-100 rounded-full w-2/3" />
                </div>
                <p className="text-sm text-gray-300 mt-2">Upload a file to see the summary here</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
