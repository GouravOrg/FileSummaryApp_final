export function RegulatoryNotes({ regulatoryNotes }: { regulatoryNotes: string }) {
  return (
    <div style={{ border: '0.5px solid var(--color-border-tertiary)', borderRadius: 12, background: 'var(--color-background-primary)', padding: '12px 16px' }}>
      <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--color-text-secondary)', fontWeight: 500, marginBottom: 8 }}>Regulatory notes</p>
      <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.7, margin: 0 }}>{regulatoryNotes}</p>
    </div>
  );
}
