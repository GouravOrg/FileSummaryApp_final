import { GradeBanner } from './GradeBanner';
import { SummaryPanel } from './SummaryPanel';
import { CliaCard } from './CliaCard';
import { SectionAccordion } from './SectionAccordion';
import { RecommendedActions } from './RecommendedActions';
import { ConsistencyCallout } from './ConsistencyCallout';
import { RegulatoryNotes } from './RegulatoryNotes';
import { ReferencesPanel } from './ReferencesPanel';

const sectionLabel = (text: string) => (
  <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--color-text-secondary)', fontWeight: 500, margin: '20px 0 8px 0' }}>{text}</p>
);

export function DeviationReport({ report }: { report: any }) {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', fontSize: 14, lineHeight: 1.6, color: 'var(--color-text-primary)' }}>
      {/* Grade banner */}
      <GradeBanner
        meta={report.meta}
        grade={report.grade}
        restrictedFailureMode={report.restrictedFailureMode}
        approverCompliant={report.approverCompliant}
        cliaApplicable={report.cliaApplicable}
      />

      {sectionLabel('Key risks & summary')}
      <SummaryPanel summary={report.summary} />

      {report.cliaApplicable && (
        <>
          {sectionLabel('CLIA')}
          <CliaCard cliaDetails={report.cliaDetails} />
        </>
      )}

      {sectionLabel('Section review')}
      <SectionAccordion
        sections={report.sections}
        coverageTable={report.coverageTable}
        coverageResult={report.coverageResult}
      />

      {sectionLabel('Recommended actions')}
      <RecommendedActions recommendedActions={report.recommendedActions} />

      {sectionLabel('Internal consistency')}
      <ConsistencyCallout internalConsistency={report.internalConsistency} />

      {sectionLabel('Regulatory notes')}
      <RegulatoryNotes regulatoryNotes={report.regulatoryNotes} />

      {sectionLabel('References')}
      <ReferencesPanel references={report.references} />
    </div>
  );
}
