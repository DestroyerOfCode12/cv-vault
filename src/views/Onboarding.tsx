import { useState, useCallback } from 'react';
import {
  Upload,
  FileText,
  Layers,
  Network,
  CheckCircle,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Pencil,
  Sparkles,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Button } from '../components/ui/Button';
import { TagInput } from '../components/ui/TagInput';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { parseCV, reformatBullet } from '../lib/claudeApi';
import { extractTextFromFile } from '../lib/fileParser';
import { SAMPLE_VAULT } from '../lib/sampleData';
import { MasterVault, VaultBullet } from '../types/vault';

type Step = 'import' | 'validate' | 'enrich' | 'confirm';

export function Onboarding() {
  const { setVault } = useAppStore();
  const [currentStep, setCurrentStep] = useState<Step>('import');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [parseProgress, setParseProgress] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [parseComplete, setParseComplete] = useState(false);
  const [flaggedBullets, setFlaggedBullets] = useState<string[]>([]);
  const [bulletReformContext, setBulletReformContext] = useState<Record<string, string>>({});
  const [reformattedBullets, setReformattedBullets] = useState<Record<string, string>>({});
  const [isReformatting, setIsReformatting] = useState<string | null>(null);
  const [draftVault, setDraftVault] = useState<MasterVault | null>(null);

  const steps: { key: Step; label: string }[] = [
    { key: 'import', label: 'Import' },
    { key: 'validate', label: 'Validate' },
    { key: 'enrich', label: 'Enrich' },
    { key: 'confirm', label: 'Confirm' },
  ];

  const handleFileUpload = useCallback(async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      alert('File too large — try a smaller version of your CV (max 5MB)');
      return;
    }

    setUploadedFile(file);
    setIsParsing(true);
    setParseProgress([]);
    setParseComplete(false);

    try {
      // Step 1: Read file
      setParseProgress((prev) => [...prev, 'Reading document...']);
      const rawText = await extractTextFromFile(file);

      // Step 2: Extract with AI
      setParseProgress((prev) => [...prev, 'Mapping with AI...']);
      const result = await parseCV(rawText);

      // Step 3: Validate
      setParseProgress((prev) => [...prev, 'Validating completeness...']);
      await new Promise((r) => setTimeout(r, 400));

      setDraftVault(result.vault);
      setFlaggedBullets(result.flaggedBulletsForMetrics);
      setIsParsing(false);
      setParseComplete(true);
    } catch (err) {
      setIsParsing(false);
      const msg = err instanceof Error ? err.message : 'Could not parse this file';
      alert(msg);
    }
  }, []);

  const handleDemoData = useCallback(() => {
    setDraftVault(SAMPLE_VAULT);
    setFlaggedBullets(['b_1_2', 'b_2_1']);
    setCurrentStep('validate');
  }, []);

  const handleReformat = async (bulletId: string, raw: string) => {
    const context = bulletReformContext[bulletId] || '';
    setIsReformatting(bulletId);
    const result = await reformatBullet(raw, context);
    setReformattedBullets((prev) => ({ ...prev, [bulletId]: result }));
    setIsReformatting(null);
  };

  const calculateATSReadiness = (vault: MasterVault | null) => {
    if (!vault) return 0;
    const personal = Object.values(vault.personal).filter((v) => v && v.length > 0).length;
    const summary = vault.executiveSummary ? 1 : 0;
    const skills = Object.values(vault.coreSkills).flat().filter((v) => Array.isArray(v) && v.length > 0).length;
    const experience = vault.experience.length > 0 ? 1 : 0;
    const education = vault.education.length > 0 ? 1 : 0;
    const projects = vault.projects.length > 0 ? 1 : 0;
    const total = personal + summary + skills + experience + education + projects;
    const maxPossible = 8 + 1 + 4 + 1 + 1 + 1;
    return Math.round((total / maxPossible) * 100);
  };

  const calculateImpactDepth = (vault: MasterVault | null) => {
    if (!vault) return 0;
    const allBullets = vault.experience.flatMap((e) => e.bullets);
    const withXYZ = allBullets.filter((b) => b.xyzFormatted && b.xyzFormatted.length > 0).length;
    return allBullets.length > 0 ? Math.round((withXYZ / allBullets.length) * 100) : 0;
  };

  const getFlaggedBullet = (id: string): VaultBullet | null => {
    if (!draftVault) return null;
    for (const exp of draftVault.experience) {
      const bullet = exp.bullets.find((b) => b.id === id);
      if (bullet) return bullet;
    }
    return null;
  };

  const acceptReformattedBullet = (bulletId: string) => {
    if (!draftVault) return;
    const newBullet = reformattedBullets[bulletId];
    if (!newBullet) return;

    const updatedExperience = draftVault.experience.map((exp) => ({
      ...exp,
      bullets: exp.bullets.map((b) =>
        b.id === bulletId ? { ...b, xyzFormatted: newBullet } : b
      ),
    }));

    const updated = { ...draftVault, experience: updatedExperience };
    setDraftVault(updated);
    setFlaggedBullets((prev) => prev.filter((id) => id !== bulletId));
    setReformattedBullets((prev) => {
      const copy = { ...prev };
      delete copy[bulletId];
      return copy;
    });
    setBulletReformContext((prev) => {
      const copy = { ...prev };
      delete copy[bulletId];
      return copy;
    });
  };

  const handleActivateVault = () => {
    if (draftVault) {
      setVault(draftVault);
    }
  };

  return (
    <div className="min-h-screen bg-base flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-[680px]">
        {/* Step Progress Bar */}
        <div className="flex items-center justify-center mb-12">
          {steps.map((step, i) => (
            <div key={step.key} className="flex items-center">
              <div
                className={`flex flex-col items-center ${
                  currentStep === step.key
                    ? 'text-accent'
                    : steps.findIndex((s) => s.key === currentStep) > i
                    ? 'text-success'
                    : 'text-text-secondary'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                    currentStep === step.key
                      ? 'border-accent bg-accent/10'
                      : steps.findIndex((s) => s.key === currentStep) > i
                      ? 'border-success bg-success/10'
                      : 'border-border bg-surface'
                  }`}
                >
                  {steps.findIndex((s) => s.key === currentStep) > i ? (
                    <CheckCircle size={16} />
                  ) : (
                    <span className="text-sm font-medium">{i + 1}</span>
                  )}
                </div>
                <span className="text-xs mt-2">{step.label}</span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`w-16 h-0.5 mx-2 ${
                    steps.findIndex((s) => s.key === currentStep) > i
                      ? 'bg-success'
                      : 'bg-border'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="bg-surface rounded-2xl border border-border p-8">
          {currentStep === 'import' && (
            <ImportStep
              uploadedFile={uploadedFile}
              isParsing={isParsing}
              parseProgress={parseProgress}
              parseComplete={parseComplete}
              onFileUpload={handleFileUpload}
              onDemoData={handleDemoData}
              onNext={() => setCurrentStep('validate')}
              draftVault={draftVault}
            />
          )}

          {currentStep === 'validate' && (
            <ValidateStep
              draftVault={draftVault}
              flaggedBullets={flaggedBullets}
              bulletReformContext={bulletReformContext}
              setBulletReformContext={setBulletReformContext}
              reformattedBullets={reformattedBullets}
              isReformatting={isReformatting}
              getFlaggedBullet={getFlaggedBullet}
              handleReformat={handleReformat}
              acceptReformattedBullet={acceptReformattedBullet}
              calculateATSReadiness={calculateATSReadiness}
              calculateImpactDepth={calculateImpactDepth}
              onNext={() => setCurrentStep('enrich')}
            />
          )}

          {currentStep === 'enrich' && (
            <EnrichStep
              draftVault={draftVault}
              setDraftVault={setDraftVault}
              onNext={() => setCurrentStep('confirm')}
            />
          )}

          {currentStep === 'confirm' && (
            <ConfirmStep
              draftVault={draftVault}
              calculateATSReadiness={calculateATSReadiness}
              calculateImpactDepth={calculateImpactDepth}
              onActivate={handleActivateVault}
              onEditStep={(step) => setCurrentStep(step)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Import Step Component
function ImportStep({
  uploadedFile,
  isParsing,
  parseProgress,
  parseComplete,
  onFileUpload,
  onDemoData,
  onNext,
  draftVault,
}: {
  uploadedFile: File | null;
  isParsing: boolean;
  parseProgress: string[];
  parseComplete: boolean;
  onFileUpload: (file: File) => void;
  onDemoData: () => void;
  onNext: () => void;
  draftVault: MasterVault | null;
}) {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) onFileUpload(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileUpload(file);
  };

  const progressIcons = [FileText, Layers, Network, CheckCircle];

  return (
    <div className="text-center">
      <h1 className="text-3xl font-bold text-text-primary mb-2">Build Your Master Vault</h1>
      <p className="text-text-secondary mb-8">Your AI-powered professional database.</p>

      {!uploadedFile && !isParsing && !parseComplete && (
        <>
          <div
            className="border-2 border-dashed border-border rounded-xl p-12 mb-6 cursor-pointer transition-smooth hover:border-accent hover:bg-accent/5"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <Upload className="w-12 h-12 text-text-secondary mx-auto mb-4" />
            <p className="text-text-primary mb-2">Drag your CV here, or click to browse</p>
            <p className="text-text-secondary text-sm">Supports .pdf and .docx</p>
          </div>
          <input
            id="file-input"
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={handleFileSelect}
          />
          <button
            onClick={onDemoData}
            className="text-accent hover:text-accent-light text-sm transition-smooth"
          >
            Skip with demo data →
          </button>
        </>
      )}

      {isParsing && (
        <div className="py-8">
          <div className="flex items-center justify-center gap-3 mb-6">
            <span className="px-4 py-2 bg-elevated rounded-lg text-text-secondary">
              {uploadedFile?.name}
            </span>
            <span className="text-text-secondary text-sm">
              {(uploadedFile?.size && (uploadedFile.size / 1024).toFixed(1) + ' KB') || ''}
            </span>
          </div>
          <div className="space-y-3 max-w-sm mx-auto">
            {parseProgress.map((step, i) => {
              const Icon = progressIcons[i];
              return (
                <div key={i} className="flex items-center gap-3 text-text-primary">
                  <Icon
                    size={18}
                    className={
                      i === parseProgress.length - 1 ? 'animate-spin text-accent' : 'text-success'
                    }
                  />
                  <span>{step}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {parseComplete && draftVault && (
        <div className="py-8">
          <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
          <h2 className="text-xl font-bold text-text-primary mb-4">Parse Complete</h2>
          <p className="text-text-secondary mb-6">
            {draftVault.experience.length} roles extracted · {draftVault.coreSkills.technical.length}{' '}
            skills identified · {draftVault.projects.length} projects found
          </p>
          <Button onClick={onNext}>
            Next: Validate completeness
            <ChevronRight size={16} />
          </Button>
        </div>
      )}
    </div>
  );
}

// Validate Step Component
function ValidateStep({
  draftVault,
  flaggedBullets,
  bulletReformContext,
  setBulletReformContext,
  reformattedBullets,
  isReformatting,
  getFlaggedBullet,
  handleReformat,
  acceptReformattedBullet,
  calculateATSReadiness,
  calculateImpactDepth,
  onNext,
}: {
  draftVault: MasterVault | null;
  flaggedBullets: string[];
  bulletReformContext: Record<string, string>;
  setBulletReformContext: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  reformattedBullets: Record<string, string>;
  isReformatting: string | null;
  getFlaggedBullet: (id: string) => VaultBullet | null;
  handleReformat: (bulletId: string, raw: string) => void;
  acceptReformattedBullet: (bulletId: string) => void;
  calculateATSReadiness: (vault: MasterVault | null) => number;
  calculateImpactDepth: (vault: MasterVault | null) => number;
  onNext: () => void;
}) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-text-primary mb-2">Validate & Enrich</h2>
      <p className="text-text-secondary mb-6">
        Review your vault health and enrich flagged bullets.
      </p>

      {/* Score Gauges */}
      <div className="flex justify-center gap-12 mb-8">
        <ScoreGauge value={calculateATSReadiness(draftVault)} label="ATS Readiness" />
        <ScoreGauge value={calculateImpactDepth(draftVault)} label="Impact Depth" />
      </div>

      {/* Metric Interview Cards */}
      {flaggedBullets.length > 0 ? (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
            <AlertTriangle className="text-warning" size={20} />
            Bullets Needing Metrics
          </h3>
          <p className="text-text-secondary text-sm mb-4">
            These bullets lack measurable impact. Add context to strengthen them.
          </p>
          {flaggedBullets.map((bulletId) => {
            const bullet = getFlaggedBullet(bulletId);
            if (!bullet) return null;
            return (
              <div key={bulletId} className="bg-elevated rounded-xl p-5 border border-border">
                <div className="border-l-4 border-warning pl-4 mb-4">
                  <p className="text-text-primary">{bullet.raw}</p>
                </div>
                <textarea
                  className="w-full bg-surface border border-border rounded-xl p-3 text-text-primary placeholder:text-text-secondary resize-none"
                  rows={2}
                  placeholder="e.g. saved 2 weeks per quarter, supported 3,000 users, reduced errors by 40%"
                  value={bulletReformContext[bulletId] || ''}
                  onChange={(e) =>
                    setBulletReformContext((prev) => ({ ...prev, [bulletId]: e.target.value }))
                  }
                />
                <div className="flex justify-between items-center mt-3">
                  <Button
                    variant="secondary"
                    onClick={() => handleReformat(bulletId, bullet.raw)}
                    disabled={isReformatting === bulletId}
                  >
                    {isReformatting === bulletId ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <Sparkles size={16} />
                    )}
                    Reformat with AI
                  </Button>
                </div>
                {reformattedBullets[bulletId] && (
                  <div className="mt-4 bg-success/10 border border-success/30 rounded-xl p-4">
                    <p className="text-text-primary">{reformattedBullets[bulletId]}</p>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" onClick={() => acceptReformattedBullet(bulletId)}>
                        Accept
                      </Button>
                      <Button size="sm" variant="ghost">
                        Edit manually
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <div className="flex justify-end mt-6">
            <Button onClick={onNext}>
              Continue to Enrich
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <CheckCircle className="w-12 h-12 text-success mx-auto mb-4" />
          <p className="text-success text-lg font-medium">Your bullets are well-structured ✓</p>
        </div>
      )}
    </div>
  );
}

// Enrich Step Component
function EnrichStep({
  draftVault,
  setDraftVault,
  onNext,
}: {
  draftVault: MasterVault | null;
  setDraftVault: React.Dispatch<React.SetStateAction<MasterVault | null>>;
  onNext: () => void;
}) {
  const [openSections, setOpenSections] = useState<string[]>(['meta', 'skills', 'projects']);

  const toggleSection = (section: string) => {
    setOpenSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    );
  };

  if (!draftVault) return null;

  const updateMeta = (key: keyof MasterVault['metaProfile'], value: string | string[]) => {
    setDraftVault((prev) =>
      prev
        ? {
            ...prev,
            metaProfile: { ...prev.metaProfile, [key]: value },
          }
        : null
    );
  };

  const updateSkills = (
    key: keyof MasterVault['coreSkills'],
    value: string[]
  ) => {
    setDraftVault((prev) =>
      prev
        ? {
            ...prev,
            coreSkills: { ...prev.coreSkills, [key]: value },
          }
        : null
    );
  };

  const addProject = () => {
    const newProject = {
      id: `proj_${Date.now()}`,
      title: 'New Project',
      description: '',
      outcomes: [],
      techStack: [],
      year: new Date().getFullYear().toString(),
    };
    setDraftVault((prev) =>
      prev
        ? {
            ...prev,
            projects: [...prev.projects, newProject],
          }
        : null
    );
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-text-primary mb-2">Profile Enrichment</h2>
      <p className="text-text-secondary mb-6">Refine your career profile and skills.</p>

      {/* Meta Profile Section */}
      <div className="border border-border rounded-xl mb-4">
        <button
          className="w-full flex items-center justify-between p-4 text-left"
          onClick={() => toggleSection('meta')}
        >
          <span className="text-lg font-semibold text-text-primary">A — Career Meta Profile</span>
          {openSections.includes('meta') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        {openSections.includes('meta') && (
          <div className="p-4 pt-0 space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-2">Target Roles</label>
              <TagInput
                tags={draftVault.metaProfile.targetRoles}
                onChange={(tags) => updateMeta('targetRoles', tags)}
                placeholder="Add target role..."
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Target Industries</label>
              <TagInput
                tags={draftVault.metaProfile.targetIndustries}
                onChange={(tags) => updateMeta('targetIndustries', tags)}
                placeholder="Add target industry..."
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Seniority Level</label>
              <div className="flex flex-wrap gap-2">
                {['Graduate', 'Mid-Level', 'Senior', 'Principal', 'Executive'].map((level) => (
                  <button
                    key={level}
                    className={`px-4 py-2 rounded-lg text-sm transition-smooth ${
                      draftVault.metaProfile.seniorityLevel === level
                        ? 'bg-accent text-white'
                        : 'bg-elevated text-text-secondary hover:bg-border'
                    }`}
                    onClick={() => updateMeta('seniorityLevel', level)}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Work Preference</label>
              <div className="flex gap-2">
                {['Remote', 'Hybrid', 'On-Site'].map((pref) => (
                  <button
                    key={pref}
                    className={`px-4 py-2 rounded-lg text-sm transition-smooth ${
                      draftVault.metaProfile.workPreference === pref
                        ? 'bg-accent text-white'
                        : 'bg-elevated text-text-secondary hover:bg-border'
                    }`}
                    onClick={() => updateMeta('workPreference', pref)}
                  >
                    {pref}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Notice Period</label>
              <input
                type="text"
                className="w-full bg-elevated border border-border rounded-xl px-4 py-2 text-text-primary"
                value={draftVault.metaProfile.noticePeriod}
                onChange={(e) => updateMeta('noticePeriod', e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Skills Section */}
      <div className="border border-border rounded-xl mb-4">
        <button
          className="w-full flex items-center justify-between p-4 text-left"
          onClick={() => toggleSection('skills')}
        >
          <span className="text-lg font-semibold text-text-primary">B — Deep Skills Audit</span>
          {openSections.includes('skills') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        {openSections.includes('skills') && (
          <div className="p-4 pt-0 space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-2">Technical Skills</label>
              <TagInput
                tags={draftVault.coreSkills.technical}
                onChange={(tags) => updateSkills('technical', tags)}
                placeholder="Add technical skill..."
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Tools & Platforms</label>
              <TagInput
                tags={draftVault.coreSkills.tools}
                onChange={(tags) => updateSkills('tools', tags)}
                placeholder="Add tool..."
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Methodologies</label>
              <TagInput
                tags={draftVault.coreSkills.methodologies}
                onChange={(tags) => updateSkills('methodologies', tags)}
                placeholder="Add methodology..."
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Soft Skills</label>
              <TagInput
                tags={draftVault.coreSkills.softSkills}
                onChange={(tags) => updateSkills('softSkills', tags)}
                placeholder="Add soft skill..."
              />
            </div>
          </div>
        )}
      </div>

      {/* Projects Section */}
      <div className="border border-border rounded-xl mb-6">
        <button
          className="w-full flex items-center justify-between p-4 text-left"
          onClick={() => toggleSection('projects')}
        >
          <span className="text-lg font-semibold text-text-primary">C — Projects Review</span>
          {openSections.includes('projects') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        {openSections.includes('projects') && (
          <div className="p-4 pt-0">
            <div className="grid grid-cols-2 gap-4 mb-4">
              {draftVault.projects.map((proj) => (
                <div key={proj.id} className="bg-elevated rounded-xl p-4 border border-border">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-text-primary">{proj.title}</h4>
                    <span className="text-xs text-text-secondary bg-surface px-2 py-1 rounded">
                      {proj.year}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {proj.techStack.slice(0, 4).map((tech) => (
                      <span key={tech} className="text-xs text-accent bg-accent/10 px-2 py-0.5 rounded">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <Button variant="secondary" onClick={addProject}>
              + Add Project
            </Button>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button onClick={onNext}>
          Review & Confirm
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}

// Confirm Step Component
function ConfirmStep({
  draftVault,
  calculateATSReadiness,
  calculateImpactDepth,
  onActivate,
  onEditStep,
}: {
  draftVault: MasterVault | null;
  calculateATSReadiness: (vault: MasterVault | null) => number;
  calculateImpactDepth: (vault: MasterVault | null) => number;
  onActivate: () => void;
  onEditStep: (step: Step) => void;
}) {
  if (!draftVault) return null;

  return (
    <div>
      <h2 className="text-2xl font-bold text-text-primary mb-2">Vault Confirmation</h2>
      <p className="text-text-secondary mb-6">Review your vault before activating.</p>

      {/* Score Gauges */}
      <div className="flex justify-center gap-12 mb-8">
        <ScoreGauge value={calculateATSReadiness(draftVault)} label="ATS Readiness" />
        <ScoreGauge value={calculateImpactDepth(draftVault)} label="Impact Depth" />
      </div>

      {/* Personal Header */}
      <div className="mb-6 pb-6 border-b border-border">
        <h3 className="text-2xl font-bold text-text-primary">{draftVault.personal.fullName}</h3>
        <p className="text-text-secondary mb-2">{draftVault.personal.headline}</p>
        <div className="flex flex-wrap gap-4 text-sm text-text-secondary">
          <span>{draftVault.personal.email}</span>
          <span>{draftVault.personal.phone}</span>
          <span>{draftVault.personal.location}</span>
          <span>{draftVault.personal.linkedIn}</span>
        </div>
        <button className="mt-2 text-accent text-sm flex items-center gap-1" onClick={() => onEditStep('enrich')}>
          <Pencil size={14} /> Edit
        </button>
      </div>

      {/* Executive Summary */}
      <div className="mb-6 pb-6 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-text-primary">Executive Summary</h4>
          <button className="text-accent text-sm flex items-center gap-1" onClick={() => onEditStep('enrich')}>
            <Pencil size={14} /> Edit
          </button>
        </div>
        <p className="text-text-secondary bg-elevated rounded-xl p-4">{draftVault.executiveSummary}</p>
      </div>

      {/* Experience Timeline */}
      <div className="mb-6 pb-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold text-text-primary">Experience</h4>
          <button className="text-accent text-sm flex items-center gap-1" onClick={() => onEditStep('enrich')}>
            <Pencil size={14} /> Edit
          </button>
        </div>
        <div className="space-y-4">
          {draftVault.experience.map((exp) => (
            <div key={exp.id} className="relative pl-6">
              <div className="absolute left-0 top-2 w-3 h-3 rounded-full bg-accent" />
              <div className="flex justify-between items-start">
                <div>
                  <h5 className="font-medium text-text-primary">{exp.role}</h5>
                  <p className="text-text-secondary">{exp.company}</p>
                </div>
                <div className="text-right">
                  <span className="text-sm text-text-secondary">
                    {exp.startDate} — {exp.endDate}
                  </span>
                  <span className="block text-xs text-accent mt-1">{exp.industry}</span>
                </div>
              </div>
              <p className="text-text-secondary text-sm mt-1">{exp.bullets.length} bullets</p>
            </div>
          ))}
        </div>
      </div>

      {/* Skills */}
      <div className="mb-6 pb-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold text-text-primary">Skills</h4>
          <button className="text-accent text-sm flex items-center gap-1" onClick={() => onEditStep('enrich')}>
            <Pencil size={14} /> Edit
          </button>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-text-secondary mb-2">Technical</p>
            <div className="flex flex-wrap gap-1">
              {draftVault.coreSkills.technical.slice(0, 4).map((s) => (
                <span key={s} className="text-xs bg-elevated px-2 py-1 rounded text-text-primary">
                  {s}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-text-secondary mb-2">Tools</p>
            <div className="flex flex-wrap gap-1">
              {draftVault.coreSkills.tools.slice(0, 4).map((s) => (
                <span key={s} className="text-xs bg-elevated px-2 py-1 rounded text-text-primary">
                  {s}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-text-secondary mb-2">Methodologies</p>
            <div className="flex flex-wrap gap-1">
              {draftVault.coreSkills.methodologies.slice(0, 3).map((s) => (
                <span key={s} className="text-xs bg-elevated px-2 py-1 rounded text-text-primary">
                  {s}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-text-secondary mb-2">Soft Skills</p>
            <div className="flex flex-wrap gap-1">
              {draftVault.coreSkills.softSkills.map((s) => (
                <span key={s} className="text-xs bg-elevated px-2 py-1 rounded text-text-primary">
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4">
          <p className="text-xs text-text-secondary mb-2">Certifications</p>
          <div className="flex gap-2">
            {draftVault.coreSkills.certifications.map((c) => (
              <span key={c.name} className="text-xs bg-accent/10 text-accent px-2 py-1 rounded">
                {c.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Education */}
      <div className="mb-6 pb-6 border-b border-border">
        <h4 className="font-semibold text-text-primary mb-2">Education</h4>
        {draftVault.education.map((edu, i) => (
          <div key={i} className="bg-elevated rounded-xl p-3 text-sm">
            <p className="text-text-primary font-medium">{edu.institution}</p>
            <p className="text-text-secondary">{edu.qualification} in {edu.field} ({edu.year})</p>
          </div>
        ))}
      </div>

      {/* Projects */}
      <div className="mb-6 pb-6 border-b border-border">
        <h4 className="font-semibold text-text-primary mb-4">Projects</h4>
        <div className="grid grid-cols-2 gap-4">
          {draftVault.projects.map((proj) => (
            <div key={proj.id} className="bg-elevated rounded-xl p-4">
              <h5 className="font-medium text-text-primary mb-1">{proj.title}</h5>
              <p className="text-text-secondary text-sm">{proj.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Meta Profile */}
      <div className="mb-8">
        <h4 className="font-semibold text-text-primary mb-4">Career Meta</h4>
        <div className="flex flex-wrap gap-2">
          {draftVault.metaProfile.targetRoles.map((r) => (
            <span key={r} className="text-xs bg-elevated px-3 py-1 rounded-full text-text-secondary">
              {r}
            </span>
          ))}
          {draftVault.metaProfile.targetIndustries.map((i) => (
            <span key={i} className="text-xs bg-accent/10 px-3 py-1 rounded-full text-accent">
              {i}
            </span>
          ))}
          <span className="text-xs bg-surface px-3 py-1 rounded-full text-text-secondary border border-border">
            {draftVault.metaProfile.seniorityLevel}
          </span>
          <span className="text-xs bg-surface px-3 py-1 rounded-full text-text-secondary border border-border">
            {draftVault.metaProfile.workPreference}
          </span>
        </div>
      </div>

      {/* Activate Button */}
      <Button className="w-full" size="lg" onClick={onActivate}>
        Activate Vault
        <ChevronRight size={18} />
      </Button>
    </div>
  );
}
