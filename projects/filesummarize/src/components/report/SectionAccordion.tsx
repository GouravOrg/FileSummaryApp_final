import { useState } from 'react';
import '../../styles/report.css';
import { CoverageStats } from './CoverageStats';
import { CoverageTable } from './CoverageTable';

const STATUS_ICON: Record<string, string> = { pass: '✅', warn: '⚠️', fail: '❌' };
const TAG_STYLE: Record<string, { bg: string; color: string }> = {
  pass: { bg: 'var(--c-green-bg)', color: 'var(--c-green-text)' },
  warn: { bg: 'var(--c-amber-bg)', color: 'var(--c-amber-text)' },
  fail: { bg: 'var(--c-red-bg)',   color: 'var(--c-red-text)' },
};

export function SectionAccordion({ sections, coverageTable, coverageResult }: { sections: any[]; coverageTable: any[]; coverageResult: string }) {
  // Section E is index 4 — open by default
  const [open, setOpen] = useState<Record<number, boolean>>({ 4: true });

  const toggle = (i: number) => setOpen(prev => ({ ...prev, [i]: !prev[i] }));

  return (
    <div style={{ border: '0.5px solid var(--color-border-tertiary)', borderRadius: 12, overflow: 'hidden', background: 'var(--color-background-primary)' }}>
      {sections.map((section, i) => {
        const isOpen = !!open[i];
        const ts = TAG_STYLE[section.status] ?? TAG_STYLE.warn;
        return (
          <div key={section.id} style={{ borderBottom: i < sections.length - 1 ? '0.5px solid var(--color-border-tertiary)' : 'none' }}>
            {/* Header */}
            <button
              onClick={() => toggle(i)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
            >
              <span style={{ fontSize: 15 }}>{STATUS_ICON[section.status] ?? '—'}</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: 'var(--color-text-primary)' }}>
                {section.id}. {section.title}
              </span>
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: ts.bg, color: ts.color, fontWeight: 500, whiteSpace: 'nowrap' }}>
                {section.tag}
              </span>
              <span className={`rpt-chevron${isOpen ? ' rpt-chevron--open' : ''}`} style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginLeft: 4 }}>▼</span>
            </button>

            {/* Body */}
            {isOpen && (
              <div className="rpt-section-body" style={{ background: 'var(--color-background-secondary)', padding: '12px 16px 16px', borderTop: '0.5px solid var(--color-border-tertiary)' }}>
                <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.7, margin: '0 0 12px' }}>{section.rationale}</p>

                {section.gaps?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {section.gaps.map((gap: string, gi: number) => (
                      <span key={gi} style={{ fontSize: 11, padding: '3px 8px', borderRadius: 4, background: 'var(--c-red-bg)', color: 'var(--c-red-text)' }}>
                        {gap}
                      </span>
                    ))}
                  </div>
                )}

                {/* Section E – inline coverage */}
                {section.id === 'E' && (
                  <div style={{ marginTop: 20 }}>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--color-text-secondary)', fontWeight: 500, margin: '0 0 10px' }}>Failure-mode coverage</p>
                    <CoverageStats coverageTable={coverageTable} coverageResult={coverageResult} />
                    <CoverageTable coverageTable={coverageTable} />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
