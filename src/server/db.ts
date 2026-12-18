import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_NEWS_SEED } from '../data/initialNewsSeed.ts';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultSettings.ts';
import type {
  Advertisement,
  Article,
  ArticleStatus,
  ArticleVersion,
  CommentItem,
  EditorialLog,
  MediaAsset,
  NewsUser,
  RssInboxItem,
  RssSource,
  SiteSettings,
  UserRole,
} from '../types/news.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'newsroom.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  seedInitialData(db);
  dbInstance = db;
  return db;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      province_id TEXT NOT NULL DEFAULT '',
      district_id TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      original_headline TEXT NOT NULL DEFAULT '',
      nepali_headline TEXT NOT NULL,
      subheadline TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      original_source TEXT NOT NULL,
      original_url TEXT NOT NULL DEFAULT '',
      original_author TEXT NOT NULL DEFAULT '',
      reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      category TEXT NOT NULL,
      province_id TEXT NOT NULL DEFAULT 'bagmati',
      district_id TEXT NOT NULL DEFAULT 'kathmandu',
      municipality TEXT NOT NULL DEFAULT '',
      locality TEXT NOT NULL DEFAULT '',
      featured_image TEXT NOT NULL DEFAULT '',
      image_caption TEXT NOT NULL DEFAULT '',
      image_source TEXT NOT NULL DEFAULT '',
      image_credit TEXT NOT NULL DEFAULT '',
      image_license TEXT NOT NULL DEFAULT '',
      is_illustrative_image INTEGER NOT NULL DEFAULT 1,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      tags_json TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      verification_status TEXT NOT NULL DEFAULT 'प्रमाणित',
      is_breaking INTEGER NOT NULL DEFAULT 0,
      breaking_priority INTEGER NOT NULL DEFAULT 0,
      breaking_expires_at TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_national INTEGER NOT NULL DEFAULT 0,
      is_investigative INTEGER NOT NULL DEFAULT 0,
      is_opinion INTEGER NOT NULL DEFAULT 0,
      video_embed_url TEXT,
      views INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL,
      event_date TEXT,
      collected_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS article_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
      nepali_headline TEXT NOT NULL,
      summary TEXT NOT NULL,
      body TEXT NOT NULL,
      editor_name TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS editorial_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id INTEGER REFERENCES articles(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_library (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      credit TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT '',
      license TEXT NOT NULL DEFAULT '',
      is_illustrative INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS advertisements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      placement TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      destination_url TEXT NOT NULL DEFAULT '',
      sponsor_name TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      clicks INTEGER NOT NULL DEFAULT 0,
      impressions INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      active INTEGER NOT NULL DEFAULT 1,
      subscribed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rss_sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      feed_url TEXT NOT NULL UNIQUE,
      default_category TEXT NOT NULL DEFAULT 'राष्ट्रिय',
      default_province_id TEXT NOT NULL DEFAULT 'bagmati',
      active INTEGER NOT NULL DEFAULT 1,
      last_fetched_at TEXT
    );

    CREATE TABLE IF NOT EXISTS rss_inbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_name TEXT NOT NULL,
      original_title TEXT NOT NULL,
      original_url TEXT NOT NULL UNIQUE,
      pub_date TEXT NOT NULL,
      snippet TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL DEFAULT '',
      suggested_category TEXT NOT NULL DEFAULT 'राष्ट्रिय',
      suggested_province_id TEXT NOT NULL DEFAULT 'bagmati',
      status TEXT NOT NULL DEFAULT 'new',
      fetched_at TEXT NOT NULL
    );
  `);
}

function seedInitialData(db: DatabaseSync) {
  const now = new Date().toISOString();

  // Settings
  const existingSettings = db.prepare('SELECT key FROM site_settings WHERE key = ?').get('main');
  if (!existingSettings) {
    db.prepare('INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'main',
      JSON.stringify(DEFAULT_SITE_SETTINGS),
      now
    );
  }

  // Articles
  const articleCountRow = db.prepare('SELECT COUNT(*) as cnt FROM articles').get() as { cnt: number };
  if (articleCountRow.cnt === 0) {
    const insertArticle = db.prepare(`
      INSERT INTO articles (
        slug, original_headline, nepali_headline, subheadline, summary, body,
        original_source, original_url, original_author, category, province_id, district_id,
        municipality, locality, featured_image, image_caption, image_source, image_credit,
        image_license, is_illustrative_image, gallery_json, tags_json, seo_title, seo_description,
        status, verification_status, is_breaking, breaking_priority, is_featured, is_national,
        is_investigative, is_opinion, views, published_at, event_date, collected_at, updated_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of INITIAL_NEWS_SEED) {
      const gallery = item.featuredImage
        ? [
            {
              url: item.featuredImage,
              caption: item.imageCaption,
              credit: item.imageCredit,
              isIllustrative: item.isIllustrativeImage,
            },
          ]
        : [];
      insertArticle.run(
        item.slug,
        item.originalHeadline,
        item.nepaliHeadline,
        item.subheadline,
        item.summary,
        item.body,
        item.originalSource,
        item.originalUrl,
        item.originalAuthor,
        item.category,
        item.provinceId,
        item.districtId,
        item.municipality,
        item.locality,
        item.featuredImage,
        item.imageCaption,
        item.imageSource,
        item.imageCredit,
        item.imageLicense,
        item.isIllustrativeImage ? 1 : 0,
        JSON.stringify(gallery),
        JSON.stringify(item.tags),
        item.nepaliHeadline,
        item.summary.slice(0, 155),
        'published',
        'प्रमाणित',
        item.isBreaking ? 1 : 0,
        item.breakingPriority,
        item.isFeatured ? 1 : 0,
        item.isNational ? 1 : 0,
        item.isInvestigative ? 1 : 0,
        item.isOpinion ? 1 : 0,
        0, // Real views start at 0 — never fabricated
        item.publishedAt,
        item.eventDate,
        now,
        now,
        now
      );
    }
  }

  // Media Library
  const mediaCountRow = db.prepare('SELECT COUNT(*) as cnt FROM media_library').get() as { cnt: number };
  if (mediaCountRow.cnt === 0) {
    const mediaSeeds = [
      {
        title: 'सिंहदरबार तथा संघीय संसद् भवन (प्रतीकात्मक तस्बिर)',
        url: '/src/assets/images/nepal_parliament_kathmandu_1797307005077.jpg',
        credit: 'प्रतीकात्मक तस्बिर',
        source: 'नेपाल समाचार फोटो डेस्क',
        license: 'सम्पादकीय प्रयोग',
      },
      {
        title: 'हिमाली नदी करिडोर र सडक पूर्वाधार (प्रतीकात्मक तस्बिर)',
        url: '/src/assets/images/nepal_himalaya_infrastructure_1797307005697.jpg',
        credit: 'प्रतीकात्मक तस्बिर',
        source: 'नेपाल समाचार फोटो डेस्क',
        license: 'सम्पादकीय प्रयोग',
      },
      {
        title: 'काठमाडौँ बैंकिङ तथा व्यापारिक क्षेत्र (प्रतीकात्मक तस्बिर)',
        url: '/src/assets/images/nepal_economy_kathmandu_1797307004170.jpg',
        credit: 'प्रतीकात्मक तस्बिर',
        source: 'नेपाल समाचार फोटो डेस्क',
        license: 'सम्पादकीय प्रयोग',
      },
      {
        title: 'पहाडी सुन्तला बगैँचा र कृषि (प्रतीकात्मक तस्बिर)',
        url: '/src/assets/images/nepal_agriculture_terai_1797307008572.jpg',
        credit: 'प्रतीकात्मक तस्बिर',
        source: 'नेपाल समाचार फोटो डेस्क',
        license: 'सम्पादकीय प्रयोग',
      },
      {
        title: 'नेपाली क्रिकेट मैदान (प्रतीकात्मक तस्बिर)',
        url: '/src/assets/images/nepal_cricket_stadium_1797307007199.jpg',
        credit: 'प्रतीकात्मक तस्बिर',
        source: 'नेपाल समाचार फोटो डेस्क',
        license: 'सम्पादकीय प्रयोग',
      },
      {
        title: 'जनकपुरधाम जानकी मन्दिर प्राङ्गण (प्रतीकात्मक तस्बिर)',
        url: '/src/assets/images/nepal_janakpur_heritage_1797307007463.jpg',
        credit: 'प्रतीकात्मक तस्बिर',
        source: 'नेपाल समाचार फोटो डेस्क',
        license: 'सम्पादकीय प्रयोग',
      },
    ];
    const stmt = db.prepare(
      'INSERT OR IGNORE INTO media_library (title, url, credit, source, license, is_illustrative, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
    );
    for (const m of mediaSeeds) {
      stmt.run(m.title, m.url, m.credit, m.source, m.license, now);
    }
  }

  // RSS Sources
  const rssCountRow = db.prepare('SELECT COUNT(*) as cnt FROM rss_sources').get() as { cnt: number };
  if (rssCountRow.cnt === 0) {
    const feeds = [
      { name: 'OnlineKhabar', url: 'https://www.onlinekhabar.com/feed', cat: 'राष्ट्रिय', prov: 'bagmati' },
      { name: 'Setopati', url: 'https://www.setopati.com/feed', cat: 'राजनीति', prov: 'bagmati' },
      { name: 'Ratopati', url: 'https://www.ratopati.com/feed', cat: 'समाज', prov: 'bagmati' },
      { name: 'Khabarhub', url: 'https://khabarhub.com/feed', cat: 'राष्ट्रिय', prov: 'bagmati' },
      { name: 'Khabarhub English', url: 'https://english.khabarhub.com/feed', cat: 'अर्थतन्त्र', prov: 'bagmati' },
      { name: 'OnlineKhabar English', url: 'https://english.onlinekhabar.com/feed', cat: 'समाज', prov: 'bagmati' },
    ];
    const stmt = db.prepare(
      'INSERT OR IGNORE INTO rss_sources (name, feed_url, default_category, default_province_id, active) VALUES (?, ?, ?, ?, 1)'
    );
    for (const f of feeds) {
      stmt.run(f.name, f.url, f.cat, f.prov);
    }
  }

  // Sponsored Notices / Ad Slots (Public Interest & Journalism Education)
  const adCountRow = db.prepare('SELECT COUNT(*) as cnt FROM advertisements').get() as { cnt: number };
  if (adCountRow.cnt === 0) {
    const ads = [
      {
        title: 'नेपाल पत्रकारिता अध्ययन तथा तथ्यजाँच सचेतना अभियान',
        placement: 'homepage_top',
        sponsor: 'जनसरोकार सूचना डेस्क',
        dest: '#about',
      },
      {
        title: 'सातै प्रदेशका स्थानीय विकास तथा कृषि सूचना सञ्जाल',
        placement: 'sidebar',
        sponsor: 'प्रादेशिक आर्थिक मञ्च',
        dest: '#provinces',
      },
      {
        title: 'डिजिटल साक्षरता र सुरक्षित अनलाइन सूचना प्रयोग मार्गदर्शन',
        placement: 'between_sections',
        sponsor: 'सञ्चार प्रविधि सचेतना',
        dest: '#policy-editorial',
      },
      {
        title: 'सत्यतथ्य समाचार र स्रोत पारदर्शिताको पाठक अभियान',
        placement: 'article_page',
        sponsor: 'नेपाल समाचार पाठक मञ्च',
        dest: '#policy-corrections',
      },
    ];
    const stmt = db.prepare(
      'INSERT INTO advertisements (title, placement, image_url, destination_url, sponsor_name, start_date, end_date, active, clicks, impressions) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, 0)'
    );
    for (const a of ads) {
      stmt.run(a.title, a.placement, '', a.dest, a.sponsor, '2026-12-01', '2027-12-31');
    }
  }
}

