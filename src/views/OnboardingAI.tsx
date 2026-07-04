import { useState, useCallback } from 'react';
import {
  Upload,
  Sparkles,
  Loader2,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Button } from '../components/ui/Button';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { parseCV, reformatBullet } from '../lib/claudeApi';
import { extractTextFromFile } from '../lib/fileParser';
import { SAMPLE_VAULT } from '../lib/sampleData';
import { MasterVault } from '../types/vault';

type OnboardingPhase = 'welcome' | 'import' | 'validate' | 'enrich' | 'confirm';

interface ValidationSuggestion {
  id: string;
  type: 'metric' | 'summary' | 'skill' | 'info';
  title: string;
  description: string;
  suggestion: string;
  accepted: boolean;
}

export function OnboardingAI() {
  const { setVault, user } = useAppStore();
  const { addToast } = useToastStore();
  const [phase, setPhase] = useState<OnboardingPhase>('welcome');
  const [draftVault, setDraftVault] = useState<MasterVault | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [suggestions, setSuggestions] = useState<ValidationSuggestion[]>([]);
  const [suggestionsApplied, setSuggestionsApplied] = useState<Set<string>>(new Set());

  const calculateHealth = useCallback((vault: MasterVault | null) => {
    if (!vault) return 0;
    const personal = Object.values(vault.personal).filter((v) => v && v.length > 0).length;
    const summary = vault.executiveSummary ? 1 : 0;
    const experience = vault.experience.length > 0 ? 1 : 0;
    const skills = Object.values(vault.coreSkills)
      .flat()
      .filter((v) => Array.isArray(v) && v.length > 0).length;
    const education = vault.education.length > 0 ? 1 : 0;
    const total = personal + summary + experience + skills + education;
    const maxPossible = 8 + 1 + 1 + 4 + 1;
    return Math.round((total / maxPossible) * 100);
  }, []);

  const calculateImpactDepth = useCallback((vault: MasterVault | null) => {
    if (!vault) return 0;
    const allBullets = vault.experience.flatMap((e) => e.bullets);
    const withXYZ = allBullets.filter((b) => b.xyzFormatted && b.xyzFormatted.length > 0).length;
    return allBullets.length > 0 ? Math.round((withXYZ / allBullets.length) * 100) : 0;
  }, []);

  const handleFileUpload = useCallback(async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      alert('File too large — try a smaller version of your CV (max 5MB)');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('');

    try {
      setLoadingMessage('Reading document...');
      const rawText = await extractTextFromFile(file);

      setLoadingMessage('Claude is analyzing your CV...');
      const result = await parseCV(rawText);

      setDraftVault(result.vault);

      // Generate suggestions from flagged bullets
      const newSuggestions: ValidationSuggestion[] = [];
      result.flaggedBulletsForMetrics.forEach((bulletId, idx) => {
        newSuggestions.push({
          id: bulletId,
          type: 'metric',
          title: `Bullet ${idx + 1} needs metrics`,
          description: 'This achievement lacks quantifiable impact',
          suggestion: 'Add specific numbers, percentages, or user counts',
          accepted: false,
        });
      });

      // Add generic suggestions
      if (!result.vault.executiveSummary) {
        newSuggestions.push({
          id: 'summary',
          type: 'summary',
          title: 'Executive summary missing',
          description: 'A brief 2-3 sentence summary helps recruiters quickly understand your value',
          suggestion: 'Click to generate AI summary',
          accepted: false,
        });
      }

      setSuggestions(newSuggestions);
      setPhase('validate');
    } catch (err) {
      setIsLoading(false);
      const msg = err instanceof Error ? err.message : 'Could not parse this file';
      alert(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDemoData = useCallback(() => {
    setDraftVault(SAMPLE_VAULT);
    setSuggestions([
      {
        id: 'demo-1',
        type: 'metric',
        title: 'Strengthen impact statements',
        description: 'Some achievements could use more specific metrics',
        suggestion: 'Review and enhance with measurable outcomes',
        accepted: false,
      },
      {
        id: 'summary',
        type: 'summary',
        title: 'Add executive summary',
        description: 'Help recruiters understand your career in 30 seconds',
        suggestion: 'Generate from your experience',
        accepted: false,
      },
    ]);
    setPhase('validate');
  }, []);

  const acceptSuggestion = (suggestionId: string) => {
    setSuggestionsApplied((prev) => new Set([...prev, suggestionId]));
  };

  const handleCompleteValidation = () => {
    if (draftVault) {
      setPhase('enrich');
    }
  };

  const handleCompleteEnrich = () => {
    if (draftVault) {
      setPhase('confirm');
    }
  };

  const handleActivateVault = () => {
    if (draftVault) {
      setVault(draftVault);
      addToast('🎉 Vault activated successfully! Ready to tailor resumes.', 'success');
    }
  };

  if (phase === 'welcome') {
    return (
      <div className="min-h-screen bg-base flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-2xl w-full">
          <button
            onClick={() => window.history.back()}
            className="text-accent hover:text-accent-light text-sm mb-8 transition-colors"
          >
            ← Back
          </button>
          <div className="text-center">
            <div className="mb-12">
              <h1 className="text-4xl font-bold text-text-primary mb-4">
                Welcome to Your Master Vault, {user?.fullName.split(' ')[0]}!
              </h1>
              <p className="text-xl text-text-secondary mb-8">
                Let's build your AI-powered professional database in 4 smart steps
              </p>
            </div>

          {/* Process Overview */}
          <div className="bg-surface rounded-2xl border border-border p-8 mb-8">
            <div className="grid grid-cols-4 gap-4 mb-8">
              {[
                { num: '1', title: 'Import', icon: '📄', desc: 'Upload your CV' },
                { num: '2', title: 'Validate', icon: '✓', desc: 'Claude reviews' },
                { num: '3', title: 'Enrich', icon: '✨', desc: 'Optimize profile' },
                { num: '4', title: 'Confirm', icon: '🎯', desc: 'Activate vault' },
              ].map((step) => (
                <div key={step.num} className="text-center">
                  <div className="text-4xl mb-2">{step.icon}</div>
                  <p className="font-semibold text-text-primary mb-1">{step.title}</p>
                  <p className="text-xs text-text-secondary">{step.desc}</p>
                </div>
              ))}
            </div>

            <div className="space-y-3 text-left text-sm text-text-secondary mb-6">
              <p className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                Claude analyzes and extracts structured data from your CV
              </p>
              <p className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                Get AI suggestions to strengthen your profile
              </p>
              <p className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                Enrich with career insights and skill recommendations
              </p>
              <p className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                Review and activate your complete vault
              </p>
            </div>
          </div>

          <Button size="lg" onClick={() => setPhase('import')} className="w-full">
            Start Building Vault
            <ArrowRight size={18} />
          </Button>
            </div>
        </div>
      </div>
    );
  }

  if (phase === 'import') {
    return (
      <div className="min-h-screen bg-base flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-2xl w-full">
          <button
            onClick={() => setPhase('welcome')}
            className="text-accent hover:text-accent-light text-sm mb-4 transition-colors"
          >
            ← Back
          </button>
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-text-primary mb-2">Step 1: Import Your CV</h2>
            <p className="text-text-secondary">Upload your resume for Claude to analyze</p>
          </div>

          {!isLoading && !draftVault && (
            <div className="bg-surface rounded-2xl border border-border p-12">
              <div
                className="border-2 border-dashed border-border rounded-xl p-12 mb-6 cursor-pointer transition-all hover:border-accent hover:bg-accent/5"
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <Upload className="w-16 h-16 text-text-secondary mx-auto mb-4" />
                <p className="text-text-primary text-lg font-medium mb-2">
                  Drag your CV here, or click to browse
                </p>
                <p className="text-text-secondary text-sm">Supports .pdf and .docx files</p>
              </div>
              <input
                id="file-input"
                type="file"
                accept=".pdf,.docx"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />
              <button
                onClick={handleDemoData}
                className="w-full py-3 text-accent hover:text-accent-light text-center transition-colors"
              >
                Or try with demo data →
              </button>
            </div>
          )}

          {isLoading && (
            <div className="bg-surface rounded-2xl border border-border p-12 text-center">
              <Loader2 className="w-12 h-12 text-accent mx-auto mb-4 animate-spin" />
              <p className="text-text-primary font-medium mb-2">Claude is analyzing your CV</p>
              <p className="text-text-secondary text-sm">{loadingMessage}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'validate' && draftVault) {
    const health = calculateHealth(draftVault);
    const impact = calculateImpactDepth(draftVault);
    const appliedCount = suggestionsApplied.size;
    const totalCount = suggestions.length;

    return (
      <div className="min-h-screen bg-base flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-3xl w-full">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-text-primary mb-2">
              Step 2: Claude's Assessment & Suggestions
            </h2>
            <p className="text-text-secondary">Review AI recommendations to strengthen your vault</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-8 mb-6">
            {/* Health Metrics */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-text-primary mb-6">Your Vault Health</h3>
              <div className="flex justify-center gap-16">
                <ScoreGauge value={health} label="Completeness" />
                <ScoreGauge value={impact} label="Impact Depth" />
              </div>
            </div>

            <div className="border-t border-border pt-8">
              {/* Suggestions */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-accent" />
                    Claude's Suggestions
                  </h3>
                  <span className="text-sm text-text-secondary">
                    {appliedCount} of {totalCount} reviewed
                  </span>
                </div>

                {suggestions.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 text-success mx-auto mb-4" />
                    <p className="text-success font-medium">Your profile looks great! ✓</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {suggestions.map((sugg) => (
                      <div
                        key={sugg.id}
                        className={`rounded-xl border p-4 transition-all ${
                          suggestionsApplied.has(sugg.id)
                            ? 'bg-success/10 border-success/30'
                            : 'bg-elevated border-border hover:border-accent/50'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-start gap-3 flex-1">
                            <div
                              className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                                suggestionsApplied.has(sugg.id)
                                  ? 'bg-success'
                                  : sugg.type === 'metric'
                                  ? 'bg-warning'
                                  : 'bg-info'
                              }`}
                            />
                            <div>
                              <h4 className="font-semibold text-text-primary">{sugg.title}</h4>
                              <p className="text-sm text-text-secondary mt-1">{sugg.description}</p>
                              <p className="text-sm text-accent mt-2">💡 {sugg.suggestion}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => acceptSuggestion(sugg.id)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex-shrink-0 ${
                              suggestionsApplied.has(sugg.id)
                                ? 'bg-success/20 text-success'
                                : 'bg-accent/10 text-accent hover:bg-accent hover:text-white'
                            }`}
                          >
                            {suggestionsApplied.has(sugg.id) ? '✓ Done' : 'Review'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="ghost"
              onClick={() => setPhase('welcome')}
              className="flex-1"
            >
              ← Back
            </Button>
            <Button onClick={handleCompleteValidation} className="flex-1">
              Continue to Enrichment
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'enrich' && draftVault) {
    return (
      <div className="min-h-screen bg-base flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-3xl w-full">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-text-primary mb-2">
              Step 3: Enrich Your Profile
            </h2>
            <p className="text-text-secondary">Let Claude help you optimize your career profile</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-8 mb-6">
            <div className="space-y-6">
              {/* Current Stats */}
              <div>
                <h3 className="text-lg font-semibold text-text-primary mb-4">Your Current Profile</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-elevated rounded-xl p-4">
                    <p className="text-sm text-text-secondary mb-1">Experience</p>
                    <p className="text-2xl font-bold text-text-primary">
                      {draftVault.experience.length}
                    </p>
                    <p className="text-xs text-text-secondary">roles</p>
                  </div>
                  <div className="bg-elevated rounded-xl p-4">
                    <p className="text-sm text-text-secondary mb-1">Skills</p>
                    <p className="text-2xl font-bold text-text-primary">
                      {draftVault.coreSkills.technical.length +
                        draftVault.coreSkills.tools.length}
                    </p>
                    <p className="text-xs text-text-secondary">identified</p>
                  </div>
                  <div className="bg-elevated rounded-xl p-4">
                    <p className="text-sm text-text-secondary mb-1">Education</p>
                    <p className="text-2xl font-bold text-text-primary">
                      {draftVault.education.length}
                    </p>
                    <p className="text-xs text-text-secondary">degrees</p>
                  </div>
                  <div className="bg-elevated rounded-xl p-4">
                    <p className="text-sm text-text-secondary mb-1">Projects</p>
                    <p className="text-2xl font-bold text-text-primary">
                      {draftVault.projects.length}
                    </p>
                    <p className="text-xs text-text-secondary">listed</p>
                  </div>
                </div>
              </div>

              {/* Enrichment Tips */}
              <div className="bg-accent/10 border border-accent/20 rounded-xl p-6">
                <h4 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  Claude's Enrichment Tips
                </h4>
                <ul className="space-y-3 text-sm text-text-secondary">
                  <li className="flex gap-2">
                    <span className="text-accent">→</span>
                    <span>
                      Add target roles and industries to help tailor resumes for specific positions
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-accent">→</span>
                    <span>
                      Review and expand skills sections — include tools, methodologies, and soft skills
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-accent">→</span>
                    <span>
                      Add an executive summary to help recruiters understand your value in 30 seconds
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-accent">→</span>
                    <span>
                      Set your seniority level and work preferences for better job matching
                    </span>
                  </li>
                </ul>
              </div>

              <p className="text-sm text-text-secondary text-center">
                You can edit all of these details in the full builder after activation.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="ghost"
              onClick={() => setPhase('validate')}
              className="flex-1"
            >
              ← Back
            </Button>
            <Button onClick={handleCompleteEnrich} className="flex-1">
              Review & Confirm
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'confirm' && draftVault) {
    const health = calculateHealth(draftVault);
    const impact = calculateImpactDepth(draftVault);

    return (
      <div className="min-h-screen bg-base flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-3xl w-full">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-text-primary mb-2">
              Step 4: Activate Your Vault
            </h2>
            <p className="text-text-secondary">Your Master Vault is ready to go!</p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-8 mb-6">
            {/* Final Health Check */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-text-primary mb-6">Final Vault Health</h3>
              <div className="flex justify-center gap-16">
                <ScoreGauge value={health} label="Completeness" />
                <ScoreGauge value={impact} label="Impact Depth" />
              </div>
            </div>

            <div className="border-t border-border pt-8">
              {/* Summary */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-elevated rounded-lg">
                  <span className="text-text-secondary">Personal Information</span>
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <div className="flex items-center justify-between p-4 bg-elevated rounded-lg">
                  <span className="text-text-secondary">
                    Experience ({draftVault.experience.length} roles)
                  </span>
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <div className="flex items-center justify-between p-4 bg-elevated rounded-lg">
                  <span className="text-text-secondary">
                    Skills & Certifications ({draftVault.coreSkills.technical.length} skills)
                  </span>
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <div className="flex items-center justify-between p-4 bg-elevated rounded-lg">
                  <span className="text-text-secondary">
                    Education & Projects ({draftVault.projects.length} items)
                  </span>
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
              </div>
            </div>

            {/* AI Insight */}
            <div className="mt-8 p-6 bg-accent/10 border border-accent/20 rounded-xl">
              <p className="text-sm text-text-secondary mb-2">🤖 Claude's Insight:</p>
              <p className="text-text-primary">
                Your vault is {health >= 80 ? 'excellently' : 'well'} structured with solid
                foundations. You're ready to generate tailored resumes for specific job
                opportunities. The next step is uploading job postings to see how well you match
                and identify areas for growth.
              </p>
            </div>
          </div>

          <Button
            onClick={handleActivateVault}
            className="w-full"
            size="lg"
          >
            Activate Vault & Start Tailoring Resumes
            <ArrowRight size={18} />
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
