import '../../styles/report.css';

const INV_COLOR: Record<string, string> = { Yes: 'var(--c-green-text)', No: 'var(--c-red-text)', Partial: 'var(--c-amber-text)' };
const SEV_COLOR: Record<string, string> = { high: 'var(--c-red-text)', medium: 'var(--c-amber-text)', low: 'var(--c-green-text)' };
const SRC_STYLE: Record<string, { bg: string; color: string }> = {
  internal: { bg: 'var(--c-gray-bg)', color: 'var(--c-gray-text)' },
  external: { bg: 'var(--c-blue-bg)', color: 'var(--c-blue-text)' },
};

export function CoverageTable({ coverageTable }: { coverageTable: any[] }) {
  const cols = [
    { key: 'processStep',          label: 'Process step',          width: 140 },
    { key: 'candidateFailureMode', label: 'Candidate failure mode', width: 190 },
    { key: 'source',               label: 'Source',                width: 100 },
    { key: 'investigated',         label: 'Investigated?',         width: 70 },
    { key: 'howInvestigated',      label: 'How investigated',      width: 140 },
    { key: 'findingResult',        label: 'Finding / result',      width: 140 },
    { key: 'gapSeverity',          label: 'Gap severity',          width: 80 },
    { key: 'recommendedAction',    label: 'Recommended action',    width: 150 },
  ];

  return (
    <div className="rpt-cov-table-wrap">
      <table className="rpt-cov-table">
        <colgroup>{cols.map(c => <col key={c.key} style={{ width: c.width }} />)}</colgroup>
        <thead>
          <tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {coverageTable.map((row, i) => {
            const src = SRC_STYLE[row.sourceType] ?? SRC_STYLE.internal;
            return (
              <tr key={i}>
                <td>{row.processStep}</td>
                <td>{row.candidateFailureMode}</td>
                <td>
                  <span style={{ display: 'inline-block', fontSize: 10, padding: '2px 6px', borderRadius: 4, background: src.bg, color: src.color, marginBottom: 3 }}>
                    {row.sourceType === 'external' ? 'External' : 'Internal'}
                  </span>
                  <div style={{ fontSize: 10, color: 'var(--color-text-secondary)' }}>{row.source}</div>
                </td>
                <td style={{ color: INV_COLOR[row.investigated] ?? 'inherit', fontWeight: 500 }}>{row.investigated}</td>
                <td>{row.howInvestigated}</td>
                <td>{row.findingResult}</td>
                <td style={{ color: SEV_COLOR[row.gapSeverity] ?? 'inherit', fontWeight: 500 }}>{row.gapSeverity}</td>
                <td>{row.recommendedAction}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
