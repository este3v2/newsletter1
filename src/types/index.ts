// Core data types for NewsletterGen AI

export type ProjectStatus = 'draft' | 'researching' | 'writing' | 'review' | 'completed';
export type NewsletterLength = 'short' | 'medium' | 'deep-dive';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ResearchOutput {
  trendingTopics: string[];
  contentGaps: string[];
  suggestedAngles: string[];
  generatedAt: string;
}

export interface WriterOutput {
  subjectLines: string[];
  selectedSubjectIndex: number | null;
  newsletterDraft: string;
  mainTakeaway: string;
  generatedAt: string;
}

export interface Project {
  id: string;
  userId: string;
  title: string;
  status: ProjectStatus;

  // Setup fields
  inputSources: string;
  voiceSample: string;
  length: NewsletterLength;

  // Agent outputs
  research: ResearchOutput | null;
  writerOutput: WriterOutput | null;

  // Final content (after user edits)
  finalSubjectLine: string;
  finalContent: string;

  createdAt: string;
  updatedAt: string;
}

// API Key configuration for Claude
export interface ApiConfig {
  apiKey: string;
  isConfigured: boolean;
}