export function mapArticleRow(row: Record<string, unknown>): Article {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    originalHeadline: String(row.original_headline || ''),
    nepaliHeadline: String(row.nepali_headline),
    subheadline: String(row.subheadline || ''),
    summary: String(row.summary || ''),
    body: String(row.body || ''),
    originalSource: String(row.original_source || ''),
    originalUrl: String(row.original_url || ''),
    originalAuthor: String(row.original_author || ''),
    reporterId: row.reporter_id != null ? Number(row.reporter_id) : null,
    category: String(row.category),
    provinceId: String(row.province_id || 'bagmati'),
    districtId: String(row.district_id || 'kathmandu'),
    municipality: String(row.municipality || ''),
    locality: String(row.locality || ''),
    featuredImage: String(row.featured_image || ''),
    imageCaption: String(row.image_caption || ''),
    imageSource: String(row.image_source || ''),
    imageCredit: String(row.image_credit || ''),
    imageLicense: String(row.image_license || ''),
    isIllustrativeImage: Boolean(row.is_illustrative_image),
    gallery: safeParseJson(String(row.gallery_json || '[]'), []),
    tags: safeParseJson(String(row.tags_json || '[]'), []),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    status: String(row.status) as ArticleStatus,
    verificationStatus: String(row.verification_status || 'प्रमाणित') as Article['verificationStatus'],
    isBreaking: Boolean(row.is_breaking),
    breakingPriority: Number(row.breaking_priority || 0),
    breakingExpiresAt: row.breaking_expires_at ? String(row.breaking_expires_at) : null,
    isFeatured: Boolean(row.is_featured),
    isNational: Boolean(row.is_national),
    isInvestigative: Boolean(row.is_investigative),
    isOpinion: Boolean(row.is_opinion),
    videoEmbedUrl: row.video_embed_url ? String(row.video_embed_url) : null,
    views: Number(row.views || 0),
    publishedAt: String(row.published_at),
    eventDate: row.event_date ? String(row.event_date) : null,
    collectedAt: String(row.collected_at),
    updatedAt: String(row.updated_at),
    createdAt: String(row.created_at),
  };
}

