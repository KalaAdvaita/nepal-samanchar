import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  getDb,
  getSiteSettings,
  hashPassword,
  mapAdRow,
  mapArticleRow,
  mapCommentRow,
  mapLogRow,
  mapMediaRow,
  mapRssInboxRow,
  mapRssSourceRow,
  mapUserRow,
  mapVersionRow,
  verifyPassword,
} from './src/server/db.ts';
import { getNepalWeather, refreshRssFeeds } from './src/server/rss.ts';
import {
  canTransitionStatus,
  isPrivateOrLocalHostname,
  sanitizeUrl,
  validateArticleInput,
} from './src/utils/editorial.ts';
import { PROVINCES } from './src/data/nepalGeography.ts';
import type { ArticleStatus, NewsUser, SiteSettings, UserRole } from './src/types/news.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const db = getDb();

function getAuthUser(req: express.Request): NewsUser | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`
    )
    .get(tokenHash, new Date().toISOString()) as Record<string, unknown> | undefined;
  return row ? mapUserRow(row) : null;
}

function requireAuth(allowedRoles?: UserRole[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = getAuthUser(req);
    if (!user) {
      res.status(401).json({ error: 'प्रमाणीकरण आवश्यक छ। कृपया समाचार कक्षमा लगइन गर्नुहोस्।' });
      return;
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      res.status(403).json({ error: 'यो कार्यका लागि तपाईंको भूमिकामा अनुमति छैन।' });
      return;
    }
    (req as express.Request & { authUser?: NewsUser }).authUser = user;
    next();
  };
}

function logEditorialAction(
  articleId: number | null,
  user: { name: string; role: string },
  action: string,
  details: string
) {
  db.prepare(
    'INSERT INTO editorial_logs (article_id, actor_name, actor_role, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(articleId, user.name, user.role, action, details, new Date().toISOString());
}

function slugify(input: string): string {
  const ascii = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii.length >= 4) return `${ascii.slice(0, 60)}-${Date.now().toString(36)}`;
  return `news-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // === SEO ROUTES ===
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    res.type('text/plain').send(
      `User-agent: *\nDisallow: /admin\nDisallow: /api/admin\nSitemap: ${baseUrl}/sitemap.xml\nSitemap: ${baseUrl}/news-sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    const rows = db
      .prepare("SELECT slug, updated_at FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 500")
      .all() as { slug: string; updated_at: string }[];
    const provinceUrls = PROVINCES.map(
      (p) => `<url><loc>${escapeXml(`${baseUrl}/?province=${p.id}`)}</loc><changefreq>hourly</changefreq></url>`
    ).join('');
    const articleUrls = rows
      .map(
        (r) =>
          `<url><loc>${escapeXml(`${baseUrl}/?article=${r.slug}`)}</loc><lastmod>${escapeXml(r.updated_at)}</lastmod></url>`
      )
      .join('');
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeXml(baseUrl)}</loc><changefreq>always</changefreq></url>${provinceUrls}${articleUrls}</urlset>`
    );
  });

  app.get('/news-sitemap.xml', (_req, res) => {
    const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    const cutoff = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
    const rows = db
      .prepare(
        "SELECT slug, nepali_headline, published_at FROM articles WHERE status = 'published' AND published_at >= ? ORDER BY published_at DESC LIMIT 200"
      )
      .all(cutoff) as { slug: string; nepali_headline: string; published_at: string }[];
    const settings = getSiteSettings(db);
    const items = rows
      .map(
        (r) => `<url>
  <loc>${escapeXml(`${baseUrl}/?article=${r.slug}`)}</loc>
  <news:news>
    <news:publication><news:name>${escapeXml(settings.publicationNameNp)}</news:name><news:language>ne</news:language></news:publication>
    <news:publication_date>${escapeXml(r.published_at)}</news:publication_date>
    <news:title>${escapeXml(r.nepali_headline)}</news:title>
  </news:news>
</url>`
      )
      .join('\n');
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${items}</urlset>`
    );
  });

  app.get('/rss.xml', (_req, res) => {
    const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    const settings = getSiteSettings(db);
    const rows = db
      .prepare("SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 50")
      .all() as Record<string, unknown>[];
    const items = rows
      .map((row) => {
        const a = mapArticleRow(row);
        return `<item>
  <title>${escapeXml(a.nepaliHeadline)}</title>
  <link>${escapeXml(`${baseUrl}/?article=${a.slug}`)}</link>
  <guid>${escapeXml(a.slug)}</guid>
  <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
  <description>${escapeXml(a.summary)}</description>
  <category>${escapeXml(a.category)}</category>
</item>`;
      })
      .join('\n');
    res.type('application/rss+xml').send(
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(settings.publicationNameNp)}</title><link>${escapeXml(baseUrl)}</link><description>${escapeXml(settings.tagline)}</description>${items}</channel></rss>`
    );
  });

  // === PUBLIC API ROUTES ===
  app.get('/api/bootstrap', (_req, res) => {
    // Publish any scheduled articles whose scheduled time has passed
    const now = new Date().toISOString();
    db.prepare("UPDATE articles SET status = 'published', updated_at = ? WHERE status = 'scheduled' AND published_at <= ?").run(
      now,
      now
    );

    const articleRows = db
      .prepare("SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 120")
      .all() as Record<string, unknown>[];
    const adRows = db
      .prepare('SELECT * FROM advertisements WHERE active = 1')
      .all() as Record<string, unknown>[];
    const settings = getSiteSettings(db);
    res.json({
      articles: articleRows.map(mapArticleRow),
      ads: adRows.map(mapAdRow),
      settings,
      serverTime: now,
    });
  });

  app.get('/api/weather', async (_req, res) => {
    try {
      const cities = await getNepalWeather();
      res.json({ cities });
    } catch {
      res.json({ cities: [] });
    }
  });

  app.get('/api/articles/:idOrSlug', (req, res) => {
    const param = String(req.params.idOrSlug);
    const isNumeric = /^\d+$/.test(param);
    const row = (isNumeric
      ? db.prepare("SELECT * FROM articles WHERE id = ? AND status = 'published'").get(Number(param))
      : db.prepare("SELECT * FROM articles WHERE slug = ? AND status = 'published'").get(param)) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'समाचार फेला परेन।' });
      return;
    }
    const id = Number(row.id);
    db.prepare('UPDATE articles SET views = views + 1 WHERE id = ?').run(id);
    const updatedRow = db.prepare('SELECT * FROM articles WHERE id = ?').get(id) as Record<string, unknown>;
    const commentRows = db
      .prepare("SELECT * FROM comments WHERE article_id = ? AND status = 'approved' ORDER BY created_at DESC")
      .all(id) as Record<string, unknown>[];

    res.json({
      article: mapArticleRow(updatedRow),
      comments: commentRows.map(mapCommentRow),
    });
  });

  app.post('/api/articles/:id/comments', (req, res) => {
    const articleId = Number(req.params.id);
    if (!Number.isInteger(articleId) || articleId <= 0) {
      res.status(400).json({ error: 'अमान्य समाचार आईडी।' });
      return;
    }
    const { authorName, authorEmail, body, honeypot } = req.body as Record<string, string>;
    if (honeypot && honeypot.trim().length > 0) {
      res.status(400).json({ error: 'स्प्याम अनुरोध अस्वीकृत गरियो।' });
      return;
    }
    if (!authorName || authorName.trim().length < 2 || !body || body.trim().length < 4) {
      res.status(400).json({ error: 'नाम र प्रतिक्रिया अनिवार्य छ।' });
      return;
    }
    const exists = db.prepare("SELECT id FROM articles WHERE id = ? AND status = 'published'").get(articleId);
    if (!exists) {
      res.status(404).json({ error: 'समाचार फेला परेन।' });
      return;
    }
    const now = new Date().toISOString();
    const info = db
      .prepare(
        "INSERT INTO comments (article_id, author_name, author_email, body, status, created_at) VALUES (?, ?, ?, ?, 'approved', ?)"
      )
      .run(articleId, authorName.trim().slice(0, 80), (authorEmail || '').trim().slice(0, 120), body.trim().slice(0, 1000), now);

    const inserted = db.prepare('SELECT * FROM comments WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<
      string,
      unknown
    >;
    res.status(201).json({ comment: mapCommentRow(inserted) });
  });

  app.post('/api/newsletter', (req, res) => {
    const email = String((req.body as Record<string, unknown>)?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'कृपया मान्य इमेल ठेगाना प्रविष्ट गर्नुहोस्।' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO newsletters (email, active, subscribed_at) VALUES (?, 1, ?) ON CONFLICT(email) DO UPDATE SET active = 1'
    ).run(email, now);
    res.json({ ok: true, message: 'दैनिक समाचारपत्र सदस्यता सफल भयो।' });
  });

  app.post('/api/newsletter/unsubscribe', (req, res) => {
    const email = String((req.body as Record<string, unknown>)?.email || '').trim().toLowerCase();
    db.prepare('UPDATE newsletters SET active = 0 WHERE email = ?').run(email);
    res.json({ ok: true, message: 'समाचारपत्र सदस्यता हटाइयो।' });
  });

  app.post('/api/contact', (req, res) => {
    const { name, email, subject, message, honeypot } = req.body as Record<string, string>;
    if (honeypot && honeypot.trim().length > 0) {
      res.status(400).json({ error: 'अमान्य अनुरोध।' });
      return;
    }
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'नाम, इमेल र सन्देश अनिवार्य छ।' });
      return;
    }
    db.prepare(
      'INSERT INTO contact_messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      name.trim().slice(0, 100),
      email.trim().slice(0, 120),
      (subject || 'सामान्य सम्पर्क').trim().slice(0, 150),
      message.trim().slice(0, 2000),
      'new',
      new Date().toISOString()
    );
    res.status(201).json({ ok: true, message: 'तपाईंको सन्देश समाचार कक्षमा प्राप्त भएको छ।' });
  });

  app.post('/api/ads/:id/click', (req, res) => {
    const id = Number(req.params.id);
    if (Number.isInteger(id) && id > 0) {
      db.prepare('UPDATE advertisements SET clicks = clicks + 1 WHERE id = ?').run(id);
    }
    res.json({ ok: true });
  });

  // === AUTHENTICATION ROUTES ===
  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const adminRow = db.prepare("SELECT id FROM users WHERE role = 'SUPER_ADMIN' LIMIT 1").get();
    res.json({
      needsSetup: !envPasscodeSet && !adminRow,
      envPasscodeConfigured: envPasscodeSet,
    });
  });

  app.post('/api/auth/bootstrap-admin', (req, res) => {
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'SUPER_ADMIN' LIMIT 1").get();
    if (envPasscodeSet || existingAdmin) {
      res.status(409).json({ error: 'सुपर एडमिन खाता पहिले नै सेटअप भइसकेको छ।' });
      return;
    }
    const { name, email, password } = req.body as Record<string, string>;
    if (!name?.trim() || !email?.trim() || !password || password.length < 8) {
      res.status(400).json({ error: 'नाम, इमेल र कम्तीमा ८ अक्षरको पासवर्ड आवश्यक छ।' });
      return;
    }
    const now = new Date().toISOString();
    const cleanEmail = email.trim().toLowerCase();
    const passHash = hashPassword(password);
    const info = db
      .prepare(
        "INSERT INTO users (name, email, password_hash, role, province_id, district_id, bio, active, created_at) VALUES (?, ?, ?, 'SUPER_ADMIN', 'bagmati', 'kathmandu', 'मुख्य समाचार कक्ष प्रशासक', 1, ?)"
      )
      .run(name.trim(), cleanEmail, passHash, now);
    const userId = Number(info.lastInsertRowid);
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    const user = mapUserRow(userRow);

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
      tokenHash,
      userId,
      expiresAt,
      now
    );

    logEditorialAction(null, user, 'ADMIN_BOOTSTRAP', 'पहिलो सुपर एडमिन खाता सेटअप गरियो');
    res.status(201).json({ token, user });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as Record<string, string>;
    if (!email?.trim() || !password) {
      res.status(400).json({ error: 'इमेल र पासवर्ड आवश्यक छ।' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    let userRow = db.prepare('SELECT * FROM users WHERE email = ? AND active = 1').get(cleanEmail) as
      | Record<string, unknown>
      | undefined;

    if (envPasscode && !userRow && cleanEmail === 'admin@nepalnews.local' && password === envPasscode) {
      const now = new Date().toISOString();
      const info = db
        .prepare(
          "INSERT INTO users (name, email, password_hash, role, province_id, district_id, bio, active, created_at) VALUES ('प्रमुख सम्पादक / एडमिन', ?, ?, 'SUPER_ADMIN', 'bagmati', 'kathmandu', 'समाचार कक्ष प्रशासक', 1, ?)"
        )
        .run(cleanEmail, hashPassword(envPasscode), now);
      userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<
        string,
        unknown
      >;
    }

    if (!userRow) {
      res.status(401).json({ error: 'इमेल वा पासवर्ड मिलेन।' });
      return;
    }

    const isSuperAdminEnvOverride =
      Boolean(envPasscode) && String(userRow.role) === 'SUPER_ADMIN' && password === envPasscode;

    if (!isSuperAdminEnvOverride && !verifyPassword(password, String(userRow.password_hash))) {
      res.status(401).json({ error: 'इमेल वा पासवर्ड मिलेन।' });
      return;
    }

    const user = mapUserRow(userRow);
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
      tokenHash,
      user.id,
      expiresAt,
      now
    );

    logEditorialAction(null, user, 'LOGIN', 'समाचार कक्षमा लगइन');
    res.json({ token, user });
  });

  app.post('/api/auth/logout', (req, res) => {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      const tokenHash = crypto.createHash('sha256').update(header.slice(7).trim()).digest('hex');
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth(), (req, res) => {
    const user = (req as express.Request & { authUser: NewsUser }).authUser;
    res.json({ user });
  });

  // === ADMIN / NEWSROOM CMS ROUTES ===
  app.get('/api/admin/overview', requireAuth(), (_req, res) => {
    const totalArticles = (db.prepare('SELECT COUNT(*) as c FROM articles').get() as { c: number }).c;
    const byStatus = db
      .prepare('SELECT status, COUNT(*) as count FROM articles GROUP BY status')
      .all() as { status: string; count: number }[];
    const byProvince = db
      .prepare("SELECT province_id as provinceId, COUNT(*) as count FROM articles WHERE status = 'published' GROUP BY province_id")
      .all() as { provinceId: string; count: number }[];
    const byCategory = db
      .prepare("SELECT category, COUNT(*) as count FROM articles WHERE status = 'published' GROUP BY category ORDER BY count DESC")
      .all() as { category: string; count: number }[];
    const bySource = db
      .prepare("SELECT original_source as source, COUNT(*) as count FROM articles GROUP BY original_source ORDER BY count DESC LIMIT 10")
      .all() as { source: string; count: number }[];
    const mostViewedRows = db
      .prepare("SELECT * FROM articles WHERE status = 'published' ORDER BY views DESC, published_at DESC LIMIT 8")
      .all() as Record<string, unknown>[];
    const logRows = db
      .prepare('SELECT * FROM editorial_logs ORDER BY id DESC LIMIT 25')
      .all() as Record<string, unknown>[];
    const subscribersCount = (db.prepare('SELECT COUNT(*) as c FROM newsletters WHERE active = 1').get() as { c: number })
      .c;
    const pendingComments = (
      db.prepare("SELECT COUNT(*) as c FROM comments WHERE status = 'pending'").get() as { c: number }
    ).c;

    res.json({
      totalArticles,
      byStatus,
      byProvince,
      byCategory,
      bySource,
      mostViewed: mostViewedRows.map(mapArticleRow),
      logs: logRows.map(mapLogRow),
      subscribersCount,
      pendingComments,
    });
  });

  app.get('/api/admin/articles', requireAuth(), (_req, res) => {
    const rows = db.prepare('SELECT * FROM articles ORDER BY updated_at DESC').all() as Record<string, unknown>[];
    res.json({ articles: rows.map(mapArticleRow) });
  });

  app.post('/api/admin/articles', requireAuth(), (req, res) => {
    const user = (req as express.Request & { authUser: NewsUser }).authUser;
    const body = req.body as Record<string, unknown>;
    const requestedStatus = (String(body.status || 'draft') as ArticleStatus);
    if (!canTransitionStatus(user.role, 'draft', requestedStatus)) {
      res.status(403).json({ error: 'तपाईंको भूमिकाले यो प्रकाशन अवस्था सेट गर्न पाउँदैन।' });
      return;
    }

    const validation = validateArticleInput({
      nepaliHeadline: String(body.nepaliHeadline || ''),
      summary: String(body.summary || ''),
      category: String(body.category || ''),
      originalSource: String(body.originalSource || ''),
      originalUrl: String(body.originalUrl || ''),
    });
    if (!validation.valid) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    const now = new Date().toISOString();
    const slug = slugify(String(body.originalHeadline || body.nepaliHeadline || 'news'));
    const safeOrigUrl = sanitizeUrl(String(body.originalUrl || ''));
    const safeImg = sanitizeUrl(String(body.featuredImage || ''));
    const safeVideo = sanitizeUrl(String(body.videoEmbedUrl || '')) || null;

    const info = db
      .prepare(
        `INSERT INTO articles (
          slug, original_headline, nepali_headline, subheadline, summary, body,
          original_source, original_url, original_author, reporter_id, category, province_id,
          district_id, municipality, locality, featured_image, image_caption, image_source,
          image_credit, image_license, is_illustrative_image, gallery_json, tags_json,
          seo_title, seo_description, status, verification_status, is_breaking, breaking_priority,
          breaking_expires_at, is_featured, is_national, is_investigative, is_opinion, video_embed_url,
          views, published_at, event_date, collected_at, updated_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        String(body.originalHeadline || '').trim(),
        String(body.nepaliHeadline || '').trim(),
        String(body.subheadline || '').trim(),
        String(body.summary || '').trim(),
        String(body.body || '').trim(),
        String(body.originalSource || '').trim(),
        safeOrigUrl,
        String(body.originalAuthor || user.name).trim(),
        user.id,
        String(body.category || 'राष्ट्रिय'),
        String(body.provinceId || 'bagmati'),
        String(body.districtId || 'kathmandu'),
        String(body.municipality || '').trim(),
        String(body.locality || '').trim(),
        safeImg,
        String(body.imageCaption || '').trim(),
        String(body.imageSource || 'नेपाल समाचार फोटो डेस्क').trim(),
        String(body.imageCredit || 'प्रतीकात्मक तस्बिर').trim(),
        String(body.imageLicense || 'सम्पादकीय प्रयोग').trim(),
        body.isIllustrativeImage === false ? 0 : 1,
        JSON.stringify(Array.isArray(body.gallery) ? body.gallery : []),
        JSON.stringify(Array.isArray(body.tags) ? body.tags : []),
        String(body.seoTitle || body.nepaliHeadline || '').trim(),
        String(body.seoDescription || body.summary || '').trim().slice(0, 160),
        requestedStatus,
        String(body.verificationStatus || 'समीक्षाधीन'),
        body.isBreaking ? 1 : 0,
        Number(body.breakingPriority || 0),
        body.breakingExpiresAt ? String(body.breakingExpiresAt) : null,
        body.isFeatured ? 1 : 0,
        body.isNational ? 1 : 0,
        body.isInvestigative ? 1 : 0,
        body.isOpinion ? 1 : 0,
        safeVideo,
        String(body.publishedAt || now),
        body.eventDate ? String(body.eventDate) : now.slice(0, 10),
        now,
        now,
        now
      );

    const newId = Number(info.lastInsertRowid);
    db.prepare(
      'INSERT INTO article_versions (article_id, nepali_headline, summary, body, editor_name, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      newId,
      String(body.nepaliHeadline || '').trim(),
      String(body.summary || '').trim(),
      String(body.body || '').trim(),
      user.name,
      `सुरुवाती अवस्था: ${requestedStatus}`,
      now
    );

    logEditorialAction(newId, user, 'CREATE_ARTICLE', `शीर्षक: ${String(body.nepaliHeadline || '').slice(0, 60)}`);
    const row = db.prepare('SELECT * FROM articles WHERE id = ?').get(newId) as Record<string, unknown>;
    res.status(201).json({ article: mapArticleRow(row) });
  });

  app.patch('/api/admin/articles/:id', requireAuth(), (req, res) => {
    const user = (req as express.Request & { authUser: NewsUser }).authUser;
    const id = Number(req.params.id);
    const existingRow = db.prepare('SELECT * FROM articles WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existingRow) {
      res.status(404).json({ error: 'समाचार फेला परेन।' });
      return;
    }
    const existing = mapArticleRow(existingRow);
    const body = req.body as Record<string, unknown>;
    const nextStatus = (body.status ? String(body.status) : existing.status) as ArticleStatus;
    if (!canTransitionStatus(user.role, existing.status, nextStatus)) {
      res.status(403).json({ error: 'तपाईंको भूमिकाले यो प्रकाशन अवस्था परिवर्तन गर्न पाउँदैन।' });
      return;
    }

    const now = new Date().toISOString();
    const nextHeadline = body.nepaliHeadline != null ? String(body.nepaliHeadline).trim() : existing.nepaliHeadline;
    const nextSummary = body.summary != null ? String(body.summary).trim() : existing.summary;
    const nextBody = body.body != null ? String(body.body).trim() : existing.body;

    const validation = validateArticleInput({
      nepaliHeadline: nextHeadline,
      summary: nextSummary,
      category: body.category != null ? String(body.category) : existing.category,
      originalSource: body.originalSource != null ? String(body.originalSource) : existing.originalSource,
      originalUrl: body.originalUrl != null ? String(body.originalUrl) : existing.originalUrl,
    });
    if (!validation.valid) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    db.prepare(
      `UPDATE articles SET
        original_headline = ?, nepali_headline = ?, subheadline = ?, summary = ?, body = ?,
        original_source = ?, original_url = ?, original_author = ?, category = ?, province_id = ?,
        district_id = ?, municipality = ?, locality = ?, featured_image = ?, image_caption = ?,
        image_source = ?, image_credit = ?, image_license = ?, is_illustrative_image = ?,
        gallery_json = ?, tags_json = ?, seo_title = ?, seo_description = ?, status = ?,
        verification_status = ?, is_breaking = ?, breaking_priority = ?, breaking_expires_at = ?,
        is_featured = ?, is_national = ?, is_investigative = ?, is_opinion = ?, video_embed_url = ?,
        published_at = ?, event_date = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      body.originalHeadline != null ? String(body.originalHeadline).trim() : existing.originalHeadline,
      nextHeadline,
      body.subheadline != null ? String(body.subheadline).trim() : existing.subheadline,
      nextSummary,
      nextBody,
      body.originalSource != null ? String(body.originalSource).trim() : existing.originalSource,
      body.originalUrl != null ? sanitizeUrl(String(body.originalUrl)) : existing.originalUrl,
      body.originalAuthor != null ? String(body.originalAuthor).trim() : existing.originalAuthor,
      body.category != null ? String(body.category) : existing.category,
      body.provinceId != null ? String(body.provinceId) : existing.provinceId,
      body.districtId != null ? String(body.districtId) : existing.districtId,
      body.municipality != null ? String(body.municipality).trim() : existing.municipality,
      body.locality != null ? String(body.locality).trim() : existing.locality,
      body.featuredImage != null ? sanitizeUrl(String(body.featuredImage)) : existing.featuredImage,
      body.imageCaption != null ? String(body.imageCaption).trim() : existing.imageCaption,
      body.imageSource != null ? String(body.imageSource).trim() : existing.imageSource,
      body.imageCredit != null ? String(body.imageCredit).trim() : existing.imageCredit,
      body.imageLicense != null ? String(body.imageLicense).trim() : existing.imageLicense,
      body.isIllustrativeImage != null ? (body.isIllustrativeImage ? 1 : 0) : existing.isIllustrativeImage ? 1 : 0,
      body.gallery != null ? JSON.stringify(body.gallery) : JSON.stringify(existing.gallery),
      body.tags != null ? JSON.stringify(body.tags) : JSON.stringify(existing.tags),
      body.seoTitle != null ? String(body.seoTitle).trim() : existing.seoTitle,
      body.seoDescription != null ? String(body.seoDescription).trim() : existing.seoDescription,
      nextStatus,
      body.verificationStatus != null ? String(body.verificationStatus) : existing.verificationStatus,
      body.isBreaking != null ? (body.isBreaking ? 1 : 0) : existing.isBreaking ? 1 : 0,
      body.breakingPriority != null ? Number(body.breakingPriority) : existing.breakingPriority,
      body.breakingExpiresAt !== undefined
        ? body.breakingExpiresAt
          ? String(body.breakingExpiresAt)
          : null
        : existing.breakingExpiresAt ?? null,
      body.isFeatured != null ? (body.isFeatured ? 1 : 0) : existing.isFeatured ? 1 : 0,
      body.isNational != null ? (body.isNational ? 1 : 0) : existing.isNational ? 1 : 0,
      body.isInvestigative != null ? (body.isInvestigative ? 1 : 0) : existing.isInvestigative ? 1 : 0,
      body.isOpinion != null ? (body.isOpinion ? 1 : 0) : existing.isOpinion ? 1 : 0,
      body.videoEmbedUrl !== undefined
        ? sanitizeUrl(String(body.videoEmbedUrl || '')) || null
        : existing.videoEmbedUrl ?? null,
      body.publishedAt != null ? String(body.publishedAt) : existing.publishedAt,
      body.eventDate !== undefined ? (body.eventDate ? String(body.eventDate) : null) : existing.eventDate ?? null,
      now,
      id
    );

    db.prepare(
      'INSERT INTO article_versions (article_id, nepali_headline, summary, body, editor_name, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, nextHeadline, nextSummary, nextBody, user.name, `अवस्था: ${nextStatus}`, now);

    logEditorialAction(id, user, 'UPDATE_ARTICLE', `अवस्था: ${existing.status} -> ${nextStatus}`);
    const updatedRow = db.prepare('SELECT * FROM articles WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ article: mapArticleRow(updatedRow) });
  });

  app.delete(
    '/api/admin/articles/:id',
    requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF', 'NEWS_EDITOR']),
    (req, res) => {
      const user = (req as express.Request & { authUser: NewsUser }).authUser;
      const id = Number(req.params.id);
      db.prepare('DELETE FROM articles WHERE id = ?').run(id);
      logEditorialAction(null, user, 'DELETE_ARTICLE', `लेख #${id} हटाइयो`);
      res.json({ ok: true });
    }
  );

  app.get('/api/admin/articles/:id/versions', requireAuth(), (req, res) => {
    const id = Number(req.params.id);
    const rows = db
      .prepare('SELECT * FROM article_versions WHERE article_id = ? ORDER BY id DESC LIMIT 20')
      .all(id) as Record<string, unknown>[];
    res.json({ versions: rows.map(mapVersionRow) });
  });

  // === RSS COLLECTION ROUTES ===
  app.get('/api/admin/rss', requireAuth(), (_req, res) => {
    const sources = (db.prepare('SELECT * FROM rss_sources ORDER BY id ASC').all() as Record<string, unknown>[]).map(
      mapRssSourceRow
    );
    const inbox = (
      db.prepare("SELECT * FROM rss_inbox WHERE status = 'new' ORDER BY pub_date DESC LIMIT 60").all() as Record<
        string,
        unknown
      >[]
    ).map(mapRssInboxRow);
    res.json({ sources, inbox });
  });

  app.post('/api/admin/rss/refresh', requireAuth(), async (req, res) => {
    try {
      const user = (req as express.Request & { authUser: NewsUser }).authUser;
      const result = await refreshRssFeeds(db);
      logEditorialAction(null, user, 'RSS_REFRESH', `${result.fetchedSources} स्रोतबाट ${result.addedItems} नयाँ समाचार संकलन`);
      const inbox = (
        db.prepare("SELECT * FROM rss_inbox WHERE status = 'new' ORDER BY pub_date DESC LIMIT 60").all() as Record<
          string,
          unknown
        >[]
      ).map(mapRssInboxRow);
      res.json({ ...result, inbox });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'RSS संकलन गर्दा प्राविधिक समस्या आयो।',
      });
    }
  });

  app.post(
    '/api/admin/rss/sources',
    requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF', 'NEWS_EDITOR']),
    (req, res) => {
      const { name, feedUrl, defaultCategory, defaultProvinceId } = req.body as Record<string, string>;
      const safeUrl = sanitizeUrl(feedUrl || '');
      if (!name?.trim() || !safeUrl) {
        res.status(400).json({ error: 'मान्य RSS नाम र URL आवश्यक छ।' });
        return;
      }
      const parsed = new URL(safeUrl);
      if (isPrivateOrLocalHostname(parsed.hostname)) {
        res.status(400).json({ error: 'स्थानीय वा निजी सञ्जाल URL अनुमति छैन।' });
        return;
      }
      const info = db
        .prepare(
          'INSERT INTO rss_sources (name, feed_url, default_category, default_province_id, active) VALUES (?, ?, ?, ?, 1)'
        )
        .run(name.trim(), safeUrl, defaultCategory || 'राष्ट्रिय', defaultProvinceId || 'bagmati');
      const row = db.prepare('SELECT * FROM rss_sources WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<
        string,
        unknown
      >;
      res.status(201).json({ source: mapRssSourceRow(row) });
    }
  );

  app.post('/api/admin/rss/inbox/:id/import', requireAuth(), (req, res) => {
    const user = (req as express.Request & { authUser: NewsUser }).authUser;
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM rss_inbox WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'संकलित वस्तु फेला परेन।' });
      return;
    }
    const item = mapRssInboxRow(row);
    const now = new Date().toISOString();
    const canPublishDirectly = ['SUPER_ADMIN', 'EDITOR_IN_CHIEF', 'NEWS_EDITOR', 'PROVINCIAL_EDITOR'].includes(
      user.role
    );
    const status: ArticleStatus = req.body?.publish && canPublishDirectly ? 'published' : 'pending_review';
    const summaryText =
      item.snippet && item.snippet.length >= 20
        ? item.snippet
        : `${item.sourceName} मा प्रकाशित: ${item.originalTitle}। विस्तृत विवरणका लागि मूल समाचार स्रोतमा जानुहोस्।`;

    const info = db
      .prepare(
        `INSERT INTO articles (
          slug, original_headline, nepali_headline, subheadline, summary, body,
          original_source, original_url, original_author, reporter_id, category, province_id,
          district_id, municipality, locality, featured_image, image_caption, image_source,
          image_credit, image_license, is_illustrative_image, gallery_json, tags_json,
          seo_title, seo_description, status, verification_status, is_breaking, breaking_priority,
          is_featured, is_national, is_investigative, is_opinion, views, published_at,
          event_date, collected_at, updated_at, created_at
        ) VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', '', ?, ?, 'प्रतीकात्मक तस्बिर', 'सम्पादकीय प्रयोग', 1, '[]', '[]', ?, ?, ?, ?, 0, 0, 0, 1, 0, 0, 0, ?, ?, ?, ?, ?)`
      )
      .run(
        slugify(item.originalTitle),
        item.originalTitle,
        item.originalTitle,
        summaryText,
        `${summaryText}\n\nसंकलित समाचार सारांश : विस्तृत विवरण मूल समाचार माध्यममा उपलब्ध छ।`,
        item.sourceName,
        item.originalUrl,
        item.author || item.sourceName,
        user.id,
        item.suggestedCategory,
        item.suggestedProvinceId,
        'kathmandu',
        `${item.sourceName} बाट संकलित`,
        item.sourceName,
        item.originalTitle,
        summaryText.slice(0, 155),
        status,
        status === 'published' ? 'प्रमाणित' : 'समीक्षाधीन',
        item.pubDate || now,
        (item.pubDate || now).slice(0, 10),
        now,
        now,
        now
      );

    db.prepare("UPDATE rss_inbox SET status = 'imported' WHERE id = ?").run(id);
    const newId = Number(info.lastInsertRowid);
    logEditorialAction(newId, user, 'IMPORT_RSS', `${item.sourceName} बाट आयात`);
    const articleRow = db.prepare('SELECT * FROM articles WHERE id = ?').get(newId) as Record<string, unknown>;
    res.json({ article: mapArticleRow(articleRow) });
  });

  app.post('/api/admin/rss/inbox/:id/dismiss', requireAuth(), (req, res) => {
    const id = Number(req.params.id);
    db.prepare("UPDATE rss_inbox SET status = 'dismissed' WHERE id = ?").run(id);
    res.json({ ok: true });
  });

  // === USERS / REPORTERS / EDITORS (RBAC) ===
  app.get('/api/admin/users', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF']), (_req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY id ASC').all() as Record<string, unknown>[];
    res.json({ users: rows.map(mapUserRow) });
  });

  app.post('/api/admin/users', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF']), (req, res) => {
    const actor = (req as express.Request & { authUser: NewsUser }).authUser;
    const { name, email, password, role, provinceId, districtId, bio } = req.body as Record<string, string>;
    if (!name?.trim() || !email?.trim() || !password || password.length < 6 || !role) {
      res.status(400).json({ error: 'नाम, इमेल, भूमिका र कम्तीमा ६ अक्षरको पासवर्ड आवश्यक छ।' });
      return;
    }
    try {
      const now = new Date().toISOString();
      const info = db
        .prepare(
          'INSERT INTO users (name, email, password_hash, role, province_id, district_id, bio, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)'
        )
        .run(
          name.trim(),
          email.trim().toLowerCase(),
          hashPassword(password),
          role,
          provinceId || '',
          districtId || '',
          bio || '',
          now
        );
      const row = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<
        string,
        unknown
      >;
      logEditorialAction(null, actor, 'CREATE_USER', `नयाँ प्रयोगकर्ता: ${name.trim()} (${role})`);
      res.status(201).json({ user: mapUserRow(row) });
    } catch {
      res.status(409).json({ error: 'यो इमेल पहिले नै दर्ता भइसकेको छ।' });
    }
  });

  app.patch('/api/admin/users/:id', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF']), (req, res) => {
    const id = Number(req.params.id);
    const { role, active, provinceId, districtId } = req.body as Record<string, unknown>;
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'प्रयोगकर्ता फेला परेन।' });
      return;
    }
    db.prepare('UPDATE users SET role = ?, active = ?, province_id = ?, district_id = ? WHERE id = ?').run(
      role ? String(role) : String(existing.role),
      active != null ? (active ? 1 : 0) : Number(existing.active),
      provinceId != null ? String(provinceId) : String(existing.province_id),
      districtId != null ? String(districtId) : String(existing.district_id),
      id
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ user: mapUserRow(updated) });
  });

  // === MEDIA LIBRARY & UPLOAD ===
  app.get('/api/admin/media', requireAuth(), (_req, res) => {
    const rows = db.prepare('SELECT * FROM media_library ORDER BY id DESC').all() as Record<string, unknown>[];
    res.json({ media: rows.map(mapMediaRow) });
  });

  app.post('/api/admin/media', requireAuth(), (req, res) => {
    const { title, url, dataUrl, credit, source, license, isIllustrative } = req.body as Record<string, unknown>;
    let finalUrl = sanitizeUrl(String(url || ''));

    if (!finalUrl && typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
      const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) {
        res.status(400).json({ error: 'अमान्य तस्बिर ढाँचा (PNG, JPG वा WebP मात्र)।' });
        return;
      }
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
      const fileName = `media_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const resolved = path.resolve(UPLOADS_DIR, fileName);
      if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'अमान्य फाइल मार्ग।' });
        return;
      }
      fs.writeFileSync(resolved, Buffer.from(m[2], 'base64'));
      finalUrl = `/uploads/${fileName}`;
    }

    if (!title || !finalUrl) {
      res.status(400).json({ error: 'तस्बिर शीर्षक र मान्य URL वा अपलोड फाइल आवश्यक छ।' });
      return;
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        'INSERT OR IGNORE INTO media_library (title, url, credit, source, license, is_illustrative, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        String(title).trim(),
        finalUrl,
        String(credit || 'प्रतीकात्मक तस्बिर').trim(),
        String(source || 'नेपाल समाचार').trim(),
        String(license || 'सम्पादकीय प्रयोग').trim(),
        isIllustrative === false ? 0 : 1,
        now
      );
    const row = (info.lastInsertRowid
      ? db.prepare('SELECT * FROM media_library WHERE id = ?').get(Number(info.lastInsertRowid))
      : db.prepare('SELECT * FROM media_library WHERE url = ?').get(finalUrl)) as Record<string, unknown>;
    res.status(201).json({ item: mapMediaRow(row) });
  });

  // === ADVERTISEMENTS ===
  app.get('/api/admin/ads', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF', 'NEWS_EDITOR']), (_req, res) => {
    const rows = db.prepare('SELECT * FROM advertisements ORDER BY id DESC').all() as Record<string, unknown>[];
    res.json({ ads: rows.map(mapAdRow) });
  });

  app.post('/api/admin/ads', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF']), (req, res) => {
    const { title, placement, imageUrl, destinationUrl, sponsorName, startDate, endDate, active } = req.body as Record<
      string,
      unknown
    >;
    if (!title || !placement) {
      res.status(400).json({ error: 'विज्ञापन शीर्षक र स्थान आवश्यक छ।' });
      return;
    }
    const info = db
      .prepare(
        'INSERT INTO advertisements (title, placement, image_url, destination_url, sponsor_name, start_date, end_date, active, clicks, impressions) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0)'
      )
      .run(
        String(title).trim(),
        String(placement),
        sanitizeUrl(String(imageUrl || '')),
        sanitizeUrl(String(destinationUrl || '')) || '#',
        String(sponsorName || '').trim(),
        String(startDate || '2026-12-01'),
        String(endDate || '2027-12-31'),
        active === false ? 0 : 1
      );
    const row = db.prepare('SELECT * FROM advertisements WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<
      string,
      unknown
    >;
    res.status(201).json({ ad: mapAdRow(row) });
  });

  app.patch('/api/admin/ads/:id', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF']), (req, res) => {
    const id = Number(req.params.id);
    const { active, title, placement } = req.body as Record<string, unknown>;
    const existing = db.prepare('SELECT * FROM advertisements WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'विज्ञापन फेला परेन।' });
      return;
    }
    db.prepare('UPDATE advertisements SET active = ?, title = ?, placement = ? WHERE id = ?').run(
      active != null ? (active ? 1 : 0) : Number(existing.active),
      title ? String(title) : String(existing.title),
      placement ? String(placement) : String(existing.placement),
      id
    );
    const row = db.prepare('SELECT * FROM advertisements WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ ad: mapAdRow(row) });
  });

  app.delete('/api/admin/ads/:id', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF']), (req, res) => {
    db.prepare('DELETE FROM advertisements WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // === COMMENTS, NEWSLETTER & CONTACTS ===
  app.get('/api/admin/engagement', requireAuth(), (_req, res) => {
    const comments = (
      db
        .prepare(
          'SELECT c.*, a.nepali_headline as article_headline FROM comments c LEFT JOIN articles a ON a.id = c.article_id ORDER BY c.id DESC LIMIT 100'
        )
        .all() as Record<string, unknown>[]
    ).map((r) => ({
      ...mapCommentRow(r),
      articleHeadline: String(r.article_headline || ''),
    }));
    const subscribers = db.prepare('SELECT * FROM newsletters ORDER BY id DESC').all();
    const contacts = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 50').all();
    res.json({ comments, subscribers, contacts });
  });

  app.patch('/api/admin/comments/:id', requireAuth(), (req, res) => {
    const id = Number(req.params.id);
    const status = String((req.body as Record<string, unknown>)?.status || 'approved');
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'अमान्य अवस्था।' });
      return;
    }
    db.prepare('UPDATE comments SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true });
  });

  // === SITE SETTINGS & POLICIES ===
  app.put('/api/admin/settings', requireAuth(['SUPER_ADMIN', 'EDITOR_IN_CHIEF']), (req, res) => {
    const user = (req as express.Request & { authUser: NewsUser }).authUser;
    const current = getSiteSettings(db);
    const incoming = req.body as Partial<SiteSettings>;
    const merged: SiteSettings = {
      ...current,
      ...incoming,
      sections: { ...current.sections, ...(incoming.sections || {}) },
      policies: { ...current.policies, ...(incoming.policies || {}) },
    };
    const now = new Date().toISOString();
    db.prepare('UPDATE site_settings SET value_json = ?, updated_at = ? WHERE key = ?').run(
      JSON.stringify(merged),
      now,
      'main'
    );
    logEditorialAction(null, user, 'UPDATE_SETTINGS', 'वेबसाइट पहिचान तथा नीति अद्यावधिक');
    res.json({ settings: merged });
  });

  // === OPTIONAL SERVER-SIDE EDITORIAL AI ASSISTANT ===
  app.post('/api/admin/ai-assist', requireAuth(), async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'सम्पादकीय एआई सहायकका लागि सर्भरमा GEMINI_API_KEY सेट गरिएको छैन।',
      });
      return;
    }
    const { sourceTitle, sourceSnippet, task } = req.body as Record<string, string>;
    if (!sourceTitle?.trim()) {
      res.status(400).json({ error: 'शीर्षक आवश्यक छ।' });
      return;
    }
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const prompt =
        task === 'summary'
          ? `तपाईं एक नेपाली राष्ट्रिय समाचार डेस्कको सम्पादक हुनुहुन्छ। तलको स्रोत सामग्रीबाट कुनै पनि नयाँ तथ्य, उद्धरण वा संख्या नथपीकन शुद्ध नेपाली युनिकोडमा २–३ वाक्यको वस्तुनिष्ठ समाचार सारांश लेख्नुहोस्:\n\nशीर्षक: ${sourceTitle}\nविवरण: ${sourceSnippet || ''}`
          : `तलको समाचार शीर्षकलाई शुद्ध, स्पष्ट र आकर्षक नेपाली पत्रकारिता शैलीमा सम्पादन गर्नुहोस् (तथ्य परिवर्तन नगरी):\n\n${sourceTitle}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });
      res.json({
        suggestion: response.text?.trim() || '',
        notice: 'एआई सुझाव सम्पादकको समीक्षापछि मात्र प्रकाशन गर्नुहोस्।',
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'एआई सेवा अस्थायी रूपमा उपलब्ध छैन।',
      });
    }
  });

  // === VITE / STATIC SERVING ===
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nepal News portal running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
