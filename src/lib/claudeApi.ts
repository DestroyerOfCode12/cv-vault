import { MasterVault, JobAnalysis, TailoredResume, CheatSheet } from '../types/vault';
import { maskVaultForAPI } from './privacyMask';

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-5';

async function callClaude(systemPrompt: string, userPrompt: string, maxTokens = 4096): Promise<string> {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('VITE_ANTHROPIC_API_KEY is not configured.');

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error((error as { error?: { message?: string } })?.error?.message ?? `Claude API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content?.[0]?.text ?? '';
}

function safeParseJSON<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

// Parse CV
export async function parseCV(rawText: string): Promise<{
  vault: MasterVault;
  flaggedBulletsForMetrics: string[];
}> {
  const systemPrompt = `You are an expert career data analyst. Extract all professional information from a CV and return it as structured JSON. You are meticulous and never invent information not present in the source text.

For every experience bullet, also produce an "xyzFormatted" version using strict X-Y-Z syntax: "Accomplished [X] as measured by [Y] by executing [Z]". If a bullet lacks quantitative metrics, add its id to the top-level "flaggedBulletsForMetrics" array.

Rules:
- Never invent job titles, companies, dates, or certifications
- Fill all string fields with "" if not found — never null
- Fill all array fields with [] if nothing found
- Generate unique ids: exp_1, exp_2... for experiences; b_1_1, b_1_2... for bullets; proj_1... for projects
- Infer reasonable values for metaProfile fields from career trajectory
- Return ONLY valid JSON. No markdown. No preamble. No explanation.`;

  const vaultSchema = `{
  "flaggedBulletsForMetrics": [],
  "vault": {
    "personal": { "fullName": "", "email": "", "phone": "", "location": "", "linkedIn": "", "portfolio": "", "headline": "" },
    "executiveSummary": "",
    "coreSkills": {
      "technical": [], "tools": [], "methodologies": [], "softSkills": [],
      "certifications": [{ "name": "", "issuer": "", "year": "" }]
    },
    "experience": [{
      "id": "exp_1", "company": "", "role": "", "startDate": "", "endDate": "", "industry": "",
      "bullets": [{ "id": "b_1_1", "raw": "", "xyzFormatted": "", "metrics": [], "skills": [] }]
    }],
    "education": [{ "institution": "", "qualification": "", "field": "", "year": "", "achievements": [] }],
    "projects": [{ "id": "proj_1", "title": "", "description": "", "outcomes": [], "techStack": [], "year": "" }],
    "metaProfile": { "targetRoles": [], "targetIndustries": [], "seniorityLevel": "", "workPreference": "", "noticePeriod": "" }
  }
}`;

  const userPrompt = `Parse this CV and return a JSON object matching exactly this schema:\n\n${vaultSchema}\n\nCV TEXT:\n${rawText.substring(0, 12000)}`;
  const raw = await callClaude(systemPrompt, userPrompt, 4096);
  return safeParseJSON<{ vault: MasterVault; flaggedBulletsForMetrics: string[] }>(raw);
}

// Reformat Bullet
export async function reformatBullet(rawBullet: string, userContext: string): Promise<string> {
  const systemPrompt = `You are a senior executive resume writer. Rewrite a bullet point using strict X-Y-Z syntax: "Accomplished [X] as measured by [Y] by executing [Z]". Return ONLY the rewritten bullet — no quotes, no explanation.`;
  const userPrompt = `Original bullet: "${rawBullet}"\nAdditional context: "${userContext}"\n\nRewrite as a single X-Y-Z achievement bullet. Under 25 words.`;
  return callClaude(systemPrompt, userPrompt, 300);
}

// Analyse Job Description
export async function analyseJob(jobDescription: string): Promise<JobAnalysis> {
  const systemPrompt = `You are an expert ATS analyst. Analyse job descriptions to extract signal words and requirements. Return ONLY valid JSON. No markdown.`;
  const userPrompt = `Analyse this job description and return JSON with exactly these keys:
{
  "job_title": "",
  "company_name": "",
  "core_keywords": [],
  "technical_requirements": [],
  "soft_requirements": [],
  "seniority_signals": "",
  "ats_persona": "",
  "priority_themes": []
}

Notes:
- core_keywords: exact ATS tokens (8–12 items)
- technical_requirements: tools, platforms, frameworks, certifications (up to 10)
- soft_requirements: leadership, culture, behavioural traits (up to 6)
- ats_persona: one of "legacy", "modern", or "unknown"
- priority_themes: top 5 strategic priorities

Job Description:\n${jobDescription.substring(0, 8000)}`;

  const raw = await callClaude(systemPrompt, userPrompt, 1000);
  return safeParseJSON<JobAnalysis>(raw);
}

// Tailor Resume
export async function tailorResume(
  vault: MasterVault,
  jobAnalysis: JobAnalysis,
  atsPersona: string
): Promise<TailoredResume> {
  const masked = maskVaultForAPI(vault);

  const systemPrompt = `You are a senior executive resume writer specialising in ATS optimisation. You NEVER invent achievements or metrics. You ONLY recontextualise real documented achievements using job-specific language.

Every bullet MUST use X-Y-Z format: "Accomplished [X] as measured by [Y] by executing [Z]". No passive voice. Return ONLY valid JSON. No markdown.`;

  const personaInstructions: Record<string, string> = {
    legacy: 'ATS Persona: LEGACY (Taleo/SAP). Prioritise keyword density, standard section naming, no special characters.',
    modern: 'ATS Persona: MODERN (Greenhouse/Lever). Permit nuanced language, project-forward framing, narrative coherence.',
    universal: 'ATS Persona: UNIVERSAL SAFE. Balanced approach — standard section naming, moderate keyword density.',
  };

  const userPrompt = `Candidate vault:\n${JSON.stringify(masked, null, 2).substring(0, 6000)}\n\nJob analysis:\n${JSON.stringify(jobAnalysis, null, 2)}\n\n${personaInstructions[atsPersona] ?? personaInstructions.universal}\n\nProduce tailored resume JSON:
{
  "tailored_summary": "",
  "selected_experience": [{ "company": "", "role": "", "startDate": "", "endDate": "", "bullets": [] }],
  "selected_skills": { "technical": [], "tools": [], "methodologies": [] },
  "selected_projects": [{ "title": "", "description": "", "outcomes": [] }],
  "ats_keywords_used": [],
  "compliance_score": 0,
  "impact_score": 0
}

Rules: 3 most relevant roles, 5 bullets each in X-Y-Z format, 8 skills max per category, top 2 projects, compliance_score and impact_score 0–100.`;

  const raw = await callClaude(systemPrompt, userPrompt, 4096);
  return safeParseJSON<TailoredResume>(raw);
}

// Generate Cover Letter
export async function generateCoverLetter(
  tailoredResume: TailoredResume,
  jobAnalysis: JobAnalysis,
  personal: MasterVault['personal']
): Promise<string> {
  const systemPrompt = `You are an elite career coach who writes cover letters for senior professionals. Your letters are confident and specific. Never open with "I am writing to apply for...". Plain text only. No markdown.`;

  const userPrompt = `Write a 3-paragraph cover letter:

Candidate: ${personal.fullName}, ${personal.headline}
Target: ${jobAnalysis.job_title} at ${jobAnalysis.company_name || 'the company'}
Priority themes: ${jobAnalysis.priority_themes.join(', ')}
Top role: ${tailoredResume.selected_experience[0]?.company} — ${tailoredResume.selected_experience[0]?.role}
Achievement 1: ${tailoredResume.selected_experience[0]?.bullets[0] ?? ''}
Achievement 2: ${tailoredResume.selected_experience[0]?.bullets[1] ?? ''}
Summary: ${tailoredResume.tailored_summary}

Structure:
- P1 (Hook, 2–3 sentences): Bold observation connecting career thesis to the company's challenge. No pleasantries.
- P2 (Evidence, 3–4 sentences): Reference 2 achievements in X-Y-Z format. Name the company context.
- P3 (Close, 2 sentences): Align to one priority theme. Direct call to action — no "I hope to hear from you".

Tone matches ATS persona "${jobAnalysis.ats_persona}". Plain text only.`;

  return callClaude(systemPrompt, userPrompt, 800);
}

// Generate Cheat Sheet
export async function generateCheatSheet(
  tailoredResume: TailoredResume,
  jobAnalysis: JobAnalysis
): Promise<CheatSheet> {
  const systemPrompt = `You are a senior executive coach who preps candidates for high-stakes interviews. Direct, specific, actionable. Return ONLY valid JSON. No markdown.`;

  const userPrompt = `Generate an interview prep cheat sheet using:

Job Analysis: ${JSON.stringify(jobAnalysis)}
Experience: ${JSON.stringify(tailoredResume.selected_experience.slice(0, 3))}

Return this exact JSON:
{
  "probable_questions": [],
  "best_stories": [{ "question_type": "", "project_or_role": "", "talking_points": [] }],
  "company_intel_signals": []
}

Rules:
- probable_questions: 5 specific behavioural questions from soft_requirements and priority_themes
- best_stories: for each question type, recommend the best experience with 3 concrete talking points
- company_intel_signals: 4 specific intel talking points for cultural alignment`;

  const raw = await callClaude(systemPrompt, userPrompt, 1500);
  return safeParseJSON<CheatSheet>(raw);
}