export function mapUserRow(row: Record<string, unknown>): NewsUser {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role) as UserRole,
    provinceId: String(row.province_id || ''),
    districtId: String(row.district_id || ''),
    bio: String(row.bio || ''),
    active: Boolean(row.active),
    createdAt: String(row.created_at),
  };
}

export function mapAdRow(row: Record<string, unknown>): Advertisement {
  return {
    id: Number(row.id),
    title: String(row.title),
    placement: String(row.placement) as Advertisement['placement'],
    imageUrl: String(row.image_url || ''),
    destinationUrl: String(row.destination_url || ''),
    sponsorName: String(row.sponsor_name || ''),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    active: Boolean(row.active),
    clicks: Number(row.clicks || 0),
    impressions: Number(row.impressions || 0),
  };
}

export function mapCommentRow(row: Record<string, unknown>): CommentItem {
  return {
    id: Number(row.id),
    articleId: Number(row.article_id),
    authorName: String(row.author_name),
    body: String(row.body),
    status: String(row.status) as CommentItem['status'],
    createdAt: String(row.created_at),
  };
}

export function mapMediaRow(row: Record<string, unknown>): MediaAsset {
  return {
    id: Number(row.id),
    title: String(row.title),
    url: String(row.url),
    credit: String(row.credit || ''),
    source: String(row.source || ''),
    license: String(row.license || ''),
    isIllustrative: Boolean(row.is_illustrative),
    createdAt: String(row.created_at),
  };
}

