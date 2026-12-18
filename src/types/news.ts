export type UserRole =
  | 'SUPER_ADMIN'
  | 'EDITOR_IN_CHIEF'
  | 'NEWS_EDITOR'
  | 'PROVINCIAL_EDITOR'
  | 'DISTRICT_REPORTER'
  | 'REPORTER'
  | 'MEDIA_CONTRIBUTOR'
  | 'FACT_CHECKER';

export type ArticleStatus =
  | 'draft'
  | 'pending_review'
  | 'fact_check'
  | 'scheduled'
  | 'published'
  | 'archived';

export type VerificationStatus = 'प्रमाणित' | 'समीक्षाधीन' | 'अपडेट गरिएको';

export interface GalleryItem {
  url: string;
  caption: string;
  credit: string;
  isIllustrative: boolean;
}

export interface Article {
  id: number;
  slug: string;
  originalHeadline: string;
  nepaliHeadline: string;
  subheadline: string;
  summary: string;
  body: string;
  originalSource: string;
  originalUrl: string;
  originalAuthor: string;
  reporterId?: number | null;
  category: string;
  provinceId: string;
  districtId: string;
  municipality: string;
  locality: string;
  featuredImage: string;
  imageCaption: string;
  imageSource: string;
  imageCredit: string;
  imageLicense: string;
  isIllustrativeImage: boolean;
  gallery: GalleryItem[];
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  status: ArticleStatus;
  verificationStatus: VerificationStatus;
  isBreaking: boolean;
  breakingPriority: number;
  breakingExpiresAt?: string | null;
  isFeatured: boolean;
  isNational: boolean;
  isInvestigative: boolean;
  isOpinion: boolean;
  videoEmbedUrl?: string | null;
  views: number;
  publishedAt: string;
  eventDate?: string | null;
  collectedAt: string;
  updatedAt: string;
  createdAt: string;
}

export interface ArticleVersion {
  id: number;
  articleId: number;
  nepaliHeadline: string;
  summary: string;
  body: string;
  editorName: string;
  note: string;
  createdAt: string;
}

export interface EditorialLog {
  id: number;
  articleId?: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface NewsUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  provinceId: string;
  districtId: string;
  bio: string;
  active: boolean;
  createdAt: string;
}

export interface Advertisement {
  id: number;
  title: string;
  placement:
    | 'homepage_top'
    | 'header'
    | 'sidebar'
    | 'between_sections'
    | 'article_page'
    | 'provincial_page'
    | 'footer';
  imageUrl: string;
  destinationUrl: string;
  sponsorName: string;
  startDate: string;
  endDate: string;
  active: boolean;
  clicks: number;
  impressions: number;
}

export interface CommentItem {
  id: number;
  articleId: number;
  authorName: string;
  body: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface MediaAsset {
  id: number;
  title: string;
  url: string;
  credit: string;
  source: string;
  license: string;
  isIllustrative: boolean;
  createdAt: string;
}

export interface RssSource {
  id: number;
  name: string;
  feedUrl: string;
  defaultCategory: string;
  defaultProvinceId: string;
  active: boolean;
  lastFetchedAt?: string | null;
}

export interface RssInboxItem {
  id: number;
  sourceName: string;
  originalTitle: string;
  originalUrl: string;
  pubDate: string;
  snippet: string;
  author: string;
  suggestedCategory: string;
  suggestedProvinceId: string;
  status: 'new' | 'imported' | 'dismissed';
  fetchedAt: string;
}

export interface PolicyPage {
  slug: string;
  titleNp: string;
  titleEn: string;
  content: string;
  updatedAt: string;
}

export interface SiteSettings {
  publicationNameNp: string;
  publicationNameEn: string;
  tagline: string;
  primaryNavy: string;
  breakingRed: string;
  accentGold: string;
  contactEmail: string;
  contactPhone: string;
  officeAddress: string;
  facebookUrl: string;
  xUrl: string;
  youtubeUrl: string;
  sections: {
    breaking: boolean;
    national: boolean;
    provinces: boolean;
    politics: boolean;
    economy: boolean;
    society: boolean;
    investigative: boolean;
    opinion: boolean;
    sports: boolean;
    culture: boolean;
    multimedia: boolean;
    mostRead: boolean;
  };
  policies: Record<string, PolicyPage>;
}

export interface WeatherCity {
  city: string;
  cityNp: string;
  temperatureC: number;
  conditionNp: string;
}
