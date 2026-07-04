import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MasterVault, JobAnalysis, TailoredResume, CheatSheet } from '../types/vault';

type View = 'auth' | 'onboarding' | 'dashboard' | 'builder' | 'outputs';
type ATSPersona = 'legacy' | 'modern' | 'universal';

export interface User {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

interface AppStore {
  // Auth state
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;

  activeView: View;
  setActiveView: (view: View) => void;

  vault: MasterVault | null;
  vaultComplete: boolean;
  setVault: (vault: MasterVault) => void;
  updateVaultSection: (section: keyof MasterVault, data: unknown) => void;
  clearVault: () => void;

  jobDescription: string;
  jobUrl: string;
  jobAnalysis: JobAnalysis | null;
  atsPersona: ATSPersona;
  setJobDescription: (desc: string) => void;
  setJobUrl: (url: string) => void;
  setJobAnalysis: (analysis: JobAnalysis) => void;
  setAtsPersona: (persona: ATSPersona) => void;

  tailoredResume: TailoredResume | null;
  coverLetter: string | null;
  cheatSheet: CheatSheet | null;
  setTailoredResume: (resume: TailoredResume) => void;
  setCoverLetter: (letter: string) => void;
  setCheatSheet: (sheet: CheatSheet) => void;

  isGenerating: boolean;
  generatingStep: string;
  setIsGenerating: (val: boolean) => void;
  setGeneratingStep: (step: string) => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      // Auth state
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({
        user,
        isAuthenticated: !!user,
        activeView: user ? 'onboarding' : 'auth'
      }),
      logout: () => {
        // Clear localStorage to ensure clean state
        if (typeof window !== 'undefined') {
          localStorage.removeItem('resume-engine-vault');
        }
        return set({
          user: null,
          isAuthenticated: false,
          activeView: 'auth',
          vault: null,
          vaultComplete: false,
          jobDescription: '',
          jobUrl: '',
          jobAnalysis: null,
          tailoredResume: null,
          coverLetter: null,
          cheatSheet: null,
        });
      },

      activeView: 'auth',
      setActiveView: (view) => set({ activeView: view }),

      vault: null,
      vaultComplete: false,
      setVault: (vault) => set({ vault, vaultComplete: true }),
      updateVaultSection: (section, data) =>
        set((state) => ({
          vault: state.vault ? { ...state.vault, [section]: data } : state.vault,
        })),
      clearVault: () => set({ vault: null, vaultComplete: false, activeView: 'onboarding' }),

      jobDescription: '',
      jobUrl: '',
      jobAnalysis: null,
      atsPersona: 'universal',
      setJobDescription: (desc) => set({ jobDescription: desc }),
      setJobUrl: (url) => set({ jobUrl: url }),
      setJobAnalysis: (analysis) => set({ jobAnalysis: analysis }),
      setAtsPersona: (persona) => set({ atsPersona: persona }),

      tailoredResume: null,
      coverLetter: null,
      cheatSheet: null,
      setTailoredResume: (resume) => set({ tailoredResume: resume }),
      setCoverLetter: (letter) => set({ coverLetter: letter }),
      setCheatSheet: (sheet) => set({ cheatSheet: sheet }),

      isGenerating: false,
      generatingStep: '',
      setIsGenerating: (val) => set({ isGenerating: val }),
      setGeneratingStep: (step) => set({ generatingStep: step }),
    }),
    {
      name: 'resume-engine-vault',
      partialize: (state) => ({
        user: state.user,
        vault: state.vault,
        vaultComplete: state.vaultComplete,
      }),
    }
  )
);
