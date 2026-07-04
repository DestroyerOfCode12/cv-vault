import { useState } from 'react';
import {
  Link,
  Clipboard,
  ChevronRight,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Button } from '../components/ui/Button';
import { ResumePreview } from '../components/builder/ResumePreview';
import { analyseJob, tailorResume } from '../lib/claudeApi';

export function Builder() {
  const {
    vault,
    jobDescription,
    jobUrl,
    atsPersona,
    tailoredResume,
    isGenerating,
    generatingStep,
    setJobDescription,
    setJobUrl,
    setAtsPersona,
    setJobAnalysis,
    setTailoredResume,
    setIsGenerating,
    setGeneratingStep,
    setActiveView,
  } = useAppStore();

  const [jobTab, setJobTab] = useState<'url' | 'paste'>('paste');
  const [fetchFailed, setFetchFailed] = useState(false);
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);

  const fetchJobFromURL = async () => {
    if (!jobUrl) return;
    setIsFetchingUrl(true);
    setFetchFailed(false);
    try {
      const response = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(jobUrl)}`);
      const data = await response.json();
      const parser = new DOMParser();
      const doc = parser.parseFromString(data.contents, 'text/html');
      doc.querySelectorAll('script, style, nav, header, footer').forEach((el) => el.remove());
      const text = doc.body?.innerText ?? doc.body?.textContent ?? '';
      setJobDescription(text.substring(0, 6000));
      setJobTab('paste');
    } catch {
      setFetchFailed(true);
      setJobTab('paste');
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const runTailoringPipeline = async () => {
    if (!vault || !jobDescription) return;

    setIsGenerating(true);
    try {
      setGeneratingStep('analysing');
      const jobAnalysis = await analyseJob(jobDescription);
      setJobAnalysis(jobAnalysis);

      setGeneratingStep('mapping');
      const tailored = await tailorResume(vault, jobAnalysis, atsPersona);
      setTailoredResume(tailored);

      setGeneratingStep('scoring');
      await new Promise((r) => setTimeout(r, 500));

      setActiveView('outputs');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Generation failed — please try again';
      alert(msg);
    } finally {
      setIsGenerating(false);
      setGeneratingStep('');
    }
  };

  const pipelineSteps = [
    { key: 'analysing', label: 'Analysing job requirements...' },
    { key: 'mapping', label: 'Mapping your experience...' },
    { key: 'scoring', label: 'Scoring output...' },
  ];

  const personaOptions: { key: typeof atsPersona; label: string; desc: string }[] = [
    { key: 'universal', label: 'Universal Safe', desc: 'Balanced for unknown ATS systems' },
    { key: 'legacy', label: 'Legacy Systems', desc: 'Max keyword density (Taleo, SAP, SF)' },
    { key: 'modern', label: 'Modern Agile', desc: 'Visual hierarchy (Greenhouse, Lever)' },
  ];

  return (
    <div className="flex h-full">
      {/* Left Panel */}
      <div className="w-[420px] flex-shrink-0 border-r border-border overflow-auto p-6 space-y-6">
        <h2 className="text-xl font-bold text-text-primary">Resume Builder</h2>

        {/* Job Source */}
        <div>
          <h3 className="text-sm font-semibold text-text-secondary mb-3">Job Source</h3>
          <div className="flex border border-border rounded-lg overflow-hidden mb-3">
            <button
              className={`flex-1 px-3 py-2 text-sm transition-smooth ${jobTab === 'url' ? 'bg-accent text-white' : 'bg-elevated text-text-secondary'}`}
              onClick={() => setJobTab('url')}
            >
              <Link size={14} className="inline mr-1" /> URL
            </button>
            <button
              className={`flex-1 px-3 py-2 text-sm transition-smooth ${jobTab === 'paste' ? 'bg-accent text-white' : 'bg-elevated text-text-secondary'}`}
              onClick={() => setJobTab('paste')}
            >
              <Clipboard size={14} className="inline mr-1" /> Paste
            </button>
          </div>

          {jobTab === 'url' && (
            <div className="flex gap-2">
              <input
                type="url"
                className="flex-1 bg-elevated border border-border rounded-xl px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary"
                placeholder="https://company.com/jobs/123..."
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
              />
              <Button size="sm" onClick={fetchJobFromURL} disabled={isFetchingUrl || !jobUrl}>
                {isFetchingUrl ? <Loader2 className="animate-spin" size={16} /> : 'Fetch'}
              </Button>
            </div>
          )}

          {jobTab === 'paste' && (
            <>
              {fetchFailed && (
                <div className="flex items-center gap-2 mb-2 px-3 py-2 bg-warning/10 border border-warning/30 rounded-lg text-sm text-warning">
                  <AlertTriangle size={16} />
                  URL could not be fetched — paste the job description below.
                </div>
              )}
              <textarea
                className="w-full bg-elevated border border-border rounded-xl p-3 text-text-primary placeholder:text-text-secondary resize-none"
                rows={12}
                placeholder="Paste the full job description here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
              <div className="flex justify-between mt-1">
                <span className="text-xs text-text-secondary">{jobDescription.split(/\s+/).filter(Boolean).length} words</span>
                <span className="text-xs text-text-secondary">{jobDescription.length} chars</span>
              </div>
            </>
          )}
        </div>

        {/* ATS Persona */}
        <div>
          <h3 className="text-sm font-semibold text-text-secondary mb-3">ATS Persona</h3>
          <div className="space-y-2">
            {personaOptions.map((opt) => (
              <button
                key={opt.key}
                className={`w-full text-left px-4 py-3 rounded-xl border transition-smooth ${
                  atsPersona === opt.key
                    ? 'border-accent bg-accent/10'
                    : 'border-border bg-elevated hover:bg-surface'
                }`}
                onClick={() => setAtsPersona(opt.key)}
              >
                <div className="text-sm font-medium text-text-primary">{opt.label}</div>
                <div className="text-xs text-text-secondary">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Generate Button */}
        <div>
          <Button
            className="w-full"
            size="lg"
            onClick={runTailoringPipeline}
            disabled={!jobDescription.trim() || !vault || isGenerating}
          >
            {isGenerating ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Generating...
              </>
            ) : (
              <>
                Tailor My Resume
                <ChevronRight size={18} />
              </>
            )}
          </Button>

          {/* Pipeline Progress */}
          {isGenerating && (
            <div className="mt-4 space-y-2">
              {pipelineSteps.map((step) => {
                const isActive = generatingStep === step.key;
                const isDone = pipelineSteps.findIndex((s) => s.key === generatingStep) > pipelineSteps.findIndex((s) => s.key === step.key);
                return (
                  <div key={step.key} className="flex items-center gap-2 text-sm">
                    <div className={`w-2 h-2 rounded-full ${isDone ? 'bg-success' : isActive ? 'bg-accent animate-pulse' : 'bg-border'}`} />
                    <span className={isDone ? 'text-success' : isActive ? 'text-accent' : 'text-text-secondary'}>
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel — Preview */}
      <ResumePreview
        tailoredResume={tailoredResume}
        vault={vault}
        atsPersona={atsPersona}
      />
    </div>
  );
}
