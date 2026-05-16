const TYPE_STYLE: Record<string, { bg: string; color: string }> = {
  reg:      { bg: 'var(--c-blue-bg)', color: 'var(--c-blue-text)' },
  std:      { bg: 'var(--c-teal-bg)', color: 'var(--c-teal-text)' },
  internal: { bg: 'var(--c-gray-bg)', color: 'var(--c-gray-text)' },
};

export function ReferencesPanel({ references }: { references: any[] }) {
  return (
    <div style={{ border: '0.5px solid var(--color-border-tertiary)', borderRadius: 12, overflow: 'hidden', background: 'var(--color-background-primary)' }}>
      <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--color-text-secondary)', fontWeight: 500, padding: '12px 16px 8px', margin: 0 }}>References</p>
      {references.map((ref, i) => {
        const ts = TYPE_STYLE[ref.type] ?? TYPE_STYLE.internal;
        return (
          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 16px', borderTop: '0.5px solid var(--color-border-tertiary)' }}>
            <span style={{ minWidth: 46, textAlign: 'center', fontSize: 10, padding: '2px 6px', borderRadius: 4, background: ts.bg, color: ts.color, fontWeight: 500, flexShrink: 0 }}>
              {ref.type.toUpperCase()}
            </span>
            <div>
              {ref.url ? (
                <a href={ref.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--c-blue-text)', lineHeight: 1.6 }}>{ref.citation}</a>
              ) : (
                <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>{ref.citation}</span>
              )}
              {ref.accessDate && <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginLeft: 6 }}>(accessed {ref.accessDate})</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
