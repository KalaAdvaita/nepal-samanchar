import { useState } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import type { Advertisement, Article } from '../types/news.ts';
import {
  getDistrictsByProvince,
  getProvinceById,
  PROVINCE_SUBSECTIONS,
} from '../data/nepalGeography.ts';
import { toNepaliDigits } from '../utils/nepaliDate.ts';
import { ArticleCard } from './ArticleCard.tsx';
import { AdBanner } from './AdBanner.tsx';
import type { ActiveRoute } from './Header.tsx';

export function ProvincePage({
  provinceId,
  articles,
  ads,
  bookmarks,
  onToggleBookmark,
  onNavigate,
}: {
  provinceId: string;
  articles: Article[];
  ads: Advertisement[];
  bookmarks: number[];
  onToggleBookmark: (id: number) => void;
  onNavigate: (route: ActiveRoute) => void;
}) {
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedSubsection, setSelectedSubsection] = useState<string>('ताजा समाचार');

  const province = getProvinceById(provinceId);
  if (!province) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-10">
        <p className="text-base text-[#68778A]">प्रदेश फेला परेन।</p>
      </main>
    );
  }

  const districts = getDistrictsByProvince(province.id);
  const provinceArticles = articles
    .filter((a) => a.status === 'published' && a.provinceId === province.id)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const filtered = provinceArticles.filter((a) => {
    if (selectedDistrict && a.districtId !== selectedDistrict) return false;
    if (selectedSubsection !== 'ताजा समाचार') {
      if (selectedSubsection === 'स्थानीय तह') return Boolean(a.municipality);
      if (selectedSubsection === 'संस्कृति') return a.category.includes('संस्कृति');
      if (a.category !== selectedSubsection) return false;
    }
    return true;
  });

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142D4E] hover:text-[#D62828]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>मुख्य पृष्ठमा फर्कनुहोस्</span>
        </button>
        <div className="text-xs text-[#68778A]">
          नेपाल → <span className="font-semibold text-[#142D4E]">{province.nameNp}</span>
          {selectedDistrict && (
            <> → <span className="font-semibold text-[#D62828]">{districts.find((d) => d.id === selectedDistrict)?.nameNp}</span></>
          )}
        </div>
      </div>

      {/* Province Identity Banner */}
      <section
        className="rounded-md p-6 sm:p-8 text-white"
        style={{ backgroundColor: province.accentHex }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold tracking-wider text-white/80">
              प्रदेश नं. {toNepaliDigits(province.number)} · {province.nameEn}
            </div>
            <h1 className="mt-1 font-editorial text-3xl sm:text-4xl font-bold text-white">
              {province.nameNp}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/90 max-w-2xl">
              {province.taglineNp}
            </p>
          </div>
          <div className="bg-black/25 px-4 py-2.5 rounded text-xs space-y-1">
            <div className="inline-flex items-center gap-1.5 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-[#D9A441]" />
              <span>राजधानी: {province.capitalNp}</span>
            </div>
            <div className="font-mono-num text-white/85">
              जिल्ला संख्या: {toNepaliDigits(districts.length)} · प्रकाशित समाचार: {toNepaliDigits(provinceArticles.length)}
            </div>
          </div>
        </div>
      </section>

      <AdBanner ads={ads} placement="provincial_page" />

      {/* 13 Provincial Subsections Filter */}
      <section aria-label="प्रादेशिक उपविधा" className="bg-white border border-slate-200 rounded-md p-4 space-y-4">
        <div>
          <div className="text-xs font-bold text-[#68778A] mb-2">प्रादेशिक विधाहरू</div>
          <div className="flex flex-wrap gap-2">
            {PROVINCE_SUBSECTIONS.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubsection(sub)}
                className={`px-3 py-1.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap ${
                  selectedSubsection === sub
                    ? 'bg-[#142D4E] text-white border-[#142D4E]'
                    : 'bg-[#F5F7FA] text-[#182536] border-slate-200 hover:border-[#142D4E]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* Districts Filter */}
        <div className="pt-3 border-t border-slate-100">
          <div className="text-xs font-bold text-[#68778A] mb-2">
            जिल्ला अनुसार समाचार ({toNepaliDigits(districts.length)} जिल्ला)
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDistrict('')}
              className={`px-2.5 py-1 text-xs font-semibold rounded border ${
                selectedDistrict === ''
                  ? 'bg-[#D62828] text-white border-[#D62828]'
                  : 'bg-white text-[#182536] border-slate-200 hover:border-[#142D4E]'
              }`}
            >
              सबै जिल्ला ({toNepaliDigits(provinceArticles.length)})
            </button>
            {districts.map((d) => {
              const count = provinceArticles.filter((a) => a.districtId === d.id).length;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDistrict(d.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                    selectedDistrict === d.id
                      ? 'bg-[#D62828] text-white border-[#D62828]'
                      : 'bg-white text-[#182536] border-slate-200 hover:border-[#142D4E]'
                  }`}
                >
                  {d.nameNp} ({toNepaliDigits(count)})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Featured + Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-8 text-center">
          <p className="text-base font-semibold text-[#182536]">
            यो फिल्टरमा हाल थप समाचार उपलब्ध छैन।
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedDistrict('');
              setSelectedSubsection('ताजा समाचार');
            }}
            className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#142D4E] rounded"
          >
            सबै प्रादेशिक समाचार हेर्नुहोस्
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {featured && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8">
                <ArticleCard
                  article={featured}
                  onOpenArticle={(slug) => onNavigate({ view: 'article', slug })}
                  isBookmarked={bookmarks.includes(featured.id)}
                  onToggleBookmark={onToggleBookmark}
                />
              </div>
              <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-md p-5">
                <h2 className="text-base font-bold text-[#142D4E] border-b-2 border-[#142D4E] pb-2 mb-3">
                  स्थानीय तह र जिल्लागत सारांश
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {districts.slice(0, 8).map((d) => (
                    <li key={d.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => setSelectedDistrict(d.id)}
                          className="font-semibold text-[#182536] hover:text-[#D62828]"
                        >
                          {d.nameNp}
                        </button>
                        <div className="text-xs text-[#68778A]">सदरमुकाम: {d.headquartersNp}</div>
                      </div>
                      <span className="text-xs font-mono-num text-[#68778A]">
                        {toNepaliDigits(provinceArticles.filter((a) => a.districtId === d.id).length)}
                      </span>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          )}

          {rest.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {rest.map((art) => (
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
        </div>
      )}
    </main>
  );
}
