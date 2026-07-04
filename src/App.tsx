import { useState } from 'react';
import { LayoutDashboard, Zap, FileDown, Trash2, Sparkles, LogOut } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import { useToastStore } from './store/useToastStore';
import { Auth } from './views/Auth';
import { OnboardingAI } from './views/OnboardingAI';
import { DashboardAI } from './views/DashboardAI';
import { Builder } from './views/Builder';
import { Outputs } from './views/Outputs';
import { Modal } from './components/ui/Modal';
import { Button } from './components/ui/Button';
import { ToastProvider } from './components/ToastProvider';

function App() {
  const { user, vault, vaultComplete, activeView, setActiveView, clearVault, tailoredResume, logout } = useAppStore();
  const { addToast } = useToastStore();
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');

  // If no user, show auth
  if (!user) {
    return (
      <>
        <Auth />
        <ToastProvider />
      </>
    );
  }

  // If no vault, always show onboarding
  if (!vault || !vaultComplete) {
    return (
      <>
        <OnboardingAI />
        <ToastProvider />
      </>
    );
  }

  const navItems = [
    { key: 'dashboard' as const, label: 'Vault', icon: LayoutDashboard },
    { key: 'builder' as const, label: 'Builder', icon: Zap },
    { key: 'outputs' as const, label: 'Outputs', icon: FileDown },
  ];

  const userInitials = vault.personal.fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleClearVault = () => {
    if (clearConfirmText === 'CLEAR') {
      clearVault();
      setShowClearModal(false);
      addToast('Vault cleared successfully', 'success');
    }
  };

  const activeNav = activeView;

  return (
    <div className="flex h-screen bg-base">
      {/* Sidebar */}
      <div className="w-[240px] bg-surface border-r border-border flex flex-col">
        {/* Logo */}
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-text-primary">ResumeEngine</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            const showDot = item.key === 'outputs' && tailoredResume !== null;
            return (
              <button
                key={item.key}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-smooth ${
                  isActive
                    ? 'bg-accent/10 text-accent border-l-2 border-accent'
                    : 'text-text-secondary hover:text-text-primary hover:bg-elevated'
                }`}
                onClick={() => setActiveView(item.key)}
              >
                <Icon size={18} />
                {item.label}
                {showDot && <span className="w-2 h-2 rounded-full bg-success ml-auto" />}
              </button>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white font-semibold">
              {userInitials}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm text-text-primary truncate">{user?.fullName || vault.personal.fullName}</p>
              <p className="text-xs text-text-secondary truncate">{user?.email}</p>
            </div>
          </div>
          <button
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-text-secondary hover:text-danger hover:bg-danger/10 transition-smooth mb-2"
            onClick={() => setShowClearModal(true)}
          >
            <Trash2 size={16} />
            Clear Vault
          </button>
          <button
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-text-secondary hover:text-text-primary hover:bg-elevated transition-smooth"
            onClick={logout}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>

      {/* Top Bar */}
      <div className="flex-1 flex flex-col">
        <div className="h-16 px-6 flex items-center justify-between border-b border-border bg-surface">
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold text-text-primary capitalize">
              {activeNav === 'dashboard' ? 'Vault Dashboard' : activeNav === 'builder' ? 'Resume Builder' : 'Outputs'}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs ${
                Math.min(
                  calculateATSReadiness(vault),
                  calculateImpactDepth(vault)
                ) >= 75
                  ? 'bg-success/20 text-success'
                  : 'bg-warning/20 text-warning'
              }`}
            >
              Vault Health: {Math.min(calculateATSReadiness(vault), calculateImpactDepth(vault))}%
            </span>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          {activeView === 'dashboard' && <DashboardAI />}
          {activeView === 'builder' && <Builder />}
          {activeView === 'outputs' && <Outputs />}
        </div>
      </div>

      {/* Clear Confirmation Modal */}
      <Modal
        isOpen={showClearModal}
        onClose={() => setShowClearModal(false)}
        title="Clear Vault"
      >
        <p className="text-text-secondary mb-4">
          This will permanently delete your vault. Type{' '}
          <span className="text-danger font-mono">CLEAR</span> to confirm.
        </p>
        <input
          type="text"
          className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-text-primary mb-4"
          placeholder="Type CLEAR"
          value={clearConfirmText}
          onChange={(e) => setClearConfirmText(e.target.value)}
        />
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={() => setShowClearModal(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleClearVault}
            disabled={clearConfirmText !== 'CLEAR'}
          >
            Clear Vault
          </Button>
        </div>
      </Modal>
      <ToastProvider />
    </div>
  );
}

function calculateATSReadiness(vault: NonNullable<ReturnType<typeof useAppStore.getState>['vault']>) {
  if (!vault) return 0;
  const personal = Object.values(vault.personal).filter((v) => v && v.length > 0).length;
  const summary = vault.executiveSummary ? 1 : 0;
  const skills = Object.values(vault.coreSkills).filter((v) => Array.isArray(v) && v.length > 0).length;
  const experience = vault.experience.length > 0 ? 1 : 0;
  const education = vault.education.length > 0 ? 1 : 0;
  const projects = vault.projects.length > 0 ? 1 : 0;
  const total = personal + summary + skills + experience + education + projects;
  const maxPossible = 8 + 1 + 4 + 1 + 1 + 1;
  return Math.round((total / maxPossible) * 100);
}

function calculateImpactDepth(vault: NonNullable<ReturnType<typeof useAppStore.getState>['vault']>) {
  if (!vault) return 0;
  const allBullets = vault.experience.flatMap((e) => e.bullets);
  const withXYZ = allBullets.filter((b) => b.xyzFormatted && b.xyzFormatted.length > 0).length;
  return allBullets.length > 0 ? Math.round((withXYZ / allBullets.length) * 100) : 0;
}

export default App;
