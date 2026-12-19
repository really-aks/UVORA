import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
} from '../../lib/files/core';
import type { UnifiedKnowledgeSearchItem } from '../../types/knowledge';
import {
  DISCOVER_CATEGORIES,
  KNOWLEDGE_VERIFIED_DATE,
  ACCOUNT_REQUIREMENT_LABELS,
  PRICING_MODEL_LABELS,
  getAuthorById,
  getDiscoverCategory,
} from './taxonomy';
import {
  DISCOVER_COLLECTIONS,
  DISCOVER_TOOLS,
  getDiscoverAlternatives,
  getDiscoverToolBySlug,
  getDiscoverToolsByCategory,
} from './discoverTools';
import {
  HOW_TO_CLUSTERS,
  HOW_TO_GUIDES,
  getHowToGuideBySlug,
  getHowToGuidesByCluster,
} from './howToGuides';
import {
  TECH_ARTICLES,
  TECH_TOPICS,
  getTechArticleBySlug,
  getTechArticlesByTopic,
} from './techArticles';
import {
  EXPLAINER_ARTICLES,
  EXPLAINER_TOPICS,
  getExplainerBySlug,
  getExplainersByTopic,
} from './explainers';

export {
  KNOWLEDGE_VERIFIED_DATE,
  DISCOVER_CATEGORIES,
  DISCOVER_COLLECTIONS,
  DISCOVER_TOOLS,
  HOW_TO_CLUSTERS,
  HOW_TO_GUIDES,
  TECH_TOPICS,
  TECH_ARTICLES,
  EXPLAINER_TOPICS,
  EXPLAINER_ARTICLES,
  ACCOUNT_REQUIREMENT_LABELS,
  PRICING_MODEL_LABELS,
  getAuthorById,
  getDiscoverCategory,
  getDiscoverToolBySlug,
  getDiscoverToolsByCategory,
  getDiscoverAlternatives,
  getHowToGuideBySlug,
  getHowToGuidesByCluster,
  getTechArticleBySlug,
  getTechArticlesByTopic,
  getExplainerBySlug,
  getExplainersByTopic,
};

function scoreTextMatch(queryLower: string, tokens: string[], fields: Array<{ text: string; weight: number }>): number {
  let score = 0;
  for (const field of fields) {
    const lower = field.text.toLowerCase();
    if (!lower) continue;
    if (lower === queryLower) {
      score += field.weight * 3;
    } else if (lower.includes(queryLower)) {
      score += field.weight * 1.8;
    }
    for (const token of tokens) {
      if (token.length < 2) continue;
      if (lower.includes(token)) {
        score += field.weight * 0.6;
      }
    }
  }
  return score;
}

/**
 * Unified client-side search across ALL 5 UVORA V1 content ecosystems:
 * File Studio tools, Discover directory profiles, How-To guides, Tech briefings, and Explainers.
 */
