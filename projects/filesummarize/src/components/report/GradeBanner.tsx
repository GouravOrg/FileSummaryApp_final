const GRADE_COLORS: Record<string, { bg: string; color: string }> = {
  Fail:       { bg: 'var(--c-red-bg)',   color: 'var(--c-red-text)' },
  Borderline: { bg: 'var(--c-amber-bg)', color: 'var(--c-amber-text)' },
  Pass:       { bg: 'var(--c-green-bg)', color: 'var(--c-green-text)' },
};

export function GradeBanner({ meta, grade, restrictedFailureMode, approverCompliant, cliaApplicable }: any) {
  const gradeColors = GRADE_COLORS[grade.overall] ?? { bg: 'var(--c-gray-bg)', color: 'var(--c-gray-text)' };
  const metaFields = [
    ['Record ID', meta.recordId], ['Site', meta.site],
    ['Date Occurred', meta.dateOccurred], ['Date Discovered', meta.dateDiscovered],
    ['Date Opened', meta.dateOpened], ['Date Due', meta.dateDue],
  ];
  const divider: React.CSSProperties = { width: '0.5px', background: 'var(--color-border-tertiary)', alignSelf: 'stretch', flexShrink: 0 };
  const zone: React.CSSProperties = { padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'center' };
  const label11: React.CSSProperties = { fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--color-text-secondary)', fontWeight: 500, marginBottom: 2 };

  return (
    <div style={{ display: 'flex', background: 'var(--color-background-primary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 12, overflow: 'hidden' }}>
      {/* Zone 1 – Grade */}
      <div style={{ ...zone, minWidth: 130 }}>
        <p style={label11}>Overall grade</p>
        <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 6, fontSize: 13, fontWeight: 500, background: gradeColors.bg, color: gradeColors.color }}>
          {grade.overall}
        </span>
      </div>
      <div style={divider} />
      {/* Zone 2 – Score */}
      <div style={{ ...zone, minWidth: 90 }}>
        <p style={label11}>Score</p>
        <span style={{ fontSize: 26, fontWeight: 500, color: 'var(--color-text-primary)', lineHeight: 1 }}>
          {grade.score}<span style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>/100</span>
        </span>
      </div>
      <div style={divider} />
      {/* Zone 3 – Metadata */}
      <div style={{ ...zone, flex: 1 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px' }}>
          {metaFields.map(([k, v]) => (
            <div key={k}>
              <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>{k} </span>
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-text-primary)' }}>{v as string}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={divider} />
      {/* Zone 4 – Flags */}
      <div style={{ ...zone, minWidth: 180, gap: 6 }}>
        {[
          { label: `Restricted mode: ${restrictedFailureMode ? 'Yes' : 'No'}`, ok: !restrictedFailureMode },
          { label: `Approver: ${approverCompliant ? 'Compliant' : 'Non-compliant'}`, ok: approverCompliant },
          { label: `CLIA: ${cliaApplicable ? 'Applicable' : 'Not applicable'}`, blue: true, on: cliaApplicable },
        ].map(({ label, ok, blue, on }) => {
          let bg = 'var(--c-gray-bg)', color = 'var(--c-gray-text)';
          if (blue) { bg = on ? 'var(--c-blue-bg)' : 'var(--c-gray-bg)'; color = on ? 'var(--c-blue-text)' : 'var(--c-gray-text)'; }
          else { bg = ok ? 'var(--c-green-bg)' : 'var(--c-red-bg)'; color = ok ? 'var(--c-green-text)' : 'var(--c-red-text)'; }
          return (
            <span key={label} style={{ display: 'inline-block', fontSize: 11, padding: '3px 10px', borderRadius: 6, background: bg, color, fontWeight: 500 }}>
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
