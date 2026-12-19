/**
 * Structured content types for UVORA's V1 Knowledge & Discovery Ecosystem:
 * - Discover (third-party digital product directory)
 * - How-To (original practical tutorials)
 * - Tech (curated editorial technology briefings)
 * - Explainers & Research (evergreen educational guides)
 *
 * Strictly zero fake ratings, user counts, fabricated quotes, or scraped copy.
 */

export type EditorialStatus = 'published' | 'needs-update' | 'archived';

export type VerificationConfidence = 'verified' | 'partially-verified' | 'unverified';

export interface EditorialSource {
  label: string;
  url: string;
  sourceType:
    | 'official-page'
    | 'official-pricing'
    | 'documentation'
    | 'release-note'
    | 'standard'
    | 'primary-research'
    | 'policy';
  checkedAt: string; // ISO date YYYY-MM-DD
}

export interface EditorialAuthor {
  id: string;
  name: string;
  role: string;
  bio: string;
}

export interface CorrectionNote {
  date: string; // ISO date YYYY-MM-DD
  summary: string;
}

/* -------------------------------------------------------------------------- */
/* 1. DISCOVER — Third-party product directory                                */
/* -------------------------------------------------------------------------- */

export type DiscoverCategoryId =
  | 'ai'
  | 'productivity'
  | 'developer'
  | 'design'
  | 'image-media'
  | 'documents'
  | 'education'
  | 'writing'
  | 'data-analytics'
  | 'privacy-security';

