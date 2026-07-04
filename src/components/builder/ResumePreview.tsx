import { useState, useEffect, useRef } from 'react';
import { TailoredResume, MasterVault } from '../../types/vault';

interface ResumePreviewProps {
  tailoredResume: TailoredResume | null;
  vault: MasterVault | null;
  atsPersona: string;
  showScoreBadges?: boolean;
}

export function ResumePreview({ tailoredResume, vault, atsPersona, showScoreBadges = true }: ResumePreviewProps) {
  const [viewMode, setViewMode] = useState<'preview' | 'plain'>('preview');
  const [highlightKeywords, setHighlightKeywords] = useState(false);
  const [atsAnimated, setAtsAnimated] = useState(0);
  const [impactAnimated, setImpactAnimated] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tailoredResume) {
      setTimeout(() => setAtsAnimated(tailoredResume.compliance_score), 50);
      setTimeout(() => setImpactAnimated(tailoredResume.impact_score), 50);
    }
  }, [tailoredResume]);

  if (!tailoredResume) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="border-2 border-dashed border-border rounded-xl" style={{ width: 595, minHeight: 842, maxWidth: '100%' }}>
          <div className="h-full flex items-center justify-center">
            <p className="text-text-secondary text-lg">Resume will appear here</p>
          </div>
        </div>
      </div>
    );
  }

  const getScoreColor = (val: number) => {
    if (val < 50) return '#EF4444';
    if (val < 75) return '#F59E0B';
    return '#10B981';
  };

  const renderScoreBar = (label: string, value: number, animated: number) => (
    <div className="flex items-center gap-3">
      <span className="text-sm text-text-secondary whitespace-nowrap">{label}: {value}%</span>
      <div className="w-40 h-2 bg-border rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${animated}%`, backgroundColor: getScoreColor(value) }}
        />
      </div>
    </div>
  );

  const highlightText = (text: string): React.ReactNode => {
    if (!highlightKeywords || !tailoredResume.ats_keywords_used.length) return text;
    let result: React.ReactNode[] = [text];
    for (const kw of tailoredResume.ats_keywords_used) {
      const newResult: React.ReactNode[] = [];
      for (const part of result) {
        if (typeof part !== 'string') { newResult.push(part); continue; }
        const idx = part.toLowerCase().indexOf(kw.toLowerCase());
        if (idx === -1) { newResult.push(part); continue; }
        newResult.push(part.substring(0, idx));
        newResult.push(
          <mark key={`${kw}-${idx}`} style={{ backgroundColor: 'transparent', textDecoration: 'underline', textDecorationColor: '#10B981', textUnderlineOffset: '2px' }}>
            {part.substring(idx, idx + kw.length)}
          </mark>
        );
        newResult.push(part.substring(idx + kw.length));
      }
      result = newResult;
    }
    return result;
  };

  const isModern = atsPersona === 'modern';

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: '8pt',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    color: '#6b7280',
    fontWeight: 700,
    marginBottom: '6px',
    ...(isModern ? { borderLeft: '3px solid #6366F1', paddingLeft: '8px' } : {}),
  };

  const hrStyle: React.CSSProperties = {
    border: 'none',
    borderTop: isModern ? '1px solid #e5e7eb' : '1px solid #d1d5db',
    margin: '12px 0',
  };

  if (viewMode === 'plain') {
    const plainText = buildPlainText(tailoredResume, vault);
    return (
      <div className="flex-1 overflow-auto p-6">
        {showScoreBadges && (
          <div className="flex gap-8 mb-4">
            {renderScoreBar('ATS Score', tailoredResume.compliance_score, atsAnimated)}
            {renderScoreBar('Impact Score', tailoredResume.impact_score, impactAnimated)}
          </div>
        )}
        <div className="flex gap-3 mb-4">
          <button onClick={() => setViewMode('preview')} className="px-3 py-1 bg-accent text-white rounded-lg text-sm">Preview</button>
          <button className="px-3 py-1 bg-elevated text-text-secondary rounded-lg text-sm">Plain Text</button>
          <label className="flex items-center gap-2 px-3 py-1 bg-elevated text-text-secondary rounded-lg text-sm cursor-pointer">
            <input type="checkbox" checked={highlightKeywords} onChange={(e) => setHighlightKeywords(e.target.checked)} />
            Highlight Keywords
          </label>
        </div>
        <pre className="bg-elevated rounded-xl p-6 text-sm text-text-primary whitespace-pre-wrap font-mono leading-relaxed overflow-auto border border-border max-w-[595px]">
          {plainText}
        </pre>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-6">
      {showScoreBadges && (
        <div className="flex gap-8 mb-4">
          {renderScoreBar('ATS Score', tailoredResume.compliance_score, atsAnimated)}
          {renderScoreBar('Impact Score', tailoredResume.impact_score, impactAnimated)}
        </div>
      )}
      <div className="flex gap-3 mb-4">
        <button className="px-3 py-1 bg-accent text-white rounded-lg text-sm">Preview</button>
        <button onClick={() => setViewMode('plain')} className="px-3 py-1 bg-elevated text-text-secondary rounded-lg text-sm">Plain Text</button>
        <label className="flex items-center gap-2 px-3 py-1 bg-elevated text-text-secondary rounded-lg text-sm cursor-pointer">
          <input type="checkbox" checked={highlightKeywords} onChange={(e) => setHighlightKeywords(e.target.checked)} />
          Highlight Keywords
        </label>
      </div>

      <div
        ref={cardRef}
        id="resume-preview-card"
        className="bg-white rounded-lg overflow-y-auto mx-auto"
        style={{
          width: 595,
          minHeight: 842,
          maxWidth: '100%',
          color: '#1a1a1a',
          fontFamily: "'Times New Roman', serif",
          fontSize: '10pt',
          lineHeight: 1.45,
          padding: '40px 48px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.3), 0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <div style={{ fontSize: '18pt', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '2px' }}>
            {vault?.personal.fullName}
          </div>
          <div style={{ fontSize: '10pt', color: '#4b5563', marginBottom: '4px' }}>
            {vault?.personal.headline}
          </div>
          <div style={{ fontSize: '9pt', color: '#6b7280' }}>
            {[vault?.personal.email, vault?.personal.phone, vault?.personal.location, vault?.personal.linkedIn]
              .filter(Boolean).join('  ·  ')}
          </div>
        </div>
        <hr style={hrStyle} />

        {/* Summary */}
        <div style={{ marginBottom: '12px' }}>
          <div style={sectionLabelStyle}>PROFESSIONAL SUMMARY</div>
          <p style={{ fontSize: '10pt' }}>{highlightText(tailoredResume.tailored_summary)}</p>
        </div>
        <hr style={hrStyle} />

        {/* Experience */}
        <div style={{ marginBottom: '12px' }}>
          <div style={sectionLabelStyle}>EXPERIENCE</div>
          {tailoredResume.selected_experience.map((exp, i) => (
            <div key={i} style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: '10pt' }}>{exp.role}</span>
                  <span style={{ margin: '0 6px', color: '#9ca3af' }}>|</span>
                  <span style={{ fontSize: '10pt' }}>{exp.company}</span>
                </div>
                <span style={{ fontSize: '9pt', color: '#6b7280' }}>{exp.startDate} – {exp.endDate}</span>
              </div>
              <ul style={{ paddingLeft: '16px', marginTop: '4px' }}>
                {exp.bullets.map((b, j) => (
                  <li key={j} style={{ fontSize: '10pt', marginBottom: '2px' }}>{highlightText(b)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <hr style={hrStyle} />

        {/* Skills */}
        <div style={{ marginBottom: '12px' }}>
          <div style={sectionLabelStyle}>SKILLS</div>
          <div style={{ fontSize: '10pt' }}>
            <p><strong>Technical:</strong> {highlightText(tailoredResume.selected_skills.technical.join(', '))}</p>
            <p><strong>Tools & Platforms:</strong> {highlightText(tailoredResume.selected_skills.tools.join(', '))}</p>
            <p><strong>Methodologies:</strong> {highlightText(tailoredResume.selected_skills.methodologies.join(', '))}</p>
          </div>
        </div>
        <hr style={hrStyle} />

        {/* Education */}
        {vault?.education.map((edu, i) => (
          <div key={i} style={{ marginBottom: '4px', fontSize: '10pt' }}>
            <strong>{edu.qualification}</strong> — {edu.institution}, {edu.field} ({edu.year})
          </div>
        ))}

        {/* Projects */}
        {tailoredResume.selected_projects.length > 0 && (
          <>
            <hr style={hrStyle} />
            <div style={{ marginBottom: '12px' }}>
              <div style={sectionLabelStyle}>KEY PROJECTS</div>
              {tailoredResume.selected_projects.map((proj, i) => (
                <div key={i} style={{ marginBottom: '8px' }}>
                  <strong style={{ fontSize: '10pt' }}>{proj.title}</strong>
                  <p style={{ fontSize: '10pt', color: '#4b5563' }}>{proj.description}</p>
                  {proj.outcomes.length > 0 && (
                    <ul style={{ paddingLeft: '16px' }}>
                      {proj.outcomes.map((o, j) => <li key={j} style={{ fontSize: '9pt' }}>{o}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function buildPlainText(resume: TailoredResume, vault: MasterVault | null): string {
  const lines: string[] = [];
  lines.push(vault?.personal.fullName ?? '');
  lines.push(vault?.personal.headline ?? '');
  lines.push([vault?.personal.email, vault?.personal.phone, vault?.personal.location, vault?.personal.linkedIn].filter(Boolean).join(' | '));
  lines.push('');
  lines.push('PROFESSIONAL SUMMARY');
  lines.push(resume.tailored_summary);
  lines.push('');
  lines.push('EXPERIENCE');
  for (const exp of resume.selected_experience) {
    lines.push(`${exp.role} | ${exp.company} | ${exp.startDate} - ${exp.endDate}`);
    for (const b of exp.bullets) lines.push(`  • ${b}`);
    lines.push('');
  }
  lines.push('SKILLS');
  lines.push(`Technical: ${resume.selected_skills.technical.join(', ')}`);
  lines.push(`Tools: ${resume.selected_skills.tools.join(', ')}`);
  lines.push(`Methodologies: ${resume.selected_skills.methodologies.join(', ')}`);
  lines.push('');
  if (vault?.education.length) {
    lines.push('EDUCATION');
    for (const edu of vault.education) {
      lines.push(`${edu.qualification} in ${edu.field} — ${edu.institution} (${edu.year})`);
    }
    lines.push('');
  }
  if (resume.selected_projects.length) {
    lines.push('KEY PROJECTS');
    for (const proj of resume.selected_projects) {
      lines.push(proj.title);
      lines.push(`  ${proj.description}`);
      for (const o of proj.outcomes) lines.push(`  • ${o}`);
    }
  }
  return lines.join('\n');
}
