import { useState } from 'react';
import { ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import type { Advertisement, Article, SiteSettings } from '../types/news.ts';
import { getDistrictById, getProvinceById, PROVINCES } from '../data/nepalGeography.ts';
import { formatRelativeNepaliTime, toNepaliDigits } from '../utils/nepaliDate.ts';
import { getProvincesWithCounts, sanitizeUrl } from '../utils/editorial.ts';
import { ArticleCard } from './ArticleCard.tsx';
import { AdBanner } from './AdBanner.tsx';
import type { ActiveRoute } from './Header.tsx';

interface HomePageProps {
  articles: Article[];
  ads: Advertisement[];
  settings: SiteSettings;
  bookmarks: number[];
  onToggleBookmark: (id: number) => void;
  onNavigate: (route: ActiveRoute) => void;
}

export function HomePage({
  articles,
  ads,
  settings,
  bookmarks,
  onToggleBookmark,
  onNavigate,
}: HomePageProps) {
  const [selectedProvinceTab, setSelectedProvinceTab] = useState<string>(PROVINCES[0].id);

  const published = articles
    .filter((a) => a.status === 'published')
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const leadArticle = published.find((a) => a.isFeatured && a.isNational) || published[0];
  const secondaryHero = published
    .filter((a) => a.id !== leadArticle?.id && (a.isFeatured || a.isNational))
    .slice(0, 3);

  const heroIds = new Set([leadArticle?.id, ...secondaryHero.map((a) => a.id)].filter(Boolean));
  const latestNews = published.filter((a) => !heroIds.has(a.id)).slice(0, 8);
  const nationalNews = published.filter((a) => a.isNational && !heroIds.has(a.id)).slice(0, 4);
  const politicsNews = published.filter((a) => a.category === 'राजनीति').slice(0, 4);
  const economyNews = published.filter((a) => a.category === 'अर्थतन्त्र' || a.category === 'पूर्वाधार').slice(0, 4);
  const societyNews = published
    .filter((a) => ['समाज', 'स्वास्थ्य', 'शिक्षा', 'कृषि'].includes(a.category))
    .slice(0, 6);
  const investigativeNews = published.filter((a) => a.isInvestigative || a.category === 'खोजमूलक').slice(0, 4);
  const opinionNews = published.filter((a) => a.isOpinion || a.category === 'विचार').slice(0, 3);
  const sportsNews = published.filter((a) => a.category === 'खेलकुद').slice(0, 4);
  const cultureNews = published
    .filter((a) => ['मनोरञ्जन तथा संस्कृति', 'पर्यटन', 'प्रविधि'].includes(a.category))
    .slice(0, 4);

  // Most read uses real database views (sorted by views desc, fallback recent)
  const mostRead = [...published]
    .sort((a, b) => {
      if (b.views !== a.views) return b.views - a.views;
      return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    })
    .slice(0, 5);

  const provincesWithCounts = getProvincesWithCounts(published);
  const activeProvinceInfo = getProvinceById(selectedProvinceTab) || PROVINCES[0];
  const activeProvinceArticles = published.filter((a) => a.provinceId === activeProvinceInfo.id).slice(0, 4);

  const multimediaItems = published.filter((a) => a.featuredImage).slice(0, 4);

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-12">
      {/* Top Banner Ad */}
      <AdBanner ads={ads} placement="homepage_top" />

      {/* D. PRIMARY HEADLINE HERO SECTION */}
      {leadArticle && (
        <section aria-label="प्रमुख समाचार">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Lead Story (8 cols) */}
            <article className="lg:col-span-8 bg-white border border-slate-200 rounded-md overflow-hidden flex flex-col">
              {leadArticle.featuredImage && (
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'article', slug: leadArticle.slug })}
                  className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 block text-left"
                >
                  <img
                    src={sanitizeUrl(leadArticle.featuredImage)}
                    alt={leadArticle.imageCaption || leadArticle.nepaliHeadline}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 pt-12 flex items-end justify-between gap-3">
                    <span className="text-xs text-white/90">
                      {leadArticle.imageCaption || leadArticle.imageSource}
                    </span>
                    {leadArticle.isIllustrativeImage && (
                      <span className="text-[11px] bg-black/70 text-white px-2 py-0.5 rounded shrink-0">
                        प्रतीकात्मक तस्बिर
                      </span>
                    )}
                  </div>
                </button>
              )}

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#68778A]">
                    <span className="font-bold text-[#D62828]">प्रमुख समाचार</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#142D4E]">{leadArticle.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getDistrictById(leadArticle.districtId)?.nameNp || 'काठमाडौँ'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeNepaliTime(leadArticle.publishedAt)}</span>
                  </div>

                  <h1 className="mt-2.5 font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-[#142D4E] headline-balance">
                    <button
                      type="button"
                      onClick={() => onNavigate({ view: 'article', slug: leadArticle.slug })}
                      className="text-left hover:text-[#D62828] transition-colors"
                    >
                      {leadArticle.nepaliHeadline}
                    </button>
                  </h1>

                  {leadArticle.subheadline && (
                    <p className="mt-2 text-base font-medium text-[#182536]/85">
                      {leadArticle.subheadline}
                    </p>
                  )}

                  <p className="mt-3 text-base leading-relaxed text-[#68778A]">
                    {leadArticle.summary}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-[#68778A]">
                  <span>समाचार स्रोत: {leadArticle.originalSource}</span>
                  <div className="flex items-center gap-4">
                    {leadArticle.originalUrl && (
                      <a
                        href={sanitizeUrl(leadArticle.originalUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#142D4E] hover:text-[#D62828]"
                      >
                        <span>मूल समाचार पढ्नुहोस्</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate({ view: 'article', slug: leadArticle.slug })}
                      className="inline-flex items-center gap-1 font-bold text-[#D62828] hover:underline"
                    >
                      <span>विस्तृत पढ्नुहोस्</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>

            {/* Secondary Headlines Column (4 cols) */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b-2 border-[#142D4E] pb-2 mb-2">
                  <h2 className="text-base font-bold text-[#142D4E]">मुख्य खबर</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'national' })}
                    className="text-xs font-semibold text-[#D62828] hover:underline"
                  >
                    सबै राष्ट्रिय →
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {secondaryHero.map((art) => (
                    <article key={art.id} className="py-4 first:pt-2">
                      <div className="flex items-center gap-2 text-xs text-[#68778A]">
                        <span className="font-semibold text-[#D62828]">{art.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeNepaliTime(art.publishedAt)}</span>
                      </div>
                      <h3 className="mt-1.5 font-editorial text-lg font-bold leading-snug text-[#182536] headline-balance">
                        <button
                          type="button"
                          onClick={() => onNavigate({ view: 'article', slug: art.slug })}
                          className="text-left hover:text-[#142D4E] transition-colors"
                        >
                          {art.nepaliHeadline}
                        </button>
                      </h3>
                      <p className="mt-1.5 text-sm text-[#68778A] line-clamp-2">{art.summary}</p>
                      <div className="mt-2 text-xs text-[#68778A]">
                        स्रोत: {art.originalSource}
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200">
                <AdBanner ads={ads} placement="header" compact />
              </div>
            </aside>
          </div>
        </section>
      )}

      {/* E. LATEST NEWS SECTION */}
      <section aria-labelledby="heading-latest">
        <SectionHeader
          id="heading-latest"
          title="ताजा समाचार"
          subtitle="पछिल्लो २४–७२ घण्टाका प्रमाणित तथा स्रोत-उल्लेखित समाचार"
          onViewAll={() => onNavigate({ view: 'search' })}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {latestNews.map((art) => (
            <ArticleCard
              key={art.id}
              article={art}
              onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
              isBookmarked={bookmarks.includes(art.id)}
              onToggleBookmark={onToggleBookmark}
            />
          ))}
        </div>
      </section>

      {/* F. NATIONAL NEWS SECTION */}
      {settings.sections.national && nationalNews.length > 0 && (
        <section aria-labelledby="heading-national">
          <SectionHeader
            id="heading-national"
            title="राष्ट्रिय समाचार"
            subtitle="संघीय संसद्, राष्ट्रपति, न्यायपालिका, राष्ट्र बैंक तथा राष्ट्रिय नीति"
            onViewAll={() => onNavigate({ view: 'national' })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {nationalNews.map((art) => (
              <ArticleCard
                key={art.id}
                article={art}
                onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                isBookmarked={bookmarks.includes(art.id)}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        </section>
      )}

      <AdBanner ads={ads} placement="between_sections" />

      {/* G. SEVEN PROVINCES NAVIGATION & FEATURED STORIES */}
      {settings.sections.provinces && (
        <section id="provinces" aria-labelledby="heading-provinces" className="bg-white border border-slate-200 rounded-md p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 id="heading-provinces" className="font-editorial text-2xl font-bold text-[#142D4E]">
                सात प्रदेशका समाचार
              </h2>
              <p className="mt-1 text-sm text-[#68778A]">
                नेपाल → प्रदेश → ७७ जिल्ला → स्थानीय तहसम्मको प्रादेशिक समाचार सञ्जाल
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'province', provinceId: activeProvinceInfo.id })}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#142D4E] rounded hover:bg-[#1c3d68] transition-colors whitespace-nowrap"
            >
              <span>{activeProvinceInfo.nameNp} पृष्ठ हेर्नुहोस्</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive 7-Province Tab Strip */}
          <div role="tablist" aria-label="सात प्रदेश छनोट" className="mt-4 flex items-center gap-2 overflow-x-auto pb-2">
            {provincesWithCounts.map((prov) => {
              const active = prov.id === selectedProvinceTab;
              return (
                <button
                  key={prov.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSelectedProvinceTab(prov.id)}
                  className={`px-3.5 py-2 text-sm font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#142D4E] text-white border-[#142D4E]'
                      : 'bg-[#F5F7FA] text-[#182536] border-slate-200 hover:border-[#142D4E]'
                  }`}
                >
                  {prov.nameNp} ({toNepaliDigits(prov.count)})
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#68778A] bg-[#F5F7FA] px-4 py-2.5 rounded">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#142D4E]">
              <MapPin className="w-3.5 h-3.5 text-[#D62828]" />
              प्रादेशिक राजधानी: {activeProvinceInfo.capitalNp}
            </span>
            <span>{activeProvinceInfo.taglineNp}</span>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {activeProvinceArticles.map((art) => (
              <ArticleCard
                key={art.id}
                article={art}
                onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                isBookmarked={bookmarks.includes(art.id)}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>

          {/* All 7 Provinces Quick Grid */}
          <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {provincesWithCounts.map((prov) => (
              <button
                key={prov.id}
                type="button"
                onClick={() => onNavigate({ view: 'province', provinceId: prov.id })}
                className="p-3 text-left rounded border border-slate-200 bg-[#F5F7FA] hover:border-[#142D4E] hover:bg-white transition-colors"
              >
                <div className="text-xs font-bold text-[#142D4E]">{prov.nameNp}</div>
                <div className="mt-0.5 text-[11px] text-[#68778A]">राजधानी: {prov.capitalNp}</div>
                <div className="mt-1.5 text-[11px] font-semibold text-[#D62828] font-mono-num">
                  {toNepaliDigits(prov.count)} समाचार →
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* H & I. POLITICS + ECONOMY TWO-COLUMN SPLIT */}
      {(settings.sections.politics || settings.sections.economy) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {settings.sections.politics && (
            <div className="bg-white border border-slate-200 rounded-md p-5">
              <SectionHeader
                id="heading-politics"
                title="राजनीति"
                onViewAll={() => onNavigate({ view: 'category', category: 'राजनीति' })}
                compact
              />
              <div className="divide-y divide-slate-200">
                {politicsNews.map((art) => (
                  <ArticleCard
                    key={art.id}
                    article={art}
                    variant="compact"
                    onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                  />
                ))}
              </div>
            </div>
          )}

          {settings.sections.economy && (
            <div className="bg-white border border-slate-200 rounded-md p-5">
              <SectionHeader
                id="heading-economy"
                title="अर्थतन्त्र र पूर्वाधार"
                onViewAll={() => onNavigate({ view: 'category', category: 'अर्थतन्त्र' })}
                compact
              />
              <div className="divide-y divide-slate-200">
                {economyNews.map((art) => (
                  <ArticleCard
                    key={art.id}
                    article={art}
                    variant="compact"
                    onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* J & P. SOCIETY + SIDEBAR (MOST READ & AD) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {settings.sections.society && (
          <div className="lg:col-span-8">
            <SectionHeader
              id="heading-society"
              title="समाज, स्वास्थ्य, शिक्षा र कृषि"
              subtitle="जनजीविका, सार्वजनिक सेवा र सामाजिक विकासका रिपोर्टहरू"
              onViewAll={() => onNavigate({ view: 'category', category: 'समाज' })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {societyNews.map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                  isBookmarked={bookmarks.includes(art.id)}
                  onToggleBookmark={onToggleBookmark}
                />
              ))}
            </div>
          </div>
        )}

        <aside className="lg:col-span-4 space-y-6">
          <AdBanner ads={ads} placement="sidebar" />

          {settings.sections.mostRead && (
            <div className="bg-white border border-slate-200 rounded-md p-5">
              <h2 className="text-base font-bold text-[#142D4E] border-b-2 border-[#D62828] pb-2 mb-3">
                सर्वाधिक पठित
              </h2>
              <ol className="divide-y divide-slate-200">
                {mostRead.map((art, index) => (
                  <li key={art.id} className="py-3 flex items-start gap-3">
                    <span className="font-editorial text-2xl font-bold text-[#D9A441] leading-none w-6 shrink-0 font-mono-num">
                      {toNepaliDigits(index + 1)}
                    </span>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onNavigate({ view: 'article', slug: art.slug })}
                        className="text-sm font-bold text-[#182536] hover:text-[#D62828] text-left leading-snug"
                      >
                        {art.nepaliHeadline}
                      </button>
                      <div className="mt-1 text-[11px] text-[#68778A] font-mono-num">
                        {art.category} ·{' '}
                        {art.views > 0
                          ? `${toNepaliDigits(art.views)} पटक पढिएको`
                          : formatRelativeNepaliTime(art.publishedAt)}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </aside>
      </section>

      {/* K. SPECIAL INVESTIGATIVE REPORTING */}
      {settings.sections.investigative && investigativeNews.length > 0 && (
        <section aria-labelledby="heading-investigative" className="bg-[#142D4E] text-white rounded-md p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-4 mb-6">
            <div>
              <span className="text-xs font-bold tracking-wider text-[#D9A441]">विशेष पत्रकारिता</span>
              <h2 id="heading-investigative" className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-white">
                खोजमूलक तथा जनसरोकार रिपोर्टिङ
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'category', category: 'खोजमूलक' })}
              className="text-xs font-semibold text-[#D9A441] hover:underline"
            >
              सबै खोजमूलक सामग्री →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {investigativeNews.map((art) => (
              <article
                key={art.id}
                className="bg-white/5 border border-white/15 rounded-md p-4 flex flex-col justify-between hover:bg-white/10 transition-colors"
              >
                <div>
                  <div className="text-xs text-[#D9A441] font-medium">
                    {art.category} · {getDistrictById(art.districtId)?.nameNp || 'नेपाल'}
                  </div>
                  <h3 className="mt-2 font-editorial text-lg font-bold leading-snug text-white headline-balance">
                    <button
                      type="button"
                      onClick={() => onNavigate({ view: 'article', slug: art.slug })}
                      className="text-left hover:text-[#D9A441] transition-colors"
                    >
                      {art.nepaliHeadline}
                    </button>
                  </h3>
                  <p className="mt-2 text-sm text-white/75 line-clamp-3">{art.summary}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/10 text-xs text-white/70">
                  स्रोत: {art.originalSource}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* L. OPINION AND EDITORIAL */}
      {settings.sections.opinion && opinionNews.length > 0 && (
        <section aria-labelledby="heading-opinion" className="bg-white border border-slate-200 rounded-md p-6">
          <SectionHeader
            id="heading-opinion"
            title="विचार र सम्पादकीय"
            subtitle="तथ्य समाचारबाट अलग राखिएका विश्लेषणात्मक टिप्पणी र स्तम्भ"
            onViewAll={() => onNavigate({ view: 'category', category: 'विचार' })}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {opinionNews.map((art) => (
              <article key={art.id} className="border border-slate-200 rounded-md p-5 bg-[#F5F7FA]">
                <div className="text-xs font-bold text-[#142D4E]">विचार स्तम्भ · {art.originalAuthor || art.originalSource}</div>
                <h3 className="mt-2 font-editorial text-xl font-bold text-[#182536] leading-snug headline-balance">
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'article', slug: art.slug })}
                    className="text-left hover:text-[#D62828] transition-colors"
                  >
                    {art.nepaliHeadline}
                  </button>
                </h3>
                <p className="mt-2.5 text-sm text-[#68778A] leading-relaxed">{art.summary}</p>
                <div className="mt-4 text-xs text-[#68778A]">स्रोत: {art.originalSource}</div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* M & N. SPORTS & CULTURE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {settings.sections.sports && (
          <div>
            <SectionHeader
              id="heading-sports"
              title="खेलकुद"
              onViewAll={() => onNavigate({ view: 'category', category: 'खेलकुद' })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {sportsNews.slice(0, 2).map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                  isBookmarked={bookmarks.includes(art.id)}
                  onToggleBookmark={onToggleBookmark}
                />
              ))}
            </div>
          </div>
        )}

        {settings.sections.culture && (
          <div>
            <SectionHeader
              id="heading-culture"
              title="मनोरञ्जन, संस्कृति र प्रविधि"
              onViewAll={() => onNavigate({ view: 'category', category: 'मनोरञ्जन तथा संस्कृति' })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {cultureNews.slice(0, 2).map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                  isBookmarked={bookmarks.includes(art.id)}
                  onToggleBookmark={onToggleBookmark}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* O. PHOTO STORIES & MULTIMEDIA */}
      {settings.sections.multimedia && multimediaItems.length > 0 && (
        <section aria-labelledby="heading-multimedia">
          <SectionHeader
            id="heading-multimedia"
            title="फोटो कथा र मल्टिमिडिया"
            subtitle="स्थलगत परिवेश, पूर्वाधार र जनजीवनका प्रतीकात्मक दृश्य अभिलेख"
            onViewAll={() => onNavigate({ view: 'search' })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {multimediaItems.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => onNavigate({ view: 'article', slug: art.slug })}
                className="group relative aspect-[4/3] rounded-md overflow-hidden border border-slate-200 text-left block"
              >
                <img
                  src={sanitizeUrl(art.featuredImage)}
                  alt={art.imageCaption || art.nepaliHeadline}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-3.5 flex flex-col justify-end">
                  <span className="text-[11px] text-[#D9A441] font-medium">
                    {art.category} {art.isIllustrativeImage ? '· प्रतीकात्मक तस्बिर' : ''}
                  </span>
                  <span className="mt-1 text-sm font-bold text-white line-clamp-2 leading-snug">
                    {art.nepaliHeadline}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function SectionHeader({
  id,
  title,
  subtitle,
  onViewAll,
  compact = false,
}: {
  id: string;
  title: string;
  subtitle?: string;
  onViewAll?: () => void;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#142D4E] pb-2.5 ${compact ? 'mb-3' : 'mb-5'}`}>
      <div>
        <h2 id={id} className={`font-editorial font-bold text-[#142D4E] ${compact ? 'text-xl' : 'text-2xl'}`}>
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs sm:text-sm text-[#68778A]">{subtitle}</p>}
      </div>
      {onViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold text-[#D62828] hover:underline whitespace-nowrap shrink-0"
        >
          थप समाचार →
        </button>
      )}
    </div>
  );
}
