const PRIORITY_STYLE: Record<string, { bg: string; color: string }> = {
  critical: { bg: 'var(--c-red-bg)',   color: 'var(--c-red-text)' },
  high:     { bg: 'var(--c-amber-bg)', color: 'var(--c-amber-text)' },
  medium:   { bg: 'var(--c-teal-bg)',  color: 'var(--c-teal-text)' },
};

export function RecommendedActions({ recommendedActions }: { recommendedActions: any[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--color-text-secondary)', fontWeight: 500, margin: 0 }}>Recommended actions</p>
      {recommendedActions.map((item) => {
        const ps = PRIORITY_STYLE[item.priority] ?? PRIORITY_STYLE.medium;
        return (
          <div key={item.rank} style={{ border: '0.5px solid var(--color-border-tertiary)', borderRadius: 8, background: 'var(--color-background-primary)', padding: '11px 14px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', background: ps.bg, color: ps.color, fontSize: 12, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {item.rank}
            </div>
            <div>
              <p style={{ fontSize: 13, color: 'var(--color-text-primary)', margin: '0 0 3px' }}>
                <span style={{ fontSize: 11, padding: '1px 7px', borderRadius: 4, background: ps.bg, color: ps.color, fontWeight: 500, marginRight: 6 }}>{item.priority}</span>
                {item.action}
              </p>
              <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.6 }}>{item.rationale}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
