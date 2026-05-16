const BORDER_COLOR: Record<string, string> = { fail: '#e24b4a', warn: '#ef9f27', pass: '#97c459' };
const ICON: Record<string, string> = { fail: '❌', warn: '⚠️', pass: '✅' };

export function ConsistencyCallout({ internalConsistency }: { internalConsistency: any }) {
  const { status, note } = internalConsistency;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, borderLeft: `3px solid ${BORDER_COLOR[status] ?? '#e5e7eb'}`, borderRadius: '0 8px 8px 0', background: 'var(--color-background-primary)', border: `0.5px solid var(--color-border-tertiary)`, borderLeftWidth: 3, borderLeftColor: BORDER_COLOR[status] ?? '#e5e7eb', padding: '12px 16px' }}>
      <span style={{ fontSize: 16, flexShrink: 0 }}>{ICON[status] ?? '—'}</span>
      <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.7, margin: 0 }}>{note}</p>
    </div>
  );
}
