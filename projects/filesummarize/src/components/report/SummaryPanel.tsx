export function SummaryPanel({ summary }: { summary: string[] }) {
  return (
    <div style={{ borderLeft: '3px solid #e24b4a', borderRadius: '0 8px 8px 0', background: 'var(--color-background-secondary)', padding: '14px 16px' }}>
      <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--c-red-text)', fontWeight: 500, marginBottom: 10 }}>
        Key risks &amp; closure blockers
      </p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {summary.map((item, i) => (
          <li key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--c-red-text)', flexShrink: 0, marginTop: 5 }} />
            <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
