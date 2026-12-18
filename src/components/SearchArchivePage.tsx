import { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { Article } from '../types/news.ts';
import {
  getDistrictsByProvince,
  MAIN_CATEGORIES,
  PROVINCES,
} from '../data/nepalGeography.ts';
import { filterArticles } from '../utils/editorial.ts';
import { toNepaliDigits } from '../utils/nepaliDate.ts';
import { ArticleCard } from './ArticleCard.tsx';
import type { ActiveRoute } from './Header.tsx';

export function SearchArchivePage({
  articles,
  initialQuery = '',
  initialCategory = '',
  nationalOnlyInit = false,
  bookmarksOnly = false,
  bookmarks,
  onToggleBookmark,
  onNavigate,
}: {
  articles: Article[];
  initialQuery?: string;
  initialCategory?: string;
  nationalOnlyInit?: boolean;
  bookmarksOnly?: boolean;
  bookmarks: number[];
  onToggleBookmark: (id: number) => void;
  onNavigate: (route: ActiveRoute) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [provinceId, setProvinceId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [nationalOnly, setNationalOnly] = useState(nationalOnlyInit);
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const pageSize = 12;
  const availableDistricts = provinceId ? getDistrictsByProvince(provinceId) : [];

  const sourceList = bookmarksOnly
    ? articles.filter((a) => bookmarks.includes(a.id))
    : articles;

  const matched = filterArticles(sourceList, {
    query,
    category,
    provinceId,
    districtId,
    nationalOnly,
    dateFrom,
    dateTo,
    sortBy,
  });

  const totalPages = Math.max(1, Math.ceil(matched.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = matched.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const suggestions = ['संसद्', 'राष्ट्र बैंक', 'म्याग्दी', 'जनकपुर', 'कर्णाली', 'क्रिकेट', 'विद्युत्'];

  const title = bookmarksOnly
    ? 'सुरक्षित गरिएका समाचार (बुकमार्क)'
    : nationalOnlyInit
    ? 'राष्ट्रिय समाचार अभिलेख'
    : initialCategory
    ? `${initialCategory} समाचार`
    : 'समाचार खोज तथा अभिलेख';

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142D4E] hover:text-[#D62828]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>मुख्य पृष्ठ</span>
        </button>
        <div className="text-xs font-mono-num text-[#68778A]">
          कुल नतिजा: <strong className="text-[#142D4E]">{toNepaliDigits(matched.length)}</strong>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 space-y-4">
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#142D4E]">{title}</h1>

        {/* Search Input + Quick Suggestions */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <label htmlFor="archive-search-input" className="sr-only">नेपाली युनिकोड खोज</label>
            <Search className="w-4 h-4 text-[#68778A] absolute left-3 top-3" />
            <input
              id="archive-search-input"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="शीर्षक, जिल्ला, नगरपालिका, स्रोत वा विषय खोज्नुहोस्..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#142D4E]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="archive-category" className="sr-only">विधा</label>
            <select
              id="archive-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-[#142D4E]"
            >
              <option value="">सबै विधा</option>
              {MAIN_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="archive-sort" className="sr-only">क्रम</label>
            <select
              id="archive-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'popular')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-[#142D4E]"
            >
              <option value="recent">नवीनतम पहिले</option>
              <option value="popular">सर्वाधिक पठित</option>
            </select>
          </div>
        </div>

        {/* Province / District / Date filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <select
            aria-label="प्रदेश छनोट"
            value={provinceId}
            onChange={(e) => {
              setProvinceId(e.target.value);
              setDistrictId('');
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          >
            <option value="">सबै प्रदेश</option>
            {PROVINCES.map((p) => (
              <option key={p.id} value={p.id}>{p.nameNp}</option>
            ))}
          </select>

          <select
            aria-label="जिल्ला छनोट"
            value={districtId}
            disabled={!provinceId}
            onChange={(e) => {
              setDistrictId(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-slate-300 rounded bg-white disabled:bg-slate-100"
          >
            <option value="">सबै जिल्ला</option>
            {availableDistricts.map((d) => (
              <option key={d.id} value={d.id}>{d.nameNp}</option>
            ))}
          </select>

          <input
            type="date"
            aria-label="सुरु मिति"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          />

          <input
            type="date"
            aria-label="अन्तिम मिति"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          />

          <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#182536] border border-slate-200 rounded bg-[#F5F7FA]">
            <input
              type="checkbox"
              checked={nationalOnly}
              onChange={(e) => {
                setNationalOnly(e.target.checked);
                setPage(1);
              }}
            />
            <span>राष्ट्रिय समाचार मात्र</span>
          </label>
        </div>

        {/* Search Suggestions */}
        {!bookmarksOnly && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#68778A]">सुझाव शब्द:</span>
            {suggestions.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => {
                  setQuery(word);
                  setPage(1);
                }}
                className="px-2.5 py-1 rounded border border-slate-200 bg-[#F5F7FA] hover:border-[#142D4E] text-[#142D4E]"
              >
                {word}
              </button>
            ))}
          </div>
        )}
      </section>

      {paginated.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-10 text-center">
          <p className="text-base font-semibold text-[#182536]">
            {bookmarksOnly ? 'अहिलेसम्म कुनै समाचार बुकमार्क गरिएको छैन।' : 'खोजिएको विवरणअनुसार समाचार फेला परेन।'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginated.map((art) => (
            <ArticleCard
              key={art.id}
              article={art}
              onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
              isBookmarked={bookmarks.includes(art.id)}
              onToggleBookmark={onToggleBookmark}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i + 1)}
              className={`px-3 py-1.5 text-xs font-bold rounded border font-mono-num ${
                currentPage === i + 1
                  ? 'bg-[#142D4E] text-white border-[#142D4E]'
                  : 'bg-white text-[#182536] border-slate-200'
              }`}
            >
              {toNepaliDigits(i + 1)}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
