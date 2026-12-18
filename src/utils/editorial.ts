import type { Article, ArticleStatus, UserRole } from '../types/news.ts';
import { PROVINCES } from '../data/nepalGeography.ts';

export interface ArticleSearchFilters {
  query?: string;
  category?: string;
  provinceId?: string;
  districtId?: string;
  municipality?: string;
  source?: string;
  dateFrom?: string;
  dateTo?: string;
  nationalOnly?: boolean;
  sortBy?: 'recent' | 'popular';
}

export function sanitizeUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/') || trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function filterArticles(articles: Article[], filters: ArticleSearchFilters): Article[] {
  const q = (filters.query || '').trim().toLowerCase();
  const filtered = articles.filter((a) => {
    if (a.status !== 'published') return false;
    if (filters.nationalOnly && !a.isNational) return false;
    if (filters.category && a.category !== filters.category) return false;
    if (filters.provinceId && a.provinceId !== filters.provinceId) return false;
    if (filters.districtId && a.districtId !== filters.districtId) return false;
    if (filters.municipality && !a.municipality.toLowerCase().includes(filters.municipality.toLowerCase())) {
      return false;
    }
    if (filters.source && a.originalSource !== filters.source) return false;

    if (filters.dateFrom) {
      const fromMs = Date.parse(filters.dateFrom);
      if (!Number.isNaN(fromMs) && Date.parse(a.publishedAt) < fromMs) return false;
    }
    if (filters.dateTo) {
      const toMs = Date.parse(filters.dateTo) + 86400000 - 1;
      if (!Number.isNaN(toMs) && Date.parse(a.publishedAt) > toMs) return false;
    }

    if (q) {
      const haystack = [
        a.nepaliHeadline,
        a.originalHeadline,
        a.subheadline,
        a.summary,
        a.body,
        a.category,
        a.originalSource,
        a.originalAuthor,
        a.municipality,
        a.locality,
        ...(a.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (filters.sortBy === 'popular') {
      if (b.views !== a.views) return b.views - a.views;
    }
    return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  });
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateArticleInput(input: Partial<Article>): ValidationResult {
  const errors: string[] = [];
  if (!input.nepaliHeadline || input.nepaliHeadline.trim().length < 5) {
    errors.push('नेपाली शीर्षक कम्तीमा ५ अक्षरको हुनुपर्छ।');
  }
  if (!input.summary || input.summary.trim().length < 15) {
    errors.push('संक्षिप्त सारांश कम्तीमा १५ अक्षरको हुनुपर्छ।');
  }
  if (!input.category || !input.category.trim()) {
    errors.push('समाचारको विधा छनोट गर्नुपर्छ।');
  }
  if (!input.originalSource || !input.originalSource.trim()) {
    errors.push('समाचार स्रोत वा प्रकाशन उल्लेख गर्नुपर्छ।');
  }
  if (input.originalUrl && !sanitizeUrl(input.originalUrl)) {
    errors.push('मान्य मूल समाचार URL (http/https) मात्र राख्नुहोस्।');
  }
  return { valid: errors.length === 0, errors };
}

export function canTransitionStatus(
  role: UserRole,
  _fromStatus: ArticleStatus,
  toStatus: ArticleStatus
): boolean {
  if (role === 'SUPER_ADMIN' || role === 'EDITOR_IN_CHIEF') return true;
  if (role === 'NEWS_EDITOR' || role === 'PROVINCIAL_EDITOR') {
    return ['draft', 'pending_review', 'fact_check', 'scheduled', 'published', 'archived'].includes(toStatus);
  }
  if (role === 'FACT_CHECKER') {
    return ['pending_review', 'fact_check', 'draft'].includes(toStatus);
  }
  if (role === 'REPORTER' || role === 'DISTRICT_REPORTER') {
    return ['draft', 'pending_review'].includes(toStatus);
  }
  if (role === 'MEDIA_CONTRIBUTOR') {
    return ['draft'].includes(toStatus);
  }
  return false;
}

export function getProvincesWithCounts(articles: Article[]) {
  const published = articles.filter((a) => a.status === 'published');
  return PROVINCES.map((prov) => ({
    ...prov,
    count: published.filter((a) => a.provinceId === prov.id).length,
  }));
}

export function deduplicateFeedItems<T extends { originalUrl: string; originalTitle: string }>(
  existingUrls: Set<string>,
  incomingItems: T[]
): T[] {
  const seen = new Set<string>(Array.from(existingUrls).map((u) => u.trim().toLowerCase()));
  const unique: T[] = [];
  for (const item of incomingItems) {
    const normalized = item.originalUrl.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    unique.push(item);
  }
  return unique;
}

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  if (!h) return true;
  if (h === 'localhost' || h === '::1' || h.endsWith('.local')) return true;
  if (/^127\./.test(h)) return true;
  if (/^10\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^169\.254\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  return false;
}