export function searchKnowledgeEcosystem(rawQuery: string): UnifiedKnowledgeSearchItem[] {
  const query = rawQuery.trim().toLowerCase();
  const tokens = query ? query.split(/\s+/).filter(Boolean) : [];

  const items: UnifiedKnowledgeSearchItem[] = [];

  // 1. Active File Studio tools (17)
  for (const tool of ACTIVE_FILE_STUDIO_PRODUCTS) {
    const cat = FILE_STUDIO_CATEGORIES.find((c) => c.id === tool.subcategoryId);
    const categoryLabel = cat ? cat.label : 'File Studio';
    const score = query
      ? scoreTextMatch(query, tokens, [
          { text: tool.title, weight: 10 },
          { text: categoryLabel, weight: 4 },
          { text: tool.summary, weight: 5 },
          { text: tool.inputFormatsLabel, weight: 6 },
          { text: tool.acceptedFormats.join(' '), weight: 6 },
          { text: tool.searchKeywords.join(' '), weight: 5 },
        ])
      : 10;

    if (!query || score > 0) {
      items.push({
        id: `studio:${tool.id}`,
        kind: 'studio-tool',
        title: tool.title,
        summary: tool.summary,
        categoryLabel,
        path: tool.routePath,
        meta: 'Browser-local · File Studio',
        tags: [...tool.searchKeywords],
        score: score + (query ? 2 : 0),
      });
    }
  }

  // 2. Discover directory profiles (30)
  for (const tool of DISCOVER_TOOLS) {
    const cat = getDiscoverCategory(tool.primaryCategory);
    const score = query
      ? scoreTextMatch(query, tokens, [
          { text: tool.name, weight: 10 },
          { text: tool.company, weight: 5 },
          { text: tool.tagline, weight: 6 },
          { text: tool.description, weight: 4 },
          { text: cat.label, weight: 4 },
          { text: tool.tags.join(' '), weight: 6 },
          { text: tool.platforms.join(' '), weight: 3 },
          { text: tool.pricingModel, weight: 3 },
        ])
      : 8;

    if (!query || score > 0) {
      items.push({
        id: `discover:${tool.slug}`,
        kind: 'discover-tool',
        title: tool.name,
        summary: tool.tagline,
        categoryLabel: cat.shortLabel,
        path: `/discover/${tool.slug}`,
        meta: `${PRICING_MODEL_LABELS[tool.pricingModel]} · Checked ${tool.lastVerifiedAt}`,
        tags: [...tool.tags],
        score,
      });
    }
  }

  // 3. How-To Guides (11)
  for (const guide of HOW_TO_GUIDES) {
    const score = query
      ? scoreTextMatch(query, tokens, [
          { text: guide.title, weight: 10 },
          { text: guide.shortAnswer, weight: 5 },
          { text: guide.cluster, weight: 4 },
          { text: guide.tags.join(' '), weight: 6 },
        ])
      : 7;

    if (!query || score > 0) {
      items.push({
        id: `howto:${guide.slug}`,
        kind: 'how-to',
        title: guide.title,
        summary: guide.shortAnswer,
        categoryLabel: guide.cluster,
        path: `/how-to/${guide.slug}`,
        meta: `${guide.difficulty} · ${guide.estimatedMinutes} min`,
        tags: [...guide.tags],
        score,
      });
    }
  }

  // 4. Tech Briefings (6)
  for (const article of TECH_ARTICLES) {
    const score = query
      ? scoreTextMatch(query, tokens, [
          { text: article.headline, weight: 10 },
          { text: article.dek, weight: 5 },
          { text: article.topic, weight: 4 },
          { text: article.tags.join(' '), weight: 5 },
        ])
      : 6;

    if (!query || score > 0) {
      items.push({
        id: `tech:${article.slug}`,
        kind: 'tech',
        title: article.headline,
        summary: article.dek,
        categoryLabel: article.topic,
        path: `/tech/${article.slug}`,
        meta: `${article.articleType} · ${article.publishedDisplay}`,
        tags: [...article.tags],
        score,
      });
    }
  }

  // 5. Explainers & Research (7)
  for (const exp of EXPLAINER_ARTICLES) {
    const score = query
      ? scoreTextMatch(query, tokens, [
          { text: exp.title, weight: 10 },
          { text: exp.subtitle, weight: 5 },
          { text: exp.abstract, weight: 4 },
          { text: exp.topic, weight: 4 },
          { text: exp.tags.join(' '), weight: 5 },
        ])
      : 5;

    if (!query || score > 0) {
      items.push({
        id: `explainer:${exp.slug}`,
        kind: 'explainer',
        title: exp.title,
        summary: exp.subtitle,
        categoryLabel: exp.topic,
        path: `/explainers/${exp.slug}`,
        meta: `Explainer · ${exp.readingMinutes} min read`,
        tags: [...exp.tags],
        score,
      });
    }
  }

  return items.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}
