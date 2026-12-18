export type SkillLevel = 'eli10' | 'beginner' | 'intermediate';

export type ErrorCategory = 'Syntax' | 'Runtime' | 'Logic' | 'Style' | 'None';

export interface CodeChangeReason {
  line: number;
  before: string;
  after: string;
  reason: string;
}

export interface LineExplanation {
  line: number;
  code: string;
  explanation: string;
}

export interface DryRunStep {
  step: number;
  line: number;
  variables: Record<string, string>;
  output: string;
  note: string;
}

export interface AnalysisResult {
  title: string;
  extractedCode?: string;
  language: string;
  hasError: boolean;
  errorType: ErrorCategory;
  errorLines: number[];
  whyItOccurs: string;
  expectedOutput?: string;
  analogy: string;
  concepts: Array<{ name: string; summary: string }>;
  fixedCode: string;
  changes: CodeChangeReason[];
  simplestApproach: string;
  simplestApproachWhy: string;
  complexity: string;
  lineByLine: LineExplanation[];
  dryRunOriginal: DryRunStep[];
  dryRunFixed: DryRunStep[];
  sampleInputNote: string;
  suggestedFollowups: string[];
  unreadableImage?: boolean;
  unreadableReason?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface DoubtRecord {
  id: string;
  ownerId: string;
  title: string;
  language: string;
  skillLevel: SkillLevel;
  inputType: 'code' | 'image';
  originalCode: string;
  imageUrl: string;
  userDoubt: string;
  result: AnalysisResult;
  messages: ChatMessage[];
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredTheme: 'dark' | 'light';
  preferredLevel: SkillLevel;
  createdAt: unknown;
  updatedAt: unknown;
}
