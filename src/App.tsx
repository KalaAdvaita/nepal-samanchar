import { useCallback, useEffect, useState } from 'react';
import type { Advertisement, Article, SiteSettings, WeatherCity } from './types/news.ts';
import { DEFAULT_SITE_SETTINGS } from './data/defaultSettings.ts';
import { PROVINCES } from './data/nepalGeography.ts';
import { Header, type ActiveRoute } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './components/HomePage.tsx';
import { ProvincePage } from './components/ProvincePage.tsx';
import { ArticleDetailPage } from './components/ArticleDetailPage.tsx';
import { SearchArchivePage } from './components/SearchArchivePage.tsx';
import { PolicyPageView } from './components/PolicyPageView.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';

const BOOKMARKS_KEY = 'nepal_news_bookmarks_v1';

function parseRouteFromUrl(): ActiveRoute {
  const params = new URLSearchParams(window.location.search);
  const article = params.get('article');
  if (article) return { view: 'article', slug: article };
  const province = params.get('province');
  if (province) return { view: 'province', provinceId: province };
  const category = params.get('category');
  if (category) return { view: 'category', category };
  const view = params.get('view');
  if (view === 'national') return { view: 'national' };
  if (view === 'search') return { view: 'search', initialQuery: params.get('q') || '' };
  if (view === 'bookmarks') return { view: 'bookmarks' };
  if (view === 'admin') return { view: 'admin' };
  const policy = params.get('policy');
  if (policy) return { view: 'policy', slug: policy };
  return { view: 'home' };
}

function buildUrlFromRoute(route: ActiveRoute): string {
  const params = new URLSearchParams();
  if (route.view === 'article') params.set('article', route.slug);
  else if (route.view === 'province') params.set('province', route.provinceId);
  else if (route.view === 'category') params.set('category', route.category);
  else if (route.view === 'national') params.set('view', 'national');
  else if (route.view === 'search') {
    params.set('view', 'search');
    if (route.initialQuery) params.set('q', route.initialQuery);
  } else if (route.view === 'bookmarks') params.set('view', 'bookmarks');
  else if (route.view === 'policy') params.set('policy', route.slug);
  else if (route.view === 'admin') params.set('view', 'admin');
  const qs = params.toString();
  return qs ? `/?${qs}` : '/';
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>(parseRouteFromUrl);
  const [articles, setArticles] = useState<Article[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [weather, setWeather] = useState<WeatherCity[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (res.ok) {
        const data = (await res.json()) as {
          articles: Article[];
          ads: Advertisement[];
          settings: SiteSettings;
        };
        setArticles(data.articles || []);
        setAds(data.ads || []);
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // Keep current state on transient failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
    fetch('/api/weather')
      .then((r) => (r.ok ? r.json() : { cities: [] }))
      .then((d: { cities: WeatherCity[] }) => setWeather(d.cities || []))
      .catch(() => {});
  }, [fetchBootstrap]);

  useEffect(() => {
    const handlePop = () => setRoute(parseRouteFromUrl());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    const siteLabel = `${settings.publicationNameNp} | ${settings.publicationNameEn}`;
    if (route.view === 'home') {
      document.title = `${siteLabel} — ${settings.tagline.replace(/।$/, '')}`;
    } else if (route.view === 'national') {
      document.title = `राष्ट्रिय समाचार | ${settings.publicationNameNp}`;
    } else if (route.view === 'province') {
      const prov = PROVINCES.find((p) => p.id === route.provinceId);
      document.title = `${prov ? prov.nameNp : 'प्रादेशिक समाचार'} | ${settings.publicationNameNp}`;
    } else if (route.view === 'category') {
      document.title = `${route.category} | ${settings.publicationNameNp}`;
    } else if (route.view === 'search') {
      document.title = route.initialQuery
        ? `खोज: ${route.initialQuery} | ${settings.publicationNameNp}`
        : `समाचार खोज तथा अभिलेख | ${settings.publicationNameNp}`;
    } else if (route.view === 'bookmarks') {
      document.title = `सुरक्षित समाचार | ${settings.publicationNameNp}`;
    } else if (route.view === 'policy') {
      const pol = settings.policies[route.slug];
      document.title = `${pol ? pol.titleNp : 'नीति तथा विवरण'} | ${settings.publicationNameNp}`;
    } else if (route.view === 'admin') {
      document.title = `समाचार कक्ष CMS | ${settings.publicationNameNp}`;
    }
  }, [route, settings]);

  const navigate = (nextRoute: ActiveRoute) => {
    setRoute(nextRoute);
    const nextUrl = buildUrlFromRoute(nextRoute);
    window.history.pushState({}, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBookmark = (articleId: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [articleId, ...prev];
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      return next;
    });
  };

  if (route.view === 'admin') {
    return (
      <AdminDashboard
        onExitAdmin={() => navigate({ view: 'home' })}
        onPublicDataChanged={fetchBootstrap}
      />
    );
  }

  const breakingArticles = articles
    .filter((a) => a.status === 'published' && a.isBreaking)
    .sort((a, b) => b.breakingPriority - a.breakingPriority);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#182536]">
      <Header
        settings={settings}
        weather={weather}
        breakingArticles={breakingArticles}
        route={route}
        onNavigate={navigate}
        onSearchSubmit={(q) => navigate({ view: 'search', initialQuery: q })}
        bookmarkCount={bookmarks.length}
      />

      {loading && articles.length === 0 ? (
        <main className="max-w-7xl mx-auto px-4 py-10 w-full flex-1">
          <div className="animate-pulse space-y-6">
            <div className="h-80 bg-slate-200 rounded-md" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="h-48 bg-slate-200 rounded-md" />
              <div className="h-48 bg-slate-200 rounded-md" />
              <div className="h-48 bg-slate-200 rounded-md" />
              <div className="h-48 bg-slate-200 rounded-md" />
            </div>
          </div>
        </main>
      ) : (
        <div className="flex-1">
          {route.view === 'home' && (
            <HomePage
              articles={articles}
              ads={ads}
              settings={settings}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onNavigate={navigate}
            />
          )}

          {route.view === 'province' && (
            <ProvincePage
              provinceId={route.provinceId}
              articles={articles}
              ads={ads}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onNavigate={navigate}
            />
          )}

          {route.view === 'article' && (
            <ArticleDetailPage
              slug={route.slug}
              allArticles={articles}
              ads={ads}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onNavigate={navigate}
            />
          )}

          {route.view === 'national' && (
            <SearchArchivePage
              articles={articles}
              nationalOnlyInit={true}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onNavigate={navigate}
            />
          )}

          {route.view === 'category' && (
            <SearchArchivePage
              key={route.category}
              articles={articles}
              initialCategory={route.category}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onNavigate={navigate}
            />
          )}

          {route.view === 'search' && (
            <SearchArchivePage
              key={route.initialQuery || 'all'}
              articles={articles}
              initialQuery={route.initialQuery || ''}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onNavigate={navigate}
            />
          )}

          {route.view === 'bookmarks' && (
            <SearchArchivePage
              articles={articles}
              bookmarksOnly={true}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onNavigate={navigate}
            />
          )}

          {route.view === 'policy' && (
            <PolicyPageView slug={route.slug} settings={settings} onNavigate={navigate} />
          )}
        </div>
      )}

      <Footer settings={settings} onNavigate={navigate} />
    </div>
  );
}