export interface DiscoverCategory {
  id: DiscoverCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export type ProductPlatform =
  | 'Web'
  | 'Windows'
  | 'macOS'
  | 'Linux'
  | 'Android'
  | 'iOS'
  | 'Browser Extension'
  | 'API'
  | 'CLI';

export type ProductType =
  | 'Web App'
  | 'Desktop App'
  | 'Mobile App'
  | 'Browser Extension'
  | 'Open Source'
  | 'Developer Platform'
  | 'API Service';

export type PricingModel =
  | 'free'
  | 'freemium'
  | 'free-trial'
  | 'paid'
  | 'open-source'
  | 'unknown';

export type AccountRequirement =
  | 'none'
  | 'optional'
  | 'required'
  | 'varies';

export interface DiscoverTool {
  id: string;
  slug: string;
  name: string;
  company: string;
  tagline: string;
  description: string;
  officialUrl: string;
  pricingUrl?: string;
  privacyUrl?: string;
  termsUrl?: string;
  repoUrl?: string;
  primaryCategory: DiscoverCategoryId;
  secondaryCategories: DiscoverCategoryId[];
  tags: string[];
  productType: ProductType[];
  platforms: ProductPlatform[];
  pricingModel: PricingModel;
  pricingSummary: string;
  pricingCheckedAt: string;
  openSourceLicense?: string;
  accountRequired: AccountRequirement;
  offlineSupport: 'yes' | 'partial' | 'no' | 'unknown';
  processingNote: string;
  useCases: string[];
  features: string[];
  limitations: string[];
  whatItDoesNotDo: string;
  bestFit: string;
  learningCurve: 'Easy' | 'Moderate' | 'Steep';
  alternatives: string[]; // slugs of other DiscoverTool entries
  relatedGuideSlugs: string[];
  relatedUvoraStudioPaths: string[];
  productStatus: 'active' | 'beta' | 'discontinued' | 'acquired' | 'unknown';
  firstListedAt: string;
  lastVerifiedAt: string;
  confidence: VerificationConfidence;
  sources: EditorialSource[];
  status: EditorialStatus;
}

export interface DiscoverCollection {
  id: string;
  slug: string;
  title: string;
  summary: string;
  audience: string;
  toolSlugs: string[];
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* 2. HOW-TO — Original practical tutorial library                            */
/* -------------------------------------------------------------------------- */

export type HowToCluster =
  | 'File & Document Workflows'
  | 'AI Literacy'
  | 'Developer Basics'
  | 'Image & Media'
  | 'Digital Safety';

export type HowToDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface HowToStep {
  id: string;
  title: string;
  instruction: string;
  tip?: string;
  commandOrSnippet?: string;
  expectedOutcome?: string;
}

export interface HowToTroubleshootingItem {
  issue: string;
  solution: string;
}

export interface HowToGuide {
  id: string;
  slug: string;
  title: string;
  shortAnswer: string;
  cluster: HowToCluster;
  tags: string[];
  audience: string;
  difficulty: HowToDifficulty;
  estimatedMinutes: number;
  prerequisites: string[];
  requiredTools: string[];
  costAndPrivacyNote: string;
  steps: HowToStep[];
  expectedResult: string;
  commonMistakes: string[];
  troubleshooting: HowToTroubleshootingItem[];
  alternativeMethods: string[];
  warnings?: string[];
  relatedUvoraTools: Array<{ label: string; to: string; note: string }>;
  relatedDiscoverSlugs: string[];
  relatedGuideSlugs: string[];
  relatedExplainerSlugs: string[];
  sources: EditorialSource[];
  authorId: string;
  reviewerId: string;
  publishedAt: string;
  reviewedAt: string;
  updateNote?: string;
  status: EditorialStatus;
}

/* -------------------------------------------------------------------------- */
/* 3. TECH — Curated editorial technology publication                         */
/* -------------------------------------------------------------------------- */

export type TechTopic =
  | 'Web Platform & Browsers'
  | 'AI & Research'
  | 'Security & Privacy'
  | 'Document & Media Standards'
  | 'Open Source & Dev Tools'
  | 'India Tech Ecosystem';

export type TechArticleType =
  | 'Briefing'
  | 'Analysis'
  | 'Standards Update'
  | 'Security Explainer'
  | 'Open-Source Spotlight'
  | 'Roundup';

export interface TechArticle {
  id: string;
  slug: string;
  headline: string;
  dek: string;
  topic: TechTopic;
  articleType: TechArticleType;
  tags: string[];
  featured: boolean;
  publishedAt: string; // ISO date YYYY-MM-DD or timestamp
  publishedDisplay: string;
  updatedAt?: string;
  authorId: string;
  editorId: string;
  whatHappened: string[];
  confirmedFacts: string[];
  whatIsUnknown: string[];
  whyItMatters: string[];
  whoIsAffected: string;
  primarySources: EditorialSource[];
  secondarySources: EditorialSource[];
  relatedDiscoverSlugs: string[];
  relatedExplainerSlugs: string[];
  relatedGuideSlugs: string[];
  correctionLog: CorrectionNote[];
  status: EditorialStatus;
}

/* -------------------------------------------------------------------------- */
/* 4. EXPLAINERS & RESEARCH — Evergreen educational library                   */
/* -------------------------------------------------------------------------- */

export type ExplainerTopic =
  | 'Privacy & Browser Architecture'
  | 'AI Literacy'
  | 'Web & Software Foundations'
  | 'Media & File Formats'
  | 'Open Source & Licensing';

export interface ExplainerSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  calloutTitle?: string;
  calloutText?: string;
}

export interface ExplainerGlossaryTerm {
  term: string;
  definition: string;
}

export interface ExplainerArticle {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  topic: ExplainerTopic;
  tags: string[];
  readingMinutes: number;
  abstract: string;
  keyTakeaways: string[];
  sections: ExplainerSection[];
  glossary: ExplainerGlossaryTerm[];
  methodologyAndLimitations: string;
  sources: EditorialSource[];
  relatedDiscoverSlugs: string[];
  relatedGuideSlugs: string[];
  relatedTechSlugs: string[];
  relatedUvoraTools: Array<{ label: string; to: string }>;
  authorId: string;
  reviewerId: string;
  researchDate: string;
  publishedAt: string;
  updatedAt: string;
  status: EditorialStatus;
}

/* -------------------------------------------------------------------------- */
/* 5. UNIFIED SEARCH RESULT                                                   */
/* -------------------------------------------------------------------------- */

export type KnowledgeItemKind =
  | 'studio-tool'
  | 'discover-tool'
  | 'how-to'
  | 'tech'
  | 'explainer';

export interface UnifiedKnowledgeSearchItem {
  id: string;
  kind: KnowledgeItemKind;
  title: string;
  summary: string;
  categoryLabel: string;
  path: string;
  meta: string;
  tags: string[];
  score: number;
}
