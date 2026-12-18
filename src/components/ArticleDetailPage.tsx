import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Printer,
  Share2,
} from 'lucide-react';
import type { Advertisement, Article, CommentItem } from '../types/news.ts';
import { getDistrictById, getProvinceById } from '../data/nepalGeography.ts';
import { adToBs, formatGregorianDate, toNepaliDigits } from '../utils/nepaliDate.ts';
import { sanitizeUrl } from '../utils/editorial.ts';
import { ArticleCard } from './ArticleCard.tsx';
import { AdBanner } from './AdBanner.tsx';
import type { ActiveRoute } from './Header.tsx';

export function ArticleDetailPage({
  slug,
  allArticles,
  ads,
  bookmarks,
  onToggleBookmark,
  onNavigate,
}: {
  slug: string;
  allArticles: Article[];
  ads: Advertisement[];
  bookmarks: number[];
  onToggleBookmark: (id: number) => void;
  onNavigate: (route: ActiveRoute) => void;
}) {
  const [article, setArticle] = useState<Article | null>(
    () => allArticles.find((a) => a.slug === slug) || null
  );
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Comment form state
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [commentFeedback, setCommentFeedback] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/articles/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Not found'))))
      .then((data: { article: Article; comments: CommentItem[] }) => {
        if (!active) return;
        setArticle(data.article);
        setComments(data.comments || []);
      })
      .catch(() => {
        if (!active) return;
        const fallback = allArticles.find((a) => a.slug === slug) || null;
        setArticle(fallback);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!article) return;
    document.title = `${article.seoTitle || article.nepaliHeadline} | नेपाल समाचार`;
  }, [article]);

  if (loading && !article) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 rounded w-1/3" />
          <div className="h-10 bg-slate-200 rounded w-5/6" />
          <div className="h-64 bg-slate-200 rounded w-full" />
        </div>
      </main>
    );
  }

  if (!article) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-[#142D4E]">समाचार फेला परेन</h1>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#142D4E] rounded"
        >
          मुख्य पृष्ठमा जानुहोस्
        </button>
      </main>
    );
  }

  const province = getProvinceById(article.provinceId);
  const district = getDistrictById(article.districtId);
  const pubDateObj = new Date(article.publishedAt);
  const bsPub = adToBs(pubDateObj);
  const adPub = formatGregorianDate(pubDateObj);
  const isBookmarked = bookmarks.includes(article.id);
  const shareUrl = `${window.location.origin}/?article=${article.slug}`;
  const safeOrigUrl = sanitizeUrl(article.originalUrl);

  const related = allArticles
    .filter(
      (a) =>
        a.id !== article.id &&
        a.status === 'published' &&
        (a.provinceId === article.provinceId || a.category === article.category)
    )
    .slice(0, 3);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentFeedback('');
    try {
      const res = await fetch(`/api/articles/${article.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName,
          authorEmail,
          body: commentBody,
          honeypot,
        }),
      });
      const data = (await res.json()) as { comment?: CommentItem; error?: string };
      if (!res.ok) {
        setCommentFeedback(data.error || 'प्रतिक्रिया पठाउन सकिएन।');
      } else if (data.comment) {
        setComments((prev) => [data.comment!, ...prev]);
        setAuthorName('');
        setAuthorEmail('');
        setCommentBody('');
        setCommentFeedback('तपाईंको प्रतिक्रिया प्रकाशित भयो।');
      }
    } catch {
      setCommentFeedback('सञ्जाल समस्या भयो।');
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.nepaliHeadline,
    description: article.summary,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: { '@type': 'Organization', name: article.originalAuthor || article.originalSource },
    publisher: { '@type': 'Organization', name: 'नेपाल समाचार (NEPAL NEWS)' },
  };

  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 text-xs text-[#68778A] no-print">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="inline-flex items-center gap-1.5 font-semibold text-[#142D4E] hover:text-[#D62828]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>मुख्य पृष्ठ</span>
        </button>

        <nav aria-label="भौगोलिक स्थान">
          नेपाल →{' '}
          {province && (
            <button
              type="button"
              onClick={() => onNavigate({ view: 'province', provinceId: province.id })}
              className="hover:underline text-[#142D4E] font-medium"
            >
              {province.nameNp}
            </button>
          )}
          {district && <> → <span>{district.nameNp}</span></>}
          {article.municipality && <> → <span>{article.municipality}</span></>}
          {article.locality && <> → <span>{article.locality}</span></>}
        </nav>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Article Column */}
        <article className="lg:col-span-8 bg-white border border-slate-200 rounded-md p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#68778A]">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'category', category: article.category })}
              className="font-bold text-[#D62828] hover:underline"
            >
              {article.category}
            </button>
            <span aria-hidden="true">·</span>
            <span>प्रमाणीकरण: {article.verificationStatus}</span>
            {article.isOpinion && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#142D4E]">विचार तथा विश्लेषण</span>
              </>
            )}
            {article.views > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{toNepaliDigits(article.views)} पटक पठित</span>
              </>
            )}
          </div>

          <h1 className="mt-3 font-editorial text-3xl sm:text-4xl font-bold leading-tight text-[#142D4E] headline-balance">
            {article.nepaliHeadline}
          </h1>

          {article.subheadline && (
            <p className="mt-3 text-lg font-medium text-[#182536]/85 leading-snug">
              {article.subheadline}
            </p>
          )}

          {/* Metadata Strip */}
          <div className="mt-4 py-3 border-y border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-[#68778A]">
            <div className="space-y-1">
              <div>
                <span className="font-semibold text-[#182536]">प्रकाशन मिति:</span> {bsPub.formattedNp} ({adPub})
                {article.eventDate && (
                  <>
                    {' '}
                    · <span className="font-semibold text-[#182536]">घटना मिति:</span> {article.eventDate}
                  </>
                )}
              </div>
              <div>
                <span className="font-semibold text-[#182536]">समाचार स्रोत:</span> {article.originalSource}
                {article.originalAuthor && <> · लेखक/ब्युरो: {article.originalAuthor}</>}
              </div>
            </div>

            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => onToggleBookmark(article.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-semibold ${
                  isBookmarked
                    ? 'border-[#D9A441] bg-[#D9A441]/10 text-[#142D4E]'
                    : 'border-slate-200 text-[#182536] hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? '#D9A441' : 'none'} />
                <span>{isBookmarked ? 'सुरक्षित' : 'बुकमार्क'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#182536] hover:bg-slate-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'लिङ्क कपी भयो' : 'लिङ्क कपी'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#182536] hover:bg-slate-50"
                aria-label="प्रिन्ट गर्नुहोस्"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">प्रिन्ट</span>
              </button>
            </div>
          </div>

          {/* Featured Photograph */}
          {article.featuredImage && (
            <figure className="mt-6">
              <button
                type="button"
                onClick={() => setLightboxUrl(sanitizeUrl(article.featuredImage))}
                className="w-full overflow-hidden rounded border border-slate-200 bg-slate-100 block"
                title="तस्बिर ठूलो आकारमा हेर्नुहोस्"
              >
                <img
                  src={sanitizeUrl(article.featuredImage)}
                  alt={article.imageCaption || article.nepaliHeadline}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[460px] object-cover"
                />
              </button>
              <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#68778A]">
                <span>{article.imageCaption || article.nepaliHeadline}</span>
                <span>
                  {article.isIllustrativeImage && (
                    <strong className="text-[#142D4E] mr-1.5">प्रतीकात्मक तस्बिर ·</strong>
                  )}
                  तस्बिर स्रोत: {article.imageSource} ({article.imageLicense || 'सम्पादकीय प्रयोग'})
                </span>
              </figcaption>
            </figure>
          )}

          {/* Summary Lead */}
          <div className="mt-6 p-4 bg-[#F5F7FA] border border-slate-200 rounded text-base font-medium leading-relaxed text-[#142D4E]">
            {article.summary}
          </div>

          {/* Article Body */}
          <div className="mt-6 max-w-prose space-y-4 text-base sm:text-[17px] leading-[1.85] text-[#182536]">
            {article.body.split('\n\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          {/* Image Gallery if present */}
          {article.gallery && article.gallery.length > 1 && (
            <section className="mt-8 pt-6 border-t border-slate-200">
              <h2 className="text-base font-bold text-[#142D4E] mb-3">तस्बिर ग्यालरी</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {article.gallery.map((g, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxUrl(sanitizeUrl(g.url))}
                    className="rounded overflow-hidden border border-slate-200 text-left"
                  >
                    <img
                      src={sanitizeUrl(g.url)}
                      alt={g.caption}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Curated Source Attribution Box */}
          <section className="mt-8 p-5 bg-[#F5F7FA] border border-slate-300 rounded-md">
            <div className="text-xs font-bold text-[#142D4E] tracking-wide">
              समाचार स्रोत तथा पारदर्शिता विवरण
            </div>
            <div className="mt-2 space-y-1 text-sm text-[#182536]">
              <div>
                <span className="font-semibold">समाचार स्रोत:</span> {article.originalSource}
              </div>
              {article.originalHeadline && (
                <div>
                  <span className="font-semibold">मूल शीर्षक:</span> {article.originalHeadline}
                </div>
              )}
              {article.originalAuthor && (
                <div>
                  <span className="font-semibold">मूल लेखक / ब्युरो:</span> {article.originalAuthor}
                </div>
              )}
              <div className="text-xs text-[#68778A]">
                संकलन मिति: {adToBs(new Date(article.collectedAt)).formattedNp} · अद्यावधिक: {adToBs(new Date(article.updatedAt)).formattedNp}
              </div>
            </div>
            {safeOrigUrl && (
              <div className="mt-4">
                <a
                  href={safeOrigUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-[#142D4E] rounded hover:bg-[#1e4270] transition-colors"
                >
                  <span>मूल समाचार पढ्नुहोस् →</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </section>

          {/* Social Share Bar */}
          <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#142D4E]">
              <Share2 className="w-4 h-4" />
              <span>समाचार साझा गर्नुहोस्:</span>
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[#142D4E]"
              >
                Facebook
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${article.nepaliHeadline} ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[#142D4E]"
              >
                WhatsApp
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.nepaliHeadline)}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[#142D4E]"
              >
                X (Twitter)
              </a>
            </div>
          </div>

          {/* Moderated Comments */}
          <section className="mt-8 pt-6 border-t border-slate-200 no-print" aria-labelledby="comments-heading">
            <h2 id="comments-heading" className="text-lg font-bold text-[#142D4E]">
              पाठक प्रतिक्रिया ({toNepaliDigits(comments.length)})
            </h2>

            <form onSubmit={handleCommentSubmit} className="mt-4 space-y-3 bg-[#F5F7FA] p-4 rounded border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="comment-name" className="block text-xs font-semibold text-[#182536] mb-1">
                    तपाईंको नाम *
                  </label>
                  <input
                    id="comment-name"
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="पूरा नाम"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:border-[#142D4E]"
                  />
                </div>
                <div>
                  <label htmlFor="comment-email" className="block text-xs font-semibold text-[#182536] mb-1">
                    इमेल (गोप्य राखिनेछ)
                  </label>
                  <input
                    id="comment-email"
                    type="email"
                    value={authorEmail}
                    onChange={(e) => setAuthorEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:border-[#142D4E]"
                  />
                </div>
              </div>

              {/* Honeypot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />

              <div>
                <label htmlFor="comment-body" className="block text-xs font-semibold text-[#182536] mb-1">
                  प्रतिक्रिया *
                </label>
                <textarea
                  id="comment-body"
                  rows={3}
                  required
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="सभ्य र तथ्यपरक प्रतिक्रिया लेख्नुहोस्..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:border-[#142D4E]"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#142D4E] rounded hover:bg-[#1e4270]"
                >
                  प्रतिक्रिया पठाउनुहोस्
                </button>
                {commentFeedback && <span className="text-xs font-medium text-[#142D4E]">{commentFeedback}</span>}
              </div>
            </form>

            <div className="mt-5 space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="p-3.5 border border-slate-200 rounded bg-white">
                  <div className="flex items-center justify-between text-xs text-[#68778A]">
                    <span className="font-bold text-[#182536]">{c.authorName}</span>
                    <span>{adToBs(new Date(c.createdAt)).formattedNp}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#182536] leading-relaxed">{c.body}</p>
                </div>
              ))}
            </div>
          </section>
        </article>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6 no-print">
          <AdBanner ads={ads} placement="article_page" />

          {related.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-md p-5">
              <h2 className="text-base font-bold text-[#142D4E] border-b-2 border-[#142D4E] pb-2 mb-3">
                सम्बन्धित समाचार
              </h2>
              <div className="space-y-4">
                {related.map((rel) => (
                  <ArticleCard
                    key={rel.id}
                    article={rel}
                    variant="compact"
                    onOpenArticle={(s) => onNavigate({ view: 'article', slug: s })}
                  />
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <img src={lightboxUrl} alt={article.imageCaption} className="w-full max-h-[82vh] object-contain rounded" />
            <div className="mt-2 flex items-center justify-between text-xs text-white/90">
              <span>{article.imageCaption}</span>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="px-3 py-1 bg-white text-[#142D4E] font-bold rounded"
              >
                बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
