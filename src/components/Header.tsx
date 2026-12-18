import { useState } from 'react';
import { Menu, Search, ShieldCheck, X, CloudSun } from 'lucide-react';
import type { Article, SiteSettings, WeatherCity } from '../types/news.ts';
import { PROVINCES } from '../data/nepalGeography.ts';
import { adToBs, formatGregorianDate, formatNstTime, toNepaliDigits } from '../utils/nepaliDate.ts';
import { BrandLogo } from './BrandLogo.tsx';

export type ActiveRoute =
  | { view: 'home' }
  | { view: 'national' }
  | { view: 'province'; provinceId: string }
  | { view: 'category'; category: string }
  | { view: 'article'; slug: string }
  | { view: 'search'; initialQuery?: string }
  | { view: 'bookmarks' }
  | { view: 'policy'; slug: string }
  | { view: 'admin' };

interface HeaderProps {
  settings: SiteSettings;
  weather: WeatherCity[];
  breakingArticles: Article[];
  route: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  onSearchSubmit: (query: string) => void;
  bookmarkCount: number;
}

export function Header({
  settings,
  weather,
  breakingArticles,
  route,
  onNavigate,
  onSearchSubmit,
  bookmarkCount,
}: HeaderProps) {
  const [searchInput, setSearchInput] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const now = new Date();
  const bsDate = adToBs(now);
  const gregorianDate = formatGregorianDate(now);
  const nstTime = formatNstTime(now);
  const ktmWeather = weather[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchInput);
    setMobileOpen(false);
  };

  const navItems: Array<{ label: string; route: ActiveRoute; isActive: boolean }> = [
    { label: 'मुख्य पृष्ठ', route: { view: 'home' }, isActive: route.view === 'home' },
    { label: 'राष्ट्रिय', route: { view: 'national' }, isActive: route.view === 'national' },
    { label: 'राजनीति', route: { view: 'category', category: 'राजनीति' }, isActive: route.view === 'category' && route.category === 'राजनीति' },
    { label: 'अर्थतन्त्र', route: { view: 'category', category: 'अर्थतन्त्र' }, isActive: route.view === 'category' && route.category === 'अर्थतन्त्र' },
    { label: 'समाज', route: { view: 'category', category: 'समाज' }, isActive: route.view === 'category' && route.category === 'समाज' },
    { label: 'खोजमूलक', route: { view: 'category', category: 'खोजमूलक' }, isActive: route.view === 'category' && route.category === 'खोजमूलक' },
    { label: 'विचार', route: { view: 'category', category: 'विचार' }, isActive: route.view === 'category' && route.category === 'विचार' },
    { label: 'खेलकुद', route: { view: 'category', category: 'खेलकुद' }, isActive: route.view === 'category' && route.category === 'खेलकुद' },
    { label: 'संस्कृति', route: { view: 'category', category: 'मनोरञ्जन तथा संस्कृति' }, isActive: route.view === 'category' && route.category === 'मनोरञ्जन तथा संस्कृति' },
  ];

  return (
    <div className="bg-white border-b border-slate-200 no-print">
      {/* Top Utility Bar */}
      <div className="bg-[#142D4E] text-white/90 text-xs">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-semibold text-white">{bsDate.formattedNp}</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="font-mono-num text-white/80">{gregorianDate}</span>
            <span aria-hidden="true" className="text-white/40 hidden sm:inline">·</span>
            <span className="font-mono-num text-white/80 hidden sm:inline">{nstTime}</span>
            {ktmWeather && (
              <>
                <span aria-hidden="true" className="text-white/40 hidden md:inline">·</span>
                <span className="hidden md:inline-flex items-center gap-1 text-white/90">
                  <CloudSun className="w-3.5 h-3.5 text-[#D9A441]" />
                  <span>
                    {ktmWeather.cityNp}: {toNepaliDigits(ktmWeather.temperatureC)}°C ({ktmWeather.conditionNp})
                  </span>
                </span>
              </>
            )}
          </div>
          <div className="hidden md:flex items-center gap-3 text-white/80">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'policy', slug: 'contact' })}
              className="hover:text-white transition-colors"
            >
              सम्पर्क: {settings.contactEmail}
            </button>
            <span aria-hidden="true" className="text-white/40">·</span>
            <a href="/rss.xml" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              RSS
            </a>
          </div>
        </div>
      </div>

      {/* Main Masthead */}
      <header className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'home' })}
            className="flex items-center gap-2 sm:gap-3 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-[#142D4E]"
          >
            <div className="shrink-0">
              <BrandLogo
                primaryColor={settings.primaryNavy}
                accentColor={settings.breakingRed}
                goldColor={settings.accentGold}
                size={38}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="font-editorial text-[19px] sm:text-3xl font-bold tracking-tight text-[#142D4E] whitespace-nowrap">
                  {settings.publicationNameNp}
                </span>
                <span className="text-xs font-semibold tracking-widest text-[#68778A] uppercase hidden sm:inline whitespace-nowrap">
                  {settings.publicationNameEn}
                </span>
              </div>
              <p className="text-xs text-[#68778A] truncate hidden sm:block">{settings.tagline}</p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <form onSubmit={handleSearch} className="hidden lg:flex items-center border border-slate-300 rounded-md bg-[#F5F7FA] overflow-hidden focus-within:border-[#142D4E]">
            <label htmlFor="header-search" className="sr-only">समाचार खोज्नुहोस्</label>
            <input
              id="header-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="नेपाली वा अंग्रेजीमा खोज्नुहोस्..."
              className="w-56 px-3 py-1.5 text-sm bg-transparent text-[#182536] placeholder:text-[#68778A] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="खोज्नुहोस्"
              className="px-3 py-1.5 text-[#142D4E] hover:bg-slate-200/70 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'search' })}
            aria-label="खोज र अभिलेख"
            className="lg:hidden p-2 text-[#142D4E] border border-slate-200 rounded-md hover:bg-slate-100"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'bookmarks' })}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#182536] border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <span>बुकमार्क ({toNepaliDigits(bookmarkCount)})</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'admin' })}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-white rounded-md transition-colors whitespace-nowrap shrink-0"
            style={{ backgroundColor: settings.primaryNavy }}
          >
            <ShieldCheck className="w-4 h-4 text-[#D9A441]" />
            <span>समाचार कक्ष</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'मेनु बन्द गर्नुहोस्' : 'मेनु खोल्नुहोस्'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 text-[#142D4E] border border-slate-200 rounded-md"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Primary Category Navigation */}
      <nav aria-label="मुख्य समाचार मेनु" className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 hidden md:flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  item.isActive
                    ? 'border-[#D62828] text-[#D62828]'
                    : 'border-transparent text-[#182536] hover:text-[#142D4E] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 shrink-0 text-xs">
            <span className="text-[#68778A] font-medium">प्रदेश:</span>
            {PROVINCES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onNavigate({ view: 'province', provinceId: p.id })}
                className={`py-1 font-medium whitespace-nowrap shrink-0 transition-colors ${
                  route.view === 'province' && route.provinceId === p.id
                    ? 'text-[#D62828] underline underline-offset-4'
                    : 'text-[#142D4E] hover:text-[#D62828]'
                }`}
              >
                {p.nameNp.replace(' प्रदेश', '')}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 px-4 py-3 space-y-3 bg-[#F5F7FA]">
            <form onSubmit={handleSearch} className="flex items-center border border-slate-300 rounded-md bg-white overflow-hidden">
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="समाचार खोज्नुहोस्..."
                className="flex-1 px-3 py-2 text-sm focus:outline-none"
              />
              <button type="submit" aria-label="खोज" className="px-3 py-2 text-[#142D4E]">
                <Search className="w-4 h-4" />
              </button>
            </form>
            <div className="grid grid-cols-3 gap-2">
              {navItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    onNavigate(item.route);
                    setMobileOpen(false);
                  }}
                  className={`px-2.5 py-2 text-xs font-semibold rounded border text-left ${
                    item.isActive
                      ? 'bg-[#142D4E] text-white border-[#142D4E]'
                      : 'bg-white text-[#182536] border-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div>
              <div className="text-xs font-semibold text-[#68778A] mb-1.5">सात प्रदेश</div>
              <div className="grid grid-cols-2 gap-1.5">
                {PROVINCES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onNavigate({ view: 'province', provinceId: p.id });
                      setMobileOpen(false);
                    }}
                    className="px-2.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded text-left text-[#142D4E]"
                  >
                    {p.nameNp}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Breaking News Strip */}
      {settings.sections.breaking && breakingArticles.length > 0 && (
        <div
          className="text-white overflow-hidden"
          style={{ backgroundColor: settings.breakingRed }}
          role="region"
          aria-label="ब्रेकिङ समाचार"
        >
          <div className="max-w-7xl mx-auto px-4 flex items-center">
            <span className="py-2 pr-4 font-bold text-xs tracking-wider whitespace-nowrap shrink-0 border-r border-white/25">
              ताजा अपडेट
            </span>
            <div className="flex-1 overflow-hidden py-2 ml-3 relative">
              <div className="breaking-marquee gap-8 text-sm font-medium pl-2">
                {[...breakingArticles, ...breakingArticles].map((art, idx) => (
                  <button
                    key={`${art.id}-${idx}`}
                    type="button"
                    onClick={() => onNavigate({ view: 'article', slug: art.slug })}
                    className="whitespace-nowrap hover:underline text-left shrink-0"
                  >
                    {art.nepaliHeadline}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
