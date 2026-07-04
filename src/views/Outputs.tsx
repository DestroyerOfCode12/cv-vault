import { useState, useEffect } from 'react';
import {
  FileText,
  Mail,
  MessageSquare,
  Download,
  RefreshCw,
  Copy,
  Lightbulb,
  Target,
  Briefcase,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Button } from '../components/ui/Button';
import { ResumePreview } from '../components/builder/ResumePreview';
import { generateCoverLetter, generateCheatSheet } from '../lib/claudeApi';
import { Skeleton } from '../components/ui/Skeleton';

type OutputTab = 'resume' | 'cover-letter' | 'cheat-sheet';

export function Outputs() {
  const {
    vault,
    tailoredResume,
    jobAnalysis,
    coverLetter,
    cheatSheet,
    atsPersona,
    setCoverLetter,
    setCheatSheet,
    setActiveView,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<OutputTab>('resume');
  const [loadingCover, setLoadingCover] = useState(false);
  const [loadingCheat, setLoadingCheat] = useState(false);
  const [coverEditKey] = useState(0);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);
  const [expandedStory, setExpandedStory] = useState<number | null>(null);

  if (!tailoredResume || !vault || !jobAnalysis) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="bg-surface rounded-2xl border border-border p-12 max-w-md text-center">
          <FileText className="w-16 h-16 text-text-secondary mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-text-primary mb-2">No Outputs Yet</h2>
          <p className="text-text-secondary mb-6">Tailor a resume first to see your exports.</p>
          <Button onClick={() => setActiveView('builder')}>Tailor a Resume</Button>
        </div>
      </div>
    );
  }

  const tabs: { key: OutputTab; label: string; icon: typeof FileText }[] = [
    { key: 'resume', label: 'Resume', icon: FileText },
    { key: 'cover-letter', label: 'Cover Letter', icon: Mail },
    { key: 'cheat-sheet', label: 'Cheat Sheet', icon: MessageSquare },
  ];

  // Auto-generate cover letter on tab mount
  useEffect(() => {
    if (activeTab === 'cover-letter' && !coverLetter && !loadingCover) {
      handleGenerateCoverLetter();
    }
  }, [activeTab]);

  // Auto-generate cheat sheet on tab mount
  useEffect(() => {
    if (activeTab === 'cheat-sheet' && !cheatSheet && !loadingCheat) {
      handleGenerateCheatSheet();
    }
  }, [activeTab]);

  const handleGenerateCoverLetter = async () => {
    if (!tailoredResume || !jobAnalysis || !vault) return;
    setLoadingCover(true);
    try {
      const letter = await generateCoverLetter(tailoredResume, jobAnalysis, vault.personal);
      setCoverLetter(letter);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Cover letter generation failed');
    } finally {
      setLoadingCover(false);
    }
  };

  const handleGenerateCheatSheet = async () => {
    if (!tailoredResume || !jobAnalysis) return;
    setLoadingCheat(true);
    try {
      const sheet = await generateCheatSheet(tailoredResume, jobAnalysis);
      setCheatSheet(sheet);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Cheat sheet generation failed');
    } finally {
      setLoadingCheat(false);
    }
  };

  const exportPDF = async () => {
    const element = document.getElementById('resume-preview-card');
    if (!element) return;
    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).default;

    const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`${vault.personal.fullName.replace(/\s+/g, '_')}_Resume.pdf`);
  };

  const exportDOCX = async () => {
    if (!tailoredResume || !vault) return;
    const { Document, Packer, Paragraph, TextRun } = await import('docx');

    const sections = [];
    sections.push(new Paragraph({ children: [new TextRun({ text: vault.personal.fullName, bold: true, size: 36 })] }));
    sections.push(new Paragraph({ children: [new TextRun({ text: vault.personal.headline, size: 20, color: '555555' })] }));
    sections.push(new Paragraph({ children: [new TextRun({ text: [vault.personal.email, vault.personal.phone, vault.personal.location, vault.personal.linkedIn].filter(Boolean).join('  ·  '), size: 18 })] }));
    sections.push(new Paragraph({ text: '', spacing: { before: 200 } }));
    sections.push(new Paragraph({ children: [new TextRun({ text: 'PROFESSIONAL SUMMARY', bold: true, size: 18 })] }));
    sections.push(new Paragraph({ children: [new TextRun({ text: tailoredResume.tailored_summary, size: 18 })] }));
    sections.push(new Paragraph({ text: '', spacing: { before: 200 } }));
    sections.push(new Paragraph({ children: [new TextRun({ text: 'EXPERIENCE', bold: true, size: 18 })] }));

    for (const exp of tailoredResume.selected_experience) {
      sections.push(new Paragraph({
        children: [
          new TextRun({ text: exp.role, bold: true, size: 18 }),
          new TextRun({ text: `  |  ${exp.company}  ·  ${exp.startDate} – ${exp.endDate}`, size: 18, color: '555555' }),
        ],
        spacing: { before: 120 },
      }));
      for (const bullet of exp.bullets) {
        sections.push(new Paragraph({ children: [new TextRun({ text: bullet, size: 18 })], bullet: { level: 0 } }));
      }
    }

    sections.push(new Paragraph({ text: '', spacing: { before: 200 } }));
    sections.push(new Paragraph({ children: [new TextRun({ text: 'SKILLS', bold: true, size: 18 })] }));
    sections.push(new Paragraph({ children: [new TextRun({ text: `Technical: ${tailoredResume.selected_skills.technical.join(', ')}`, size: 18 })] }));
    sections.push(new Paragraph({ children: [new TextRun({ text: `Tools: ${tailoredResume.selected_skills.tools.join(', ')}`, size: 18 })] }));
    sections.push(new Paragraph({ children: [new TextRun({ text: `Methodologies: ${tailoredResume.selected_skills.methodologies.join(', ')}`, size: 18 })] }));

    const doc = new Document({ sections: [{ properties: {}, children: sections }] });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${vault.personal.fullName.replace(/\s+/g, '_')}_Resume.docx`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportCoverDOCX = async () => {
    if (!coverLetter || !vault) return;
    const { Document, Packer, Paragraph, TextRun } = await import('docx');

    const paragraphs = coverLetter.split('\n').filter(Boolean).map(
      (p) => new Paragraph({ children: [new TextRun({ text: p, size: 22 })], spacing: { after: 120 } })
    );

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({ children: [new TextRun({ text: vault.personal.fullName, bold: true, size: 28 })] }),
          new Paragraph({ children: [new TextRun({ text: vault.personal.headline, size: 20, color: '555555' })] }),
          new Paragraph({ text: '', spacing: { before: 200 } }),
          ...paragraphs,
        ],
      }],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${vault.personal.fullName.replace(/\s+/g, '_')}_CoverLetter.docx`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Tab Header */}
      <div className="flex border-b border-border bg-surface">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              className={`flex items-center gap-2 px-6 py-3 text-sm transition-smooth ${
                isActive ? 'text-accent border-b-2 border-accent' : 'text-text-secondary hover:text-text-primary'
              }`}
              onClick={() => setActiveTab(tab.key)}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto">
        {activeTab === 'resume' && (
          <div>
            <ResumePreview tailoredResume={tailoredResume} vault={vault} atsPersona={atsPersona} />
            <div className="flex gap-3 p-6 justify-center">
              <Button onClick={exportPDF}>
                <Download size={16} />
                Export PDF
              </Button>
              <Button variant="secondary" onClick={exportDOCX}>
                <Download size={16} />
                Export DOCX
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'cover-letter' && (
          <div className="p-6 max-w-3xl mx-auto">
            {loadingCover ? (
              <div className="bg-white rounded-lg p-10 mx-auto" style={{ maxWidth: 595, minHeight: 400, boxShadow: '0 4px 6px rgba(0,0,0,0.3), 0 20px 60px rgba(0,0,0,0.5)' }}>
                <Skeleton width="60%" height="1.5rem" className="mb-6" />
                <Skeleton width="100%" height="1rem" className="mb-3" />
                <Skeleton width="95%" height="1rem" className="mb-3" />
                <Skeleton width="80%" height="1rem" className="mb-8" />
                <Skeleton width="100%" height="1rem" className="mb-3" />
                <Skeleton width="90%" height="1rem" className="mb-3" />
                <Skeleton width="70%" height="1rem" className="mb-8" />
                <Skeleton width="100%" height="1rem" className="mb-3" />
                <Skeleton width="60%" height="1rem" />
              </div>
            ) : coverLetter ? (
              <div className="bg-white rounded-lg p-10 mx-auto" style={{ maxWidth: 595, color: '#1a1a1a', fontFamily: "'Times New Roman', serif", fontSize: '11pt', lineHeight: 1.6, boxShadow: '0 4px 6px rgba(0,0,0,0.3), 0 20px 60px rgba(0,0,0,0.5)' }}>
                <div
                  key={coverEditKey}
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => setCoverLetter(e.currentTarget.innerText)}
                  className="outline-none whitespace-pre-wrap"
                >
                  {coverLetter}
                </div>
              </div>
            ) : null}

            {coverLetter && (
              <div className="flex gap-3 mt-6 justify-center">
                <Button onClick={handleGenerateCoverLetter} disabled={loadingCover}>
                  <RefreshCw size={16} />
                  Regenerate
                </Button>
                <Button variant="secondary" onClick={() => copyToClipboard(coverLetter)}>
                  <Copy size={16} />
                  Copy to Clipboard
                </Button>
                <Button variant="secondary" onClick={exportCoverDOCX}>
                  <Download size={16} />
                  Export DOCX
                </Button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'cheat-sheet' && (
          <div className="p-6 max-w-3xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-xl font-bold text-text-primary">Interview Prep Brief</span>
              <span className="text-xs text-accent bg-accent/10 px-3 py-1 rounded-full">For Your Eyes Only</span>
            </div>

            {loadingCheat ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="bg-elevated rounded-xl p-5 border border-border">
                    <Skeleton width="80%" height="1rem" className="mb-2" />
                    <Skeleton width="50%" height="0.75rem" />
                  </div>
                ))}
              </div>
            ) : cheatSheet ? (
              <>
                {/* Probable Questions */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-text-primary mb-4">Probable Interview Questions</h3>
                  <div className="space-y-3">
                    {cheatSheet.probable_questions.map((q, i) => (
                      <div key={i} className="bg-elevated rounded-xl border border-border overflow-hidden">
                        <button
                          className="w-full flex items-center gap-3 p-4 text-left"
                          onClick={() => setExpandedQuestion(expandedQuestion === i ? null : i)}
                        >
                          <span className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-bold">{i + 1}</span>
                          <span className="flex-1 text-text-primary text-sm">{q}</span>
                          {expandedQuestion === i ? <ChevronUp size={16} className="text-text-secondary" /> : <ChevronDown size={16} className="text-text-secondary" />}
                        </button>
                        {expandedQuestion === i && cheatSheet.best_stories[i] && (
                          <div className="border-t border-border p-4">
                            <p className="text-xs text-text-secondary mb-2">Recommended story: {cheatSheet.best_stories[i].project_or_role}</p>
                            <ul className="space-y-1">
                              {cheatSheet.best_stories[i].talking_points.map((tp, j) => (
                                <li key={j} className="text-sm text-text-primary pl-4 border-l-2 border-accent">{tp}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Best Stories */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-text-primary mb-4">Your Best Stories</h3>
                  <div className="space-y-3">
                    {cheatSheet.best_stories.map((story, i) => (
                      <div key={i} className="bg-elevated rounded-xl border border-border overflow-hidden">
                        <button
                          className="w-full flex items-center gap-3 p-4 text-left"
                          onClick={() => setExpandedStory(expandedStory === i ? null : i)}
                        >
                          <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded">{story.question_type}</span>
                          <span className="flex-1 text-sm text-text-primary">{story.project_or_role}</span>
                          {expandedStory === i ? <ChevronUp size={16} className="text-text-secondary" /> : <ChevronDown size={16} className="text-text-secondary" />}
                        </button>
                        {expandedStory === i && (
                          <div className="border-t border-border p-4 space-y-2">
                            {story.talking_points.map((tp, j) => (
                              <div key={j} className="bg-accent/5 rounded-lg p-3 text-sm text-text-primary">{tp}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Company Intel Signals */}
                <div>
                  <h3 className="text-lg font-semibold text-text-primary mb-4">Company Intelligence Signals</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {cheatSheet.company_intel_signals.map((signal, i) => {
                      const icons = [Lightbulb, Target, Briefcase, Users];
                      const Icon = icons[i % icons.length];
                      return (
                        <div key={i} className="bg-elevated rounded-xl p-4 border border-border">
                          <Icon size={20} className="text-accent mb-2" />
                          <p className="text-sm text-text-primary">{signal}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
