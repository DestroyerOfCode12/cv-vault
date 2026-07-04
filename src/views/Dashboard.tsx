import { useState } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Code,
  GraduationCap,
  FolderKanban,
  Settings,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
  Download,
  Upload,
  Zap,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Button } from '../components/ui/Button';
import { TagInput } from '../components/ui/TagInput';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Modal } from '../components/ui/Modal';
import { VaultBullet, VaultExperience, VaultEducation, MasterVault } from '../types/vault';
import { reformatBullet } from '../lib/claudeApi';

type DashboardSection = 'overview' | 'experience' | 'skills' | 'education' | 'projects' | 'settings';

export function Dashboard() {
  const { vault, setActiveView, clearVault, setVault } = useAppStore();
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [editingBullet, setEditingBullet] = useState<VaultBullet | null>(null);
  const [editingExperience, setEditingExperience] = useState<VaultExperience | null>(null);
  const [editingEducation, setEditingEducation] = useState<VaultEducation | null>(null);
  const [expandedExperiences, setExpandedExperiences] = useState<string[]>([]);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [showClearModal, setShowClearModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);

  if (!vault) return null;

  const calculateATSReadiness = (v: MasterVault) => {
    const personal = Object.values(v.personal).filter((val) => val && val.length > 0).length;
    const summary = v.executiveSummary ? 1 : 0;
    const skills = Object.values(v.coreSkills).filter((val) => Array.isArray(val) && val.length > 0).length;
    const experience = v.experience.length > 0 ? 1 : 0;
    const education = v.education.length > 0 ? 1 : 0;
    const projects = v.projects.length > 0 ? 1 : 0;
    const total = personal + summary + skills + experience + education + projects;
    const maxPossible = 8 + 1 + 4 + 1 + 1 + 1;
    return Math.round((total / maxPossible) * 100);
  };

  const calculateImpactDepth = (v: MasterVault) => {
    const allBullets = v.experience.flatMap((e) => e.bullets);
    const withXYZ = allBullets.filter((b) => b.xyzFormatted && b.xyzFormatted.length > 0).length;
    return allBullets.length > 0 ? Math.round((withXYZ / allBullets.length) * 100) : 0;
  };

  const atsScore = calculateATSReadiness(vault);
  const impactScore = calculateImpactDepth(vault);

  const navItems: { key: DashboardSection; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'experience', label: 'Experience', icon: Briefcase },
    { key: 'skills', label: 'Skills', icon: Code },
    { key: 'education', label: 'Education', icon: GraduationCap },
    { key: 'projects', label: 'Projects', icon: FolderKanban },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  const toggleExperienceExpand = (id: string) => {
    setExpandedExperiences((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  };

  const updateExperience = (exp: VaultExperience) => {
    const updatedExperience = vault.experience.map((e) =>
      e.id === exp.id ? exp : e
    );
    setVault({ ...vault, experience: updatedExperience });
    setEditingExperience(null);
    setEditingBullet(null);
  };

  const updateEducation = (edu: VaultEducation) => {
    const updated = vault.education.map((e) =>
      e.institution === edu.institution ? edu : e
    );
    setVault({ ...vault, education: updated });
    setEditingEducation(null);
  };

  const handleExportJSON = () => {
    const dataStr = JSON.stringify(vault, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'resume-vault.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        setVault(imported);
        setShowImportModal(false);
      } catch {
        alert('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleClearVault = () => {
    if (clearConfirmText === 'CLEAR') {
      clearVault();
      setShowClearModal(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)]">
      {/* Inner Nav */}
      <div className="w-[180px] bg-surface border-r border-border flex flex-col">
        <div className="p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-smooth ${
                  activeSection === item.key
                    ? 'bg-accent/10 text-accent border-l-2 border-accent'
                    : 'text-text-secondary hover:text-text-primary hover:bg-elevated'
                }`}
                onClick={() => setActiveSection(item.key)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="mt-auto p-4 border-t border-border">
          <div className={`px-3 py-2 rounded-xl ${Math.min(atsScore, impactScore) < 75 ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>
            <p className="text-xs">Vault Health</p>
            <p className="text-lg font-bold">{Math.min(atsScore, impactScore)}%</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-8">
        {activeSection === 'overview' && (
          <OverviewSection
            vault={vault}
            atsScore={atsScore}
            impactScore={impactScore}
            onNavigateToBuilder={() => setActiveView('builder')}
            onExport={handleExportJSON}
          />
        )}

        {activeSection === 'experience' && (
          <ExperienceSection
            vault={vault}
            expandedExperiences={expandedExperiences}
            onToggleExpand={toggleExperienceExpand}
            editingBullet={editingBullet}
            setEditingBullet={setEditingBullet}
            editingExperience={editingExperience}
            setEditingExperience={setEditingExperience}
            onUpdateExperience={updateExperience}
          />
        )}

        {activeSection === 'skills' && (
          <SkillsSection
            vault={vault}
            onUpdateSkills={(key, value) => {
              const updated = { ...vault.coreSkills, [key]: value };
              setVault({ ...vault, coreSkills: updated });
            }}
          />
        )}

        {activeSection === 'education' && (
          <EducationSection
            vault={vault}
            editingEducation={editingEducation}
            setEditingEducation={setEditingEducation}
            onUpdateEducation={updateEducation}
            onAddEducation={() => {
              const newEdu: VaultEducation = {
                institution: 'New Institution',
                qualification: 'Degree',
                field: 'Field of Study',
                year: new Date().getFullYear().toString(),
                achievements: [],
              };
              setVault({ ...vault, education: [...vault.education, newEdu] });
            }}
          />
        )}

        {activeSection === 'projects' && (
          <ProjectsSection
            vault={vault}
            editingProjectIndex={editingProjectIndex}
            setEditingProjectIndex={setEditingProjectIndex}
            onUpdateProject={(index, project) => {
              const updated = [...vault.projects];
              updated[index] = project;
              setVault({ ...vault, projects: updated });
              setEditingProjectIndex(null);
            }}
            onAddProject={() => {
              const newProject = {
                id: `proj_${Date.now()}`,
                title: 'New Project',
                description: 'Description',
                outcomes: [],
                techStack: [],
                year: new Date().getFullYear().toString(),
              };
              setVault({ ...vault, projects: [...vault.projects, newProject] });
            }}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsSection
            vault={vault}
            onUpdatePersonal={(key, value) => {
              const updated = { ...vault.personal, [key]: value };
              setVault({ ...vault, personal: updated });
            }}
            onExport={handleExportJSON}
            onImport={() => setShowImportModal(true)}
            onClear={() => setShowClearModal(true)}
          />
        )}
      </div>

      {/* Clear Modal */}
      <Modal
        isOpen={showClearModal}
        onClose={() => setShowClearModal(false)}
        title="Clear Vault"
      >
        <p className="text-text-secondary mb-4">
          This will permanently delete your vault. Type <span className="text-danger font-mono">CLEAR</span> to confirm.
        </p>
        <input
          type="text"
          className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary mb-4"
          placeholder="Type CLEAR"
          value={clearConfirmText}
          onChange={(e) => setClearConfirmText(e.target.value)}
        />
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={() => setShowClearModal(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleClearVault} disabled={clearConfirmText !== 'CLEAR'}>
            Clear Vault
          </Button>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Import Vault"
      >
        <p className="text-text-secondary mb-4">
          Upload a JSON file to import your vault data. This will overwrite your current vault.
        </p>
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportJSON(file);
          }}
          className="hidden"
          id="import-file"
        />
        <label htmlFor="import-file" className="block w-full">
          <Button variant="secondary" className="w-full">
            Choose File
          </Button>
        </label>
      </Modal>
    </div>
  );
}

// Overview Section
function OverviewSection({
  vault,
  atsScore,
  impactScore,
  onNavigateToBuilder,
  onExport,
}: {
  vault: MasterVault;
  atsScore: number;
  impactScore: number;
  onNavigateToBuilder: () => void;
  onExport: () => void;
}) {
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-text-primary">Welcome back, {vault.personal.fullName}</h2>
        <p className="text-text-secondary">{currentDate}</p>
      </div>

      <div className="flex justify-center gap-12 mb-8">
        <ScoreGauge value={atsScore} label="ATS Readiness" />
        <ScoreGauge value={impactScore} label="Impact Depth" />
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="bg-surface rounded-xl p-4 border border-border">
          <p className="text-text-secondary text-sm mb-1">Roles in Vault</p>
          <p className="text-3xl font-bold text-text-primary">{vault.experience.length}</p>
        </div>
        <div className="bg-surface rounded-xl p-4 border border-border">
          <p className="text-text-secondary text-sm mb-1">Total Bullets</p>
          <p className="text-3xl font-bold text-text-primary">
            {vault.experience.reduce((sum, e) => sum + e.bullets.length, 0)}
          </p>
        </div>
        <div className="bg-surface rounded-xl p-4 border border-border">
          <p className="text-text-secondary text-sm mb-1">Skills Mapped</p>
          <p className="text-3xl font-bold text-text-primary">
            {vault.coreSkills.technical.length + vault.coreSkills.tools.length}
          </p>
        </div>
        <div className="bg-surface rounded-xl p-4 border border-border">
          <p className="text-text-secondary text-sm mb-1">Certifications</p>
          <p className="text-3xl font-bold text-text-primary">{vault.coreSkills.certifications.length}</p>
        </div>
      </div>

      <div className="flex gap-4">
        <Button onClick={onNavigateToBuilder}>
          <Zap size={16} />
          Tailor a New Resume
        </Button>
        <Button variant="secondary" onClick={onExport}>
          <Download size={16} />
          Export Vault JSON
        </Button>
      </div>
    </div>
  );
}

// Experience Section
function ExperienceSection({
  vault,
  expandedExperiences,
  onToggleExpand,
  editingBullet,
  setEditingBullet,
  editingExperience,
  setEditingExperience,
  onUpdateExperience,
}: {
  vault: MasterVault;
  expandedExperiences: string[];
  onToggleExpand: (id: string) => void;
  editingBullet: VaultBullet | null;
  setEditingBullet: (b: VaultBullet | null) => void;
  editingExperience: VaultExperience | null;
  setEditingExperience: (e: VaultExperience | null) => void;
  onUpdateExperience: (e: VaultExperience) => void;
}) {
  const [isReformatting, setIsReformatting] = useState(false);

  const handleReformatBullet = async (bullet: VaultBullet, context: string) => {
    setIsReformatting(true);
    const result = await reformatBullet(bullet.raw, context);
    const updatedBullet = { ...bullet, xyzFormatted: result };
    // Update in vault
    const updatedExp = vault.experience.map((exp) => ({
      ...exp,
      bullets: exp.bullets.map((b) =>
        b.id === bullet.id ? updatedBullet : b
      ),
    }));
    useAppStore.getState().setVault({ ...vault, experience: updatedExp });
    setEditingBullet(updatedBullet);
    setIsReformatting(false);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-text-primary">Experience</h2>
        <Button variant="secondary" size="sm">
          <Plus size={16} />
          Add Role
        </Button>
      </div>

      <div className="space-y-4">
        {vault.experience.map((exp) => (
          <div key={exp.id} className="bg-surface rounded-xl border border-border overflow-hidden">
            <div
              className="flex items-center justify-between p-4 cursor-pointer"
              onClick={() => onToggleExpand(exp.id)}
            >
              <div>
                <h3 className="text-lg font-semibold text-text-primary">{exp.company}</h3>
                <p className="text-text-secondary">{exp.role}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-text-secondary">
                  {exp.startDate} — {exp.endDate}
                </span>
                <span className="text-xs bg-elevated px-2 py-1 rounded text-accent">{exp.industry}</span>
                {expandedExperiences.includes(exp.id) ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </div>
            </div>

            {expandedExperiences.includes(exp.id) && (
              <div className="border-t border-border p-4 space-y-3">
                {exp.bullets.map((bullet) => (
                  <div
                    key={bullet.id}
                    className="group bg-elevated rounded-xl p-4 relative"
                  >
                    <p className="text-text-primary">{bullet.xyzFormatted || bullet.raw}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {bullet.metrics.map((m) => (
                        <span key={m} className="text-xs bg-success/20 text-success px-2 py-0.5 rounded">
                          {m}
                        </span>
                      ))}
                      {bullet.skills.map((s) => (
                        <span key={s} className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded">
                          {s}
                        </span>
                      ))}
                    </div>
                    <button
                      className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 text-text-secondary hover:text-accent transition-smooth"
                      onClick={() => {
                        setEditingBullet(bullet);
                        setEditingExperience(exp);
                      }}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Edit Bullet Modal */}
      <Modal
        isOpen={!!editingBullet}
        onClose={() => {
          setEditingBullet(null);
          setEditingExperience(null);
        }}
        title="Edit Bullet"
        maxWidth="600px"
      >
        {editingBullet && editingExperience && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-2">Raw</label>
              <textarea
                className="w-full bg-surface border border-border rounded-xl p-3 text-text-primary resize-none"
                rows={3}
                value={editingBullet.raw}
                onChange={(e) =>
                  setEditingBullet({ ...editingBullet, raw: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">X-Y-Z Formatted</label>
              <div className="bg-elevated rounded-xl p-3 border border-border">
                <p className="text-text-primary">{editingBullet.xyzFormatted}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  onClick={() => handleReformatBullet(editingBullet, editingBullet.raw)}
                  disabled={isReformatting}
                >
                  <Sparkles size={14} />
                  Regenerate
                </Button>
              </div>
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Metrics</label>
              <TagInput
                tags={editingBullet.metrics}
                onChange={(tags) => setEditingBullet({ ...editingBullet, metrics: tags })}
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Skills</label>
              <TagInput
                tags={editingBullet.skills}
                onChange={(tags) => setEditingBullet({ ...editingBullet, skills: tags })}
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button
                variant="ghost"
                onClick={() => {
                  setEditingBullet(null);
                  setEditingExperience(null);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const updatedBullets = editingExperience.bullets.map((b) =>
                    b.id === editingBullet.id ? editingBullet : b
                  );
                  onUpdateExperience({ ...editingExperience, bullets: updatedBullets });
                }}
              >
                Save
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// Skills Section
function SkillsSection({
  vault,
  onUpdateSkills,
}: {
  vault: MasterVault;
  onUpdateSkills: (key: keyof MasterVault['coreSkills'], value: string[]) => void;
}) {
  const [certForm, setCertForm] = useState({ name: '', issuer: '', year: '' });

  return (
    <div>
      <h2 className="text-2xl font-bold text-text-primary mb-6">Skills</h2>

      <div className="space-y-6">
        <div>
          <label className="block text-sm text-text-secondary mb-2">Technical Skills</label>
          <TagInput
            tags={vault.coreSkills.technical}
            onChange={(tags) => onUpdateSkills('technical', tags)}
            placeholder="Add technical skill..."
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-2">Tools & Platforms</label>
          <TagInput
            tags={vault.coreSkills.tools}
            onChange={(tags) => onUpdateSkills('tools', tags)}
            placeholder="Add tool..."
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-2">Methodologies</label>
          <TagInput
            tags={vault.coreSkills.methodologies}
            onChange={(tags) => onUpdateSkills('methodologies', tags)}
            placeholder="Add methodology..."
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-2">Soft Skills</label>
          <TagInput
            tags={vault.coreSkills.softSkills}
            onChange={(tags) => onUpdateSkills('softSkills', tags)}
            placeholder="Add soft skill..."
          />
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-lg font-semibold text-text-primary mb-4">Certifications</h3>
        <div className="bg-surface rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-3 text-sm text-text-secondary">Name</th>
                <th className="text-left p-3 text-sm text-text-secondary">Issuing Body</th>
                <th className="text-left p-3 text-sm text-text-secondary">Year</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {vault.coreSkills.certifications.map((cert, i) => (
                <tr key={i} className="border-b border-border last:border-b-0">
                  <td className="p-3 text-text-primary">{cert.name}</td>
                  <td className="p-3 text-text-secondary">{cert.issuer}</td>
                  <td className="p-3 text-text-secondary">{cert.year}</td>
                  <td className="p-3 text-right">
                    <button
                      className="text-text-secondary hover:text-danger transition-smooth"
                      onClick={() => {
                        const updated = vault.coreSkills.certifications.filter((_, idx) => idx !== i);
                        onUpdateSkills('certifications', updated as unknown as string[]);
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-3 border-t border-border">
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="Certification name"
                className="flex-1 bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
                value={certForm.name}
                onChange={(e) => setCertForm({ ...certForm, name: e.target.value })}
              />
              <input
                type="text"
                placeholder="Issuer"
                className="flex-1 bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
                value={certForm.issuer}
                onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
              />
              <input
                type="text"
                placeholder="Year"
                className="w-20 bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
                value={certForm.year}
                onChange={(e) => setCertForm({ ...certForm, year: e.target.value })}
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (certForm.name && certForm.issuer && certForm.year) {
                  const updated = [...vault.coreSkills.certifications, certForm];
                  onUpdateSkills('certifications', updated as unknown as string[]);
                  setCertForm({ name: '', issuer: '', year: '' });
                }
              }}
            >
              <Plus size={14} />
              Add
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Education Section
function EducationSection({
  vault,
  editingEducation,
  setEditingEducation,
  onUpdateEducation,
  onAddEducation,
}: {
  vault: MasterVault;
  editingEducation: VaultEducation | null;
  setEditingEducation: (e: VaultEducation | null) => void;
  onUpdateEducation: (e: VaultEducation) => void;
  onAddEducation: () => void;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-text-primary">Education</h2>
        <Button variant="secondary" size="sm" onClick={onAddEducation}>
          <Plus size={16} />
          Add Education
        </Button>
      </div>

      <div className="space-y-4">
        {vault.education.map((edu, i) => (
          <div key={i} className="bg-surface rounded-xl p-4 border border-border">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-lg font-semibold text-text-primary">{edu.institution}</h3>
                  <span className="text-xs bg-elevated px-2 py-0.5 rounded text-text-secondary">
                    {edu.year}
                  </span>
                </div>
                <p className="text-text-secondary text-sm mb-2">
                  {edu.qualification} in {edu.field}
                </p>
                <div className="flex flex-wrap gap-2">
                  {edu.achievements.map((a, j) => (
                    <span key={j} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
              <button
                className="text-text-secondary hover:text-accent transition-smooth"
                onClick={() => setEditingEducation(edu)}
              >
                <Pencil size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Education Modal */}
      <Modal
        isOpen={!!editingEducation}
        onClose={() => setEditingEducation(null)}
        title="Edit Education"
      >
        {editingEducation && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-2">Institution</label>
              <input
                type="text"
                className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary"
                value={editingEducation.institution}
                onChange={(e) =>
                  setEditingEducation({ ...editingEducation, institution: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-text-secondary mb-2">Qualification</label>
                <input
                  type="text"
                  className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary"
                  value={editingEducation.qualification}
                  onChange={(e) =>
                    setEditingEducation({ ...editingEducation, qualification: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-sm text-text-secondary mb-2">Field</label>
                <input
                  type="text"
                  className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary"
                  value={editingEducation.field}
                  onChange={(e) =>
                    setEditingEducation({ ...editingEducation, field: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Year</label>
              <input
                type="text"
                className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary"
                value={editingEducation.year}
                onChange={(e) =>
                  setEditingEducation({ ...editingEducation, year: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Achievements</label>
              <TagInput
                tags={editingEducation.achievements}
                onChange={(tags) => setEditingEducation({ ...editingEducation, achievements: tags })}
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="ghost" onClick={() => setEditingEducation(null)}>
                Cancel
              </Button>
              <Button onClick={() => onUpdateEducation(editingEducation)}>Save</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// Projects Section
function ProjectsSection({
  vault,
  editingProjectIndex,
  setEditingProjectIndex,
  onUpdateProject,
  onAddProject,
}: {
  vault: MasterVault;
  editingProjectIndex: number | null;
  setEditingProjectIndex: (i: number | null) => void;
  onUpdateProject: (index: number, project: MasterVault['projects'][0]) => void;
  onAddProject: () => void;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-text-primary">Projects</h2>
        <Button variant="secondary" size="sm" onClick={onAddProject}>
          <Plus size={16} />
          Add Project
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {vault.projects.map((proj, i) => (
          <div
            key={proj.id}
            className="bg-surface rounded-xl p-4 border border-border group relative cursor-pointer"
            onClick={() => setEditingProjectIndex(i)}
          >
            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-smooth">
              <Pencil size={16} className="text-text-secondary hover:text-accent" />
            </div>
            <h3 className="font-semibold text-text-primary mb-1">{proj.title}</h3>
            <span className="text-xs text-text-secondary bg-elevated px-2 py-0.5 rounded mb-2 inline-block">
              {proj.year}
            </span>
            <p className="text-text-secondary text-sm mb-3 line-clamp-2">{proj.description}</p>
            <div className="flex flex-wrap gap-1">
              {proj.techStack.map((tech) => (
                <span key={tech} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Edit Project Modal */}
      <Modal
        isOpen={editingProjectIndex !== null}
        onClose={() => setEditingProjectIndex(null)}
        title="Edit Project"
        maxWidth="600px"
      >
        {editingProjectIndex !== null && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-2">Title</label>
              <input
                type="text"
                className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary"
                value={vault.projects[editingProjectIndex].title}
                onChange={(e) => {
                  const updated = { ...vault.projects[editingProjectIndex], title: e.target.value };
                  onUpdateProject(editingProjectIndex, updated);
                }}
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Description</label>
              <textarea
                className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary resize-none"
                rows={3}
                value={vault.projects[editingProjectIndex].description}
                onChange={(e) => {
                  const updated = {
                    ...vault.projects[editingProjectIndex],
                    description: e.target.value,
                  };
                  onUpdateProject(editingProjectIndex, updated);
                }}
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Tech Stack</label>
              <TagInput
                tags={vault.projects[editingProjectIndex].techStack}
                onChange={(tags) => {
                  const updated = { ...vault.projects[editingProjectIndex], techStack: tags };
                  onUpdateProject(editingProjectIndex, updated);
                }}
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-2">Outcomes</label>
              <TagInput
                tags={vault.projects[editingProjectIndex].outcomes}
                onChange={(tags) => {
                  const updated = { ...vault.projects[editingProjectIndex], outcomes: tags };
                  onUpdateProject(editingProjectIndex, updated);
                }}
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="ghost" onClick={() => setEditingProjectIndex(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// Settings Section
function SettingsSection({
  vault,
  onUpdatePersonal,
  onExport,
  onImport,
  onClear,
}: {
  vault: MasterVault;
  onUpdatePersonal: (key: keyof MasterVault['personal'], value: string) => void;
  onExport: () => void;
  onImport: () => void;
  onClear: () => void;
}) {
  const personalFields: { key: keyof MasterVault['personal']; label: string }[] = [
    { key: 'fullName', label: 'Full Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'location', label: 'Location' },
    { key: 'linkedIn', label: 'LinkedIn' },
    { key: 'portfolio', label: 'Portfolio' },
    { key: 'headline', label: 'Headline' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-text-primary mb-6">Settings</h2>

      <div className="space-y-6">
        <div className="bg-surface rounded-xl p-6 border border-border">
          <h3 className="text-lg font-semibold text-text-primary mb-4">Personal Information</h3>
          <div className="grid grid-cols-2 gap-4">
            {personalFields.map((field) => (
              <div key={field.key} className={field.key === 'headline' ? 'col-span-2' : ''}>
                <label className="block text-sm text-text-secondary mb-2">{field.label}</label>
                <input
                  type="text"
                  className="w-full bg-elevated border border-border rounded-xl px-4 py-2 text-text-primary"
                  value={vault.personal[field.key]}
                  onChange={(e) => onUpdatePersonal(field.key, e.target.value)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-surface rounded-xl p-6 border border-border">
          <h3 className="text-lg font-semibold text-text-primary mb-4">Data Management</h3>
          <div className="flex gap-4">
            <Button variant="secondary" onClick={onExport}>
              <Download size={16} />
              Export Vault as JSON
            </Button>
            <Button variant="secondary" onClick={onImport}>
              <Upload size={16} />
              Import Vault from JSON
            </Button>
          </div>
        </div>

        <div className="bg-danger/10 rounded-xl p-6 border border-danger/30">
          <h3 className="text-lg font-semibold text-danger mb-2">Danger Zone</h3>
          <p className="text-text-secondary text-sm mb-4">
            Permanently delete your vault and all data.
          </p>
          <Button variant="danger" onClick={onClear}>
            <Trash2 size={16} />
            Clear Vault
          </Button>
        </div>
      </div>
    </div>
  );
}

