export function CliaCard({ cliaDetails }: { cliaDetails: string }) {
  return (
    <div style={{ background: 'var(--c-blue-bg)', border: '0.5px solid #b5d4f4', borderRadius: 8, padding: '12px 16px' }}>
      <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--c-blue-text)', fontWeight: 500, marginBottom: 8 }}>
        CLIA determination
      </p>
      <p style={{ fontSize: 13, color: '#0c447c', lineHeight: 1.7, margin: 0 }}>{cliaDetails}</p>
    </div>
  );
}
