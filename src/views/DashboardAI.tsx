import { useState, useEffect } from 'react';
import {
  Sparkles,
  TrendingUp,
  Zap,
  FileText,
  CheckCircle2,
  ChevronRight,
  Upload,
  Brain,
  BookOpen,
  Target,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Button } from '../components/ui/Button';
import { ScoreGauge } from '../components/ui/ScoreGauge';

export function DashboardAI() {
  const { vault } = useAppStore();
  const { addToast } = useToastStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'insights' | 'actions'>(() => {
    const saved = localStorage.getItem('dashboardActiveTab');
    return (saved as 'overview' | 'insights' | 'actions') || 'overview';
  });

  useEffect(() => {
    localStorage.setItem('dashboardActiveTab', activeTab);
  }, [activeTab]);

  const handleQuickAction = (actionId: string, actionName: string) => {
    addToast(`📝 ${actionName} feature coming soon! You'll be able to ${actionName.toLowerCase()} directly from your vault.`, 'info');
  };

  if (!vault) return null;

  const calculateHealth = () => {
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
  };

  const calculateImpactDepth = () => {
    const allBullets = vault.experience.flatMap((e) => e.bullets);
    const withXYZ = allBullets.filter((b) => b.xyzFormatted && b.xyzFormatted.length > 0).length;
    return allBullets.length > 0 ? Math.round((withXYZ / allBullets.length) * 100) : 0;
  };

  const health = calculateHealth();
  const impact = calculateImpactDepth();

  const quickActions = [
    {
      id: 'job-match',
      icon: Target,
      title: 'Job Matching',
      description: 'Paste a job posting to see how well you match',
      cta: 'Upload Job →',
      color: 'bg-accent/10 border-accent/20',
    },
    {
      id: 'skill-gaps',
      icon: TrendingUp,
      title: 'Skill Gap Analysis',
      description: 'Identify missing skills for your target roles',
      cta: 'Analyze Skills →',
      color: 'bg-success/10 border-success/20',
    },
    {
      id: 'interview',
      icon: Brain,
      title: 'Interview Prep',
      description: 'Generate interview questions based on your CV',
      cta: 'Practice Now →',
      color: 'bg-info/10 border-info/20',
    },
    {
      id: 'cover-letter',
      icon: FileText,
      title: 'Cover Letters',
      description: 'Generate tailored cover letters for positions',
      cta: 'Create Letter →',
      color: 'bg-warning/10 border-warning/20',
    },
  ];

  const insights = [
    {
      type: 'strength',
      title: 'Strong Impact Statements',
      description: `Your experience bullets have excellent metrics coverage (${impact}%). This positions you well for ATS systems.`,
      icon: CheckCircle2,
      color: 'text-success',
    },
    {
      type: 'opportunity',
      title: 'Skills Expansion Opportunity',
      description: 'Consider adding emerging skills in your target industries (Cloud, AI/ML, Data Engineering) to increase match rates.',
      icon: TrendingUp,
      color: 'text-accent',
    },
    {
      type: 'suggestion',
      title: 'Next Step: Job Analysis',
      description: 'Upload a job posting to see how well you match and get specific recommendations for positioning.',
      icon: Sparkles,
      color: 'text-info',
    },
  ];

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary mb-2">Welcome back, {vault.personal.fullName.split(' ')[0]}!</h1>
        <p className="text-text-secondary">Your Master Vault is ready. Let's get you matched with opportunities.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-border">
        {[
          { id: 'overview' as const, label: 'Overview' },
          { id: 'insights' as const, label: "Claude's Insights" },
          { id: 'actions' as const, label: 'Quick Actions' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'text-accent border-accent'
                : 'text-text-secondary border-transparent hover:text-text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Vault Health Section */}
          <div className="bg-surface rounded-2xl border border-border p-8">
            <h2 className="text-xl font-semibold text-text-primary mb-8">Your Vault Health</h2>

            <div className="flex justify-center gap-20 mb-8">
              <ScoreGauge value={health} label="Completeness" />
              <ScoreGauge value={impact} label="Impact Depth" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-elevated rounded-xl p-4">
                <p className="text-sm text-text-secondary mb-1">Experience</p>
                <p className="text-2xl font-bold text-text-primary">{vault.experience.length}</p>
                <p className="text-xs text-text-secondary">roles</p>
              </div>
              <div className="bg-elevated rounded-xl p-4">
                <p className="text-sm text-text-secondary mb-1">Skills</p>
                <p className="text-2xl font-bold text-text-primary">
                  {vault.coreSkills.technical.length + vault.coreSkills.tools.length}
                </p>
                <p className="text-xs text-text-secondary">identified</p>
              </div>
              <div className="bg-elevated rounded-xl p-4">
                <p className="text-sm text-text-secondary mb-1">Education</p>
                <p className="text-2xl font-bold text-text-primary">{vault.education.length}</p>
                <p className="text-xs text-text-secondary">degrees</p>
              </div>
              <div className="bg-elevated rounded-xl p-4">
                <p className="text-sm text-text-secondary mb-1">Projects</p>
                <p className="text-2xl font-bold text-text-primary">{vault.projects.length}</p>
                <p className="text-xs text-text-secondary">listed</p>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-surface rounded-2xl border border-border p-8">
            <h2 className="text-xl font-semibold text-text-primary mb-4">Recent Updates</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-elevated rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                <span className="text-sm text-text-primary">Vault created and activated</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-elevated rounded-lg">
                <TrendingUp className="w-5 h-5 text-accent flex-shrink-0" />
                <span className="text-sm text-text-primary">{vault.experience.length} roles extracted and analyzed</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-elevated rounded-lg">
                <Zap className="w-5 h-5 text-warning flex-shrink-0" />
                <span className="text-sm text-text-primary">Ready to generate tailored resumes</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Claude's Insights Tab */}
      {activeTab === 'insights' && (
        <div className="space-y-6">
          <div className="bg-surface rounded-2xl border border-border p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-xl font-semibold text-text-primary">Claude's Intelligence Report</h2>
            </div>

            <p className="text-text-secondary mb-8">
              Based on a detailed analysis of your vault, here are key insights and recommendations to strengthen your candidacy.
            </p>

            <div className="space-y-4">
              {insights.map((insight, idx) => {
                const Icon = insight.icon;
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-6 ${
                      insight.type === 'strength'
                        ? 'bg-success/10 border-success/20'
                        : insight.type === 'opportunity'
                        ? 'bg-accent/10 border-accent/20'
                        : 'bg-info/10 border-info/20'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <Icon className={`w-6 h-6 flex-shrink-0 mt-1 ${insight.color}`} />
                      <div className="flex-1">
                        <h3 className="font-semibold text-text-primary mb-1">{insight.title}</h3>
                        <p className="text-sm text-text-secondary">{insight.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 p-6 bg-elevated rounded-xl border border-border">
              <p className="text-sm text-text-secondary mb-3">🎯 Recommended Next Step:</p>
              <p className="text-text-primary font-medium mb-4">
                Upload a job posting to see how well you match and get personalized recommendations for positioning.
              </p>
              <Button
                className="w-full"
                onClick={() => handleQuickAction('job-upload', 'Job Upload')}
              >
                <Upload className="w-4 h-4" />
                Upload Job Posting
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions Tab */}
      {activeTab === 'actions' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <div
                  key={action.id}
                  className={`rounded-2xl border p-6 transition-all hover:border-accent/50 ${action.color}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <Icon className="w-8 h-8 text-accent" />
                    <ChevronRight className="w-5 h-5 text-text-secondary" />
                  </div>
                  <h3 className="text-lg font-semibold text-text-primary mb-2">{action.title}</h3>
                  <p className="text-sm text-text-secondary mb-4">{action.description}</p>
                  <Button
                    variant="secondary"
                    className="w-full"
                    size="sm"
                    onClick={() => handleQuickAction(action.id, action.title)}
                  >
                    {action.cta}
                  </Button>
                </div>
              );
            })}
          </div>

          {/* Additional Resources */}
          <div className="bg-surface rounded-2xl border border-border p-8">
            <h2 className="text-xl font-semibold text-text-primary mb-6 flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Learning Resources
            </h2>
            <div className="space-y-4">
              <div className="p-4 bg-elevated rounded-lg hover:border-accent/50 border border-border transition-all cursor-pointer">
                <p className="font-medium text-text-primary mb-1">📚 CV Optimization Guide</p>
                <p className="text-sm text-text-secondary">Best practices for ATS optimization and recruiter engagement</p>
              </div>
              <div className="p-4 bg-elevated rounded-lg hover:border-accent/50 border border-border transition-all cursor-pointer">
                <p className="font-medium text-text-primary mb-1">🎤 Interview Preparation Playbook</p>
                <p className="text-sm text-text-secondary">Common questions and how to tell your career story effectively</p>
              </div>
              <div className="p-4 bg-elevated rounded-lg hover:border-accent/50 border border-border transition-all cursor-pointer">
                <p className="font-medium text-text-primary mb-1">💼 Skill Development Roadmap</p>
                <p className="text-sm text-text-secondary">Identify gaps and recommended learning paths for growth</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