export function mapRssSourceRow(row: Record<string, unknown>): RssSource {
  return {
    id: Number(row.id),
    name: String(row.name),
    feedUrl: String(row.feed_url),
    defaultCategory: String(row.default_category),
    defaultProvinceId: String(row.default_province_id),
    active: Boolean(row.active),
    lastFetchedAt: row.last_fetched_at ? String(row.last_fetched_at) : null,
  };
}

export function mapRssInboxRow(row: Record<string, unknown>): RssInboxItem {
  return {
    id: Number(row.id),
    sourceName: String(row.source_name),
    originalTitle: String(row.original_title),
    originalUrl: String(row.original_url),
    pubDate: String(row.pub_date),
    snippet: String(row.snippet || ''),
    author: String(row.author || ''),
    suggestedCategory: String(row.suggested_category),
    suggestedProvinceId: String(row.suggested_province_id),
    status: String(row.status) as RssInboxItem['status'],
    fetchedAt: String(row.fetched_at),
  };
}

export function mapVersionRow(row: Record<string, unknown>): ArticleVersion {
  return {
    id: Number(row.id),
    articleId: Number(row.article_id),
    nepaliHeadline: String(row.nepali_headline),
    summary: String(row.summary),
    body: String(row.body),
    editorName: String(row.editor_name),
    note: String(row.note || ''),
    createdAt: String(row.created_at),
  };
}

export function mapLogRow(row: Record<string, unknown>): EditorialLog {
  return {
    id: Number(row.id),
    articleId: row.article_id != null ? Number(row.article_id) : null,
    actorName: String(row.actor_name),
    actorRole: String(row.actor_role),
    action: String(row.action),
    details: String(row.details || ''),
    createdAt: String(row.created_at),
  };
}

export function getSiteSettings(db: DatabaseSync): SiteSettings {
  const row = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get('main') as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_SITE_SETTINGS;
  return safeParseJson(row.value_json, DEFAULT_SITE_SETTINGS);
}

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
