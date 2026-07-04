export interface VaultBullet {
  id: string;
  raw: string;
  xyzFormatted: string;
  metrics: string[];
  skills: string[];
}

export interface VaultExperience {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  industry: string;
  bullets: VaultBullet[];
}

export interface VaultEducation {
  institution: string;
  qualification: string;
  field: string;
  year: string;
  achievements: string[];
}

export interface MasterVault {
  personal: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedIn: string;
    portfolio: string;
    headline: string;
  };
  executiveSummary: string;
  coreSkills: {
    technical: string[];
    tools: string[];
    methodologies: string[];
    softSkills: string[];
    certifications: { name: string; issuer: string; year: string }[];
  };
  experience: VaultExperience[];
  education: VaultEducation[];
  projects: {
    id: string;
    title: string;
    description: string;
    outcomes: string[];
    techStack: string[];
    year: string;
  }[];
  metaProfile: {
    targetRoles: string[];
    targetIndustries: string[];
    seniorityLevel: string;
    workPreference: string;
    noticePeriod: string;
  };
}

export interface JobAnalysis {
  job_title: string;
  company_name: string;
  core_keywords: string[];
  technical_requirements: string[];
  soft_requirements: string[];
  seniority_signals: string;
  ats_persona: string;
  priority_themes: string[];
}

export interface TailoredResume {
  tailored_summary: string;
  selected_experience: {
    company: string;
    role: string;
    startDate: string;
    endDate: string;
    bullets: string[];
  }[];
  selected_skills: {
    technical: string[];
    tools: string[];
    methodologies: string[];
  };
  selected_projects: {
    title: string;
    description: string;
    outcomes: string[];
  }[];
  ats_keywords_used: string[];
  compliance_score: number;
  impact_score: number;
}

export interface CheatSheet {
  probable_questions: string[];
  best_stories: { question_type: string; project_or_role: string; talking_points: string[] }[];
  company_intel_signals: string[];
}
