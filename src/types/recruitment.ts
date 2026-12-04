export type EngineMode = "gemini-ai" | "verihire-nlp";

export type ApplicationStatus =
  | "REJECTED_LOW_MATCH"
  | "ACCEPTED_FOR_ASSESSMENT"
  | "ASSESSMENT_FAILED"
  | "ADVANCED_TO_SCREENING";

export interface JobPosting {
  id: string;
  title: string;
  company: string;
  department: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  employmentType: "Full-time" | "Contract";
  salaryRange: string;
  minExperienceYears: number;
  thresholdScore: number;
  summary: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  createdAt: string;
  isCustom?: boolean;
}

export interface SkillEvidence {
  skill: string;
  matched: boolean;
  weight: "required" | "preferred";
  evidence?: string;
}

export interface ResumeAnalysis {
  overallScore: number;
  passedThreshold: boolean;
  thresholdScore: number;
  engineUsed: EngineMode;
  breakdown: {
    requiredSkillsScore: number;
    preferredSkillsScore: number;
    experienceScore: number;
    roleAlignmentScore: number;
  };
  detectedExperienceYears: number;
  matchedSkills: SkillEvidence[];
  missingSkills: string[];
  strengths: string[];
  gaps: string[];
  improvementTips: string[];
  verdictSummary: string;
  analyzedAt: string;
}

export interface AssessmentMCQ {
  id: string;
  skill: string;
  difficulty: "Core" | "Senior";
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PracticalRubricCriterion {
  criterion: string;
  weight: number;
  keywords: string[];
}

export interface PracticalPrompt {
  id: string;
  title: string;
  skillFocus: string[];
  scenario: string;
  prompt: string;
  rubric: PracticalRubricCriterion[];
  starterHint: string;
}

export interface Assessment {
  id: string;
  jobId: string;
  applicationId: string;
  title: string;
  estimatedMinutes: number;
  passingScore: number;
  engineUsed: EngineMode;
  tailoredReason: string;
  mcqs: AssessmentMCQ[];
  practical: PracticalPrompt;
  generatedAt: string;
}

export interface AssessmentSubmission {
  mcqAnswers: Record<string, number>;
  practicalResponse: string;
  submittedAt: string;
  timeSpentSeconds: number;
}

export interface MCQResult {
  questionId: string;
  skill: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface RubricScore {
  criterion: string;
  maxScore: number;
  awardedScore: number;
  feedback: string;
}

export interface AssessmentEvaluation {
  totalScore: number;
  mcqScore: number;
  practicalScore: number;
  passed: boolean;
  passingScore: number;
  engineUsed: EngineMode;
  mcqResults: MCQResult[];
  rubricBreakdown: RubricScore[];
  overallFeedback: string;
  nextStepRecommendation: string;
  evaluatedAt: string;
}

export interface ScreeningSlot {
  scheduledDate: string;
  scheduledTime: string;
  format: string;
  interviewer: string;
  passCode: string;
  bookedAt: string;
}

export interface ApplicationRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  candidateName: string;
  candidateEmail: string;
  linkedinUrl?: string;
  resumeFileName?: string;
  resumeText: string;
  status: ApplicationStatus;
  resumeAnalysis: ResumeAnalysis;
  assessment?: Assessment;
  submission?: AssessmentSubmission;
  evaluation?: AssessmentEvaluation;
  screeningSlot?: ScreeningSlot;
  createdAt: string;
  updatedAt: string;
}

export interface SampleResumePreset {
  id: string;
  label: string;
  badge: string;
  targetJobId: string;
  candidateName: string;
  candidateEmail: string;
  linkedinUrl: string;
  resumeText: string;
}
