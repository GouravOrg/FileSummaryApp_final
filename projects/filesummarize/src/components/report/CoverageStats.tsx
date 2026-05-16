import { useMemo } from 'react';

export function CoverageStats({ coverageTable, coverageResult }: { coverageTable: any[]; coverageResult: string }) {
  const counts = useMemo(() => ({
    no:      coverageTable.filter(r => r.investigated === 'No').length,
    partial: coverageTable.filter(r => r.investigated === 'Partial').length,
    yes:     coverageTable.filter(r => r.investigated === 'Yes').length,
  }), [coverageTable]);

  const resultColor = coverageResult === 'Insufficient' ? 'var(--c-red-text)' : coverageResult === 'Partial' ? 'var(--c-amber-text)' : 'var(--c-green-text)';

  const cards = [
    { value: counts.no,      label: 'Not investigated', color: 'var(--c-red-text)' },
    { value: counts.partial, label: 'Partial only',     color: 'var(--c-amber-text)' },
    { value: counts.yes,     label: 'Fully investigated', color: 'var(--c-green-text)' },
  ];

  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 8 }}>
        {cards.map(c => (
          <div key={c.label} style={{ background: 'var(--color-background-primary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 8, padding: '10px 12px', textAlign: 'center' }}>
            <p style={{ fontSize: 20, fontWeight: 500, color: c.color, margin: '0 0 2px' }}>{c.value}</p>
            <p style={{ fontSize: 11, color: 'var(--color-text-secondary)', margin: 0 }}>{c.label}</p>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12, margin: 0 }}>
        <span style={{ color: 'var(--color-text-secondary)' }}>Coverage result: </span>
        <span style={{ color: resultColor, fontWeight: 500 }}>{coverageResult}</span>
      </p>
    </div>
  );
}
