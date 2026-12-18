import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  FilePlus2,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  RefreshCw,
  Rss,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import type {
  Advertisement,
  Article,
  CommentItem,
  EditorialLog,
  MediaAsset,
  NewsUser,
  RssInboxItem,
  RssSource,
  SiteSettings,
  UserRole,
} from '../types/news.ts';
import { DISTRICTS, MAIN_CATEGORIES, PROVINCES } from '../data/nepalGeography.ts';
import { adToBs, toNepaliDigits } from '../utils/nepaliDate.ts';
import { AdminArticleEditor } from './AdminArticleEditor.tsx';

type AdminTab =
  | 'dashboard'
  | 'add_news'
  | 'all_news'
  | 'national_news'
  | 'provincial_news'
  | 'drafts'
  | 'pending_review'
  | 'published'
  | 'scheduled'
  | 'breaking'
  | 'featured'
  | 'rss_collector'
  | 'categories'
  | 'provinces'
  | 'districts'
  | 'reporters'
  | 'editors'
  | 'media'
  | 'ads'
  | 'comments'
  | 'newsletter'
  | 'analytics'
  | 'settings';

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'सुपर एडमिन',
  EDITOR_IN_CHIEF: 'प्रधान सम्पादक',
  NEWS_EDITOR: 'समाचार सम्पादक',
  PROVINCIAL_EDITOR: 'प्रादेशिक सम्पादक',
  DISTRICT_REPORTER: 'जिल्ला संवाददाता',
  REPORTER: 'संवाददाता',
  MEDIA_CONTRIBUTOR: 'मिडिया योगदानकर्ता',
  FACT_CHECKER: 'तथ्य जाँचकर्ता',
};

interface OverviewData {
  totalArticles: number;
  byStatus: { status: string; count: number }[];
  byProvince: { provinceId: string; count: number }[];
  byCategory: { category: string; count: number }[];
  bySource: { source: string; count: number }[];
  mostViewed: Article[];
  logs: EditorialLog[];
  subscribersCount: number;
  pendingComments: number;
}

export function AdminDashboard({
  onExitAdmin,
  onPublicDataChanged,
}: {
  onExitAdmin: () => void;
  onPublicDataChanged: () => void;
}) {
  // Keep auth token strictly in React memory (never localStorage)
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<NewsUser | null>(null);
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);

  // Auth forms
  const [setupName, setSetupName] = useState('प्रधान सम्पादक');
  const [setupEmail, setSetupEmail] = useState('editor@nepalnews.local');
  const [setupPassword, setSetupPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('editor@nepalnews.local');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [rssSources, setRssSources] = useState<RssSource[]>([]);
  const [rssInbox, setRssInbox] = useState<RssInboxItem[]>([]);
  const [users, setUsers] = useState<NewsUser[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [comments, setComments] = useState<(CommentItem & { articleHeadline?: string })[]>([]);
  const [subscribers, setSubscribers] = useState<{ id: number; email: string; active: number; subscribed_at: string }[]>([]);
  const [contacts, setContacts] = useState<{ id: number; name: string; email: string; subject: string; message: string; created_at: string }[]>([]);
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const [statusBanner, setStatusBanner] = useState('');
  const [rssLoading, setRssLoading] = useState(false);

  // Add user / media / ad / rss forms
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'REPORTER' as UserRole, provinceId: 'bagmati' });
  const [newMedia, setNewMedia] = useState({ title: '', url: '', credit: 'प्रतीकात्मक तस्बिर', source: 'नेपाल समाचार' });
  const [newAd, setNewAd] = useState({ title: '', placement: 'sidebar' as Advertisement['placement'], sponsorName: '', destinationUrl: '#' });
  const [newRss, setNewRss] = useState({ name: '', feedUrl: '', defaultCategory: 'राष्ट्रिय', defaultProvinceId: 'bagmati' });
  const [selectedPolicySlug, setSelectedPolicySlug] = useState('about');

  useEffect(() => {
    fetch('/api/auth/bootstrap-status')
      .then((r) => r.json())
      .then((d: { needsSetup: boolean }) => setNeedsSetup(d.needsSetup))
      .catch(() => setNeedsSetup(false));
  }, []);

  const loadDashboardData = useCallback(
    async (authToken: string, authUser: NewsUser) => {
      const headers = { Authorization: `Bearer ${authToken}` };
      try {
        const [ovRes, artRes, rssRes, medRes, engRes, bootRes] = await Promise.all([
          fetch('/api/admin/overview', { headers }),
          fetch('/api/admin/articles', { headers }),
          fetch('/api/admin/rss', { headers }),
          fetch('/api/admin/media', { headers }),
          fetch('/api/admin/engagement', { headers }),
          fetch('/api/bootstrap'),
        ]);
        if (ovRes.ok) setOverview(await ovRes.json());
        if (artRes.ok) {
          const d = (await artRes.json()) as { articles: Article[] };
          setArticles(d.articles || []);
        }
        if (rssRes.ok) {
          const d = (await rssRes.json()) as { sources: RssSource[]; inbox: RssInboxItem[] };
          setRssSources(d.sources || []);
          setRssInbox(d.inbox || []);
        }
        if (medRes.ok) {
          const d = (await medRes.json()) as { media: MediaAsset[] };
          setMedia(d.media || []);
        }
        if (engRes.ok) {
          const d = (await engRes.json()) as {
            comments: (CommentItem & { articleHeadline?: string })[];
            subscribers: { id: number; email: string; active: number; subscribed_at: string }[];
            contacts: { id: number; name: string; email: string; subject: string; message: string; created_at: string }[];
          };
          setComments(d.comments || []);
          setSubscribers(d.subscribers || []);
          setContacts(d.contacts || []);
        }
        if (bootRes.ok) {
          const b = (await bootRes.json()) as { settings: SiteSettings };
          setSettingsForm(b.settings);
        }
        if (['SUPER_ADMIN', 'EDITOR_IN_CHIEF'].includes(authUser.role)) {
          const uRes = await fetch('/api/admin/users', { headers });
          if (uRes.ok) setUsers(((await uRes.json()) as { users: NewsUser[] }).users || []);
        }
        if (['SUPER_ADMIN', 'EDITOR_IN_CHIEF', 'NEWS_EDITOR'].includes(authUser.role)) {
          const aRes = await fetch('/api/admin/ads', { headers });
          if (aRes.ok) setAds(((await aRes.json()) as { ads: Advertisement[] }).ads || []);
        }
      } catch {
        setStatusBanner('ड्यासबोर्ड डेटा लोड गर्दा समस्या आयो।');
      }
    },
    []
  );

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: setupName, email: setupEmail, password: setupPassword }),
      });
      const data = (await res.json()) as { token?: string; user?: NewsUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'सेटअप असफल भयो।');
        return;
      }
      setToken(data.token);
      setUser(data.user);
      setNeedsSetup(false);
      await loadDashboardData(data.token, data.user);
    } catch {
      setAuthError('सञ्जाल त्रुटि भयो।');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as { token?: string; user?: NewsUser; error?: string };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'लगइन असफल भयो।');
        return;
      }
      setToken(data.token);
      setUser(data.user);
      await loadDashboardData(data.token, data.user);
    } catch {
      setAuthError('सञ्जाल त्रुटि भयो।');
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    }
    setToken('');
    setUser(null);
  };

  const handleRssRefresh = async () => {
    setRssLoading(true);
    setStatusBanner('');
    try {
      const res = await fetch('/api/admin/rss/refresh', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = (await res.json()) as { fetchedSources: number; addedItems: number; inbox: RssInboxItem[] };
      setRssInbox(d.inbox || []);
      setStatusBanner(`${toNepaliDigits(d.fetchedSources)} समाचार स्रोतबाट ${toNepaliDigits(d.addedItems)} नयाँ समाचार संकलन गरियो।`);
    } catch {
      setStatusBanner('RSS संकलन असफल भयो।');
    } finally {
      setRssLoading(false);
    }
  };

  const handleImportRss = async (id: number, publish: boolean) => {
    const res = await fetch(`/api/admin/rss/inbox/${id}/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ publish }),
    });
    if (res.ok && user) {
      setStatusBanner(publish ? 'समाचार प्रत्यक्ष प्रकाशन गरियो।' : 'समाचार समीक्षा कक्षमा आयात गरियो।');
      await loadDashboardData(token, user);
      onPublicDataChanged();
    }
  };

  const handleDismissRss = async (id: number) => {
    await fetch(`/api/admin/rss/inbox/${id}/dismiss`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setRssInbox((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleBreaking = async (art: Article) => {
    const res = await fetch(`/api/admin/articles/${art.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isBreaking: !art.isBreaking }),
    });
    if (res.ok && user) {
      await loadDashboardData(token, user);
      onPublicDataChanged();
    }
  };

  const handleQuickStatus = async (art: Article, status: Article['status']) => {
    const res = await fetch(`/api/admin/articles/${art.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status, verificationStatus: status === 'published' ? 'प्रमाणित' : art.verificationStatus }),
    });
    if (res.ok && user) {
      setStatusBanner(`अवस्था अद्यावधिक भयो: ${status}`);
      await loadDashboardData(token, user);
      onPublicDataChanged();
    }
  };

  const handleDeleteArticle = async (id: number) => {
    const res = await fetch(`/api/admin/articles/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok && user) {
      setStatusBanner('समाचार हटाइयो।');
      await loadDashboardData(token, user);
      onPublicDataChanged();
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(newUser),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) setStatusBanner(d.error || 'प्रयोगकर्ता थप्न सकिएन।');
    else if (user) {
      setNewUser({ name: '', email: '', password: '', role: 'REPORTER', provinceId: 'bagmati' });
      setStatusBanner('नयाँ समाचार कक्ष प्रयोगकर्ता थपियो।');
      await loadDashboardData(token, user);
    }
  };

  const handleMediaUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const res = await fetch('/api/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: newMedia.title || file.name,
          dataUrl,
          credit: newMedia.credit,
          source: newMedia.source,
          isIllustrative: true,
        }),
      });
      if (res.ok && user) {
        setNewMedia({ title: '', url: '', credit: 'प्रतीकात्मक तस्बिर', source: 'नेपाल समाचार' });
        await loadDashboardData(token, user);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddMediaUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...newMedia, isIllustrative: true }),
    });
    if (res.ok && user) {
      setNewMedia({ title: '', url: '', credit: 'प्रतीकात्मक तस्बिर', source: 'नेपाल समाचार' });
      await loadDashboardData(token, user);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      setStatusBanner('वेबसाइट सेटिङ तथा नीतिहरू सुरक्षित गरियो।');
      onPublicDataChanged();
    }
  };

  // === AUTH GATE ===
  if (!token || !user) {
    return (
      <main className="max-w-md mx-auto px-4 py-12">
        <button
          type="button"
          onClick={onExitAdmin}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142D4E] hover:text-[#D62828] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>सार्वजनिक पोर्टलमा फर्कनुहोस्</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-md p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-[#142D4E]" />
            <div>
              <h1 className="font-editorial text-2xl font-bold text-[#142D4E]">
                {needsSetup ? 'प्रथम समाचार कक्ष सेटअप' : 'समाचार कक्ष लगइन'}
              </h1>
              <p className="text-xs text-[#68778A]">
                {needsSetup
                  ? 'सुपर एडमिन खाता र पासवर्ड एकपटक सुरक्षित रूपमा सेट गर्नुहोस्।'
                  : 'नेपाल समाचार (NEPAL NEWS) सम्पादकीय व्यवस्थापन प्रणाली'}
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 text-xs font-semibold bg-red-50 border border-red-200 text-red-800 rounded">
              {authError}
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleBootstrapAdmin} className="space-y-3.5">
              <div>
                <label htmlFor="setup-name" className="block text-xs font-bold mb-1">प्रशासक / प्रधान सम्पादक नाम</label>
                <input
                  id="setup-name"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div>
                <label htmlFor="setup-email" className="block text-xs font-bold mb-1">प्रशासक इमेल</label>
                <input
                  id="setup-email"
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div>
                <label htmlFor="setup-pass" className="block text-xs font-bold mb-1">नयाँ पासवर्ड (कम्तीमा ८ अक्षर)</label>
                <input
                  id="setup-pass"
                  type="password"
                  required
                  minLength={8}
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  placeholder="सुरक्षित पासवर्ड राख्नुहोस्"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-bold text-white bg-[#142D4E] rounded hover:bg-[#1e406d]"
              >
                समाचार कक्ष सक्रिय गर्नुहोस्
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label htmlFor="login-email" className="block text-xs font-bold mb-1">प्रयोगकर्ता इमेल</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div>
                <label htmlFor="login-pass" className="block text-xs font-bold mb-1">पासवर्ड</label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-bold text-white bg-[#142D4E] rounded hover:bg-[#1e406d]"
              >
                प्रवेश गर्नुहोस्
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  // Filter articles for each CMS queue tab
  const filteredArticles = articles.filter((a) => {
    if (activeTab === 'national_news') return a.isNational;
    if (activeTab === 'provincial_news') return !a.isNational;
    if (activeTab === 'drafts') return a.status === 'draft';
    if (activeTab === 'pending_review') return a.status === 'pending_review' || a.status === 'fact_check';
    if (activeTab === 'published') return a.status === 'published';
    if (activeTab === 'scheduled') return a.status === 'scheduled';
    if (activeTab === 'breaking') return a.isBreaking;
    if (activeTab === 'featured') return a.isFeatured;
    return true;
  });

  const menuItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'ड्यासबोर्ड', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'add_news', label: 'समाचार थप्नुहोस्', icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'all_news', label: 'सबै समाचार', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'national_news', label: 'राष्ट्रिय समाचार', icon: <Globe className="w-4 h-4" /> },
    { id: 'provincial_news', label: 'प्रादेशिक समाचार', icon: <Globe className="w-4 h-4" /> },
    { id: 'drafts', label: 'मस्यौदा लेख', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'pending_review', label: 'समीक्षा प्रतीक्षारत', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'published', label: 'प्रकाशित समाचार', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'scheduled', label: 'तालिकाबद्ध', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'breaking', label: 'ब्रेकिङ समाचार', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'featured', label: 'विशेष समाचार', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'rss_collector', label: 'समाचार संकलन (RSS)', icon: <Rss className="w-4 h-4" /> },
    { id: 'categories', label: 'समाचार विधा', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'provinces', label: 'सात प्रदेश', icon: <Globe className="w-4 h-4" /> },
    { id: 'districts', label: 'जिल्ला व्यवस्थापन', icon: <Globe className="w-4 h-4" /> },
    { id: 'reporters', label: 'संवाददाता व्यवस्थापन', icon: <Users className="w-4 h-4" /> },
    { id: 'editors', label: 'सम्पादक व्यवस्थापन', icon: <Users className="w-4 h-4" /> },
    { id: 'media', label: 'मिडिया पुस्तकालय', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'ads', label: 'विज्ञापन व्यवस्थापन', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'comments', label: 'प्रतिक्रिया (Comments)', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'newsletter', label: 'समाचारपत्र (Newsletter)', icon: <Users className="w-4 h-4" /> },
    { id: 'analytics', label: 'विश्लेषण (Analytics)', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: 'वेबसाइट सेटिङ', icon: <Settings className="w-4 h-4" /> },
  ];

  const isQueueTab = [
    'all_news',
    'national_news',
    'provincial_news',
    'drafts',
    'pending_review',
    'published',
    'scheduled',
    'breaking',
    'featured',
  ].includes(activeTab);

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      {/* CMS Top Bar */}
      <div className="bg-[#142D4E] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white border border-white/20 px-2.5 py-1.5 rounded"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>वेबसाइट हेर्नुहोस्</span>
          </button>
          <div>
            <div className="font-bold text-sm">नेपाल समाचार — समाचार कक्ष CMS</div>
            <div className="text-[11px] text-white/75">
              {user.name} · {ROLE_LABELS[user.role]}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>बाहिर निस्कनुहोस्</span>
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Menu */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-md p-3">
          <nav aria-label="समाचार कक्ष मेनु" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'add_news') setEditingArticle(null);
                }}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded text-left transition-colors ${
                  activeTab === item.id
                    ? 'bg-[#142D4E] text-white'
                    : 'text-[#182536] hover:bg-[#F5F7FA]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <section className="lg:col-span-9 space-y-5">
          {statusBanner && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold rounded">
              {statusBanner}
            </div>
          )}

          {/* 1. DASHBOARD OR ANALYTICS */}
          {(activeTab === 'dashboard' || activeTab === 'analytics') && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard label="कुल समाचार" value={toNepaliDigits(overview.totalArticles)} />
                <StatCard
                  label="प्रकाशित"
                  value={toNepaliDigits(overview.byStatus.find((s) => s.status === 'published')?.count || 0)}
                />
                <StatCard label="समाचारपत्र सदस्य" value={toNepaliDigits(overview.subscribersCount)} />
                <StatCard label="समीक्षा प्रतीक्षारत" value={toNepaliDigits(overview.byStatus.find((s) => s.status === 'pending_review')?.count || 0)} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-md p-5">
                  <h3 className="font-bold text-sm text-[#142D4E] border-b border-slate-200 pb-2 mb-3">
                    प्रदेश अनुसार प्रकाशित समाचार
                  </h3>
                  <div className="space-y-2.5">
                    {PROVINCES.map((p) => {
                      const count = overview.byProvince.find((x) => x.provinceId === p.id)?.count || 0;
                      const pct = Math.min(100, Math.round((count / Math.max(1, overview.totalArticles)) * 100));
                      return (
                        <div key={p.id} className="text-xs">
                          <div className="flex justify-between font-medium mb-1">
                            <span>{p.nameNp}</span>
                            <span className="font-mono-num">{toNepaliDigits(count)}</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded overflow-hidden">
                            <div className="h-full bg-[#142D4E]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-md p-5">
                  <h3 className="font-bold text-sm text-[#142D4E] border-b border-slate-200 pb-2 mb-3">
                    विधा र स्रोत वितरण
                  </h3>
                  <div className="space-y-2 text-xs">
                    {overview.byCategory.slice(0, 8).map((c) => (
                      <div key={c.category} className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="font-medium">{c.category}</span>
                        <span className="font-mono-num font-bold text-[#142D4E]">{toNepaliDigits(c.count)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-md p-5">
                <h3 className="font-bold text-sm text-[#142D4E] border-b border-slate-200 pb-2 mb-3">
                  सम्पादकीय कार्य अभिलेख (Editorial Audit Trail)
                </h3>
                <div className="divide-y divide-slate-100 text-xs max-h-60 overflow-y-auto">
                  {overview.logs.map((log) => (
                    <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-bold text-[#142D4E]">{log.actorName}</span> ({log.action}) — {log.details}
                      </div>
                      <span className="text-[#68778A] font-mono-num">{adToBs(new Date(log.createdAt)).formattedNp}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. ADD / EDIT NEWS */}
          {activeTab === 'add_news' && (
            <AdminArticleEditor
              token={token}
              currentUser={user}
              editingArticle={editingArticle}
              media={media}
              onSaved={async () => {
                setEditingArticle(null);
                setActiveTab('all_news');
                setStatusBanner('समाचार सफलतापूर्वक सुरक्षित गरियो।');
                await loadDashboardData(token, user);
                onPublicDataChanged();
              }}
              onCancel={() => {
                setEditingArticle(null);
                setActiveTab('all_news');
              }}
            />
          )}

          {/* 3-11. ARTICLE QUEUES */}
          {isQueueTab && (
            <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-editorial text-xl font-bold text-[#142D4E]">
                  समाचार सूची ({toNepaliDigits(filteredArticles.length)})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingArticle(null);
                    setActiveTab('add_news');
                  }}
                  className="px-3.5 py-2 text-xs font-bold bg-[#142D4E] text-white rounded"
                >
                  + नयाँ समाचार थप्नुहोस्
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#68778A]">
                      <th className="py-2 pr-3">शीर्षक</th>
                      <th className="py-2 px-2">विधा / प्रदेश</th>
                      <th className="py-2 px-2">स्रोत</th>
                      <th className="py-2 px-2">अवस्था</th>
                      <th className="py-2 px-2 text-right">भ्युज</th>
                      <th className="py-2 pl-2 text-right">कार्य</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredArticles.map((art) => (
                      <tr key={art.id} className="hover:bg-[#F5F7FA]">
                        <td className="py-2.5 pr-3 font-semibold text-[#182536] max-w-xs">
                          <div className="line-clamp-2">{art.nepaliHeadline}</div>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          {art.category} · {PROVINCES.find((p) => p.id === art.provinceId)?.nameNp.replace(' प्रदेश', '')}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-[#68778A]">{art.originalSource}</td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <span className="font-semibold text-[#142D4E]">{art.status}</span>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num">{toNepaliDigits(art.views)}</td>
                        <td className="py-2.5 pl-2 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingArticle(art);
                              setActiveTab('add_news');
                            }}
                            className="px-2 py-1 border border-slate-300 rounded hover:border-[#142D4E]"
                          >
                            सम्पादन
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBreaking(art)}
                            className={`px-2 py-1 rounded border ${
                              art.isBreaking ? 'bg-[#D62828] text-white border-[#D62828]' : 'border-slate-300'
                            }`}
                          >
                            ब्रेकिङ
                          </button>
                          {art.status !== 'published' && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(art, 'published')}
                              className="px-2 py-1 bg-emerald-700 text-white rounded"
                            >
                              प्रकाशन
                            </button>
                          )}
                          {['SUPER_ADMIN', 'EDITOR_IN_CHIEF', 'NEWS_EDITOR'].includes(user.role) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteArticle(art.id)}
                              className="px-2 py-1 text-red-700 hover:underline"
                            >
                              हटाउनुहोस्
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 12. RSS AGGREGATOR */}
          {activeTab === 'rss_collector' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-editorial text-xl font-bold text-[#142D4E]">स्वचालित समाचार संकलन (RSS)</h2>
                  <p className="text-xs text-[#68778A]">
                    स्रोत-उल्लेखित सारांश र मूल लिङ्कसहित ताजा समाचार संकलन र प्रमाणीकरण प्रणाली
                  </p>
                </div>
                <button
                  type="button"
                  disabled={rssLoading}
                  onClick={handleRssRefresh}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#D62828] rounded hover:bg-[#b51f1f] disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${rssLoading ? 'animate-spin' : ''}`} />
                  <span>{rssLoading ? 'संकलन हुँदैछ...' : 'ताजा समाचार संकलन (Refresh Latest News)'}</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-md p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#142D4E]">संकलित समाचार इनबक्स ({toNepaliDigits(rssInbox.length)})</h3>
                {rssInbox.length === 0 ? (
                  <p className="text-xs text-[#68778A]">
                    नयाँ संकलित समाचार हेर्न माथिको &quot;ताजा समाचार संकलन&quot; बटन थिच्नुहोस्।
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {rssInbox.map((item) => (
                      <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#D62828]">
                            {item.sourceName} · {item.suggestedCategory} · {adToBs(new Date(item.pubDate)).formattedNp}
                          </div>
                          <div className="text-sm font-bold text-[#182536] mt-0.5">{item.originalTitle}</div>
                          {item.snippet && <p className="text-xs text-[#68778A] mt-1 line-clamp-2">{item.snippet}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleImportRss(item.id, false)}
                            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:border-[#142D4E]"
                          >
                            समीक्षामा ल्याउनुहोस्
                          </button>
                          <button
                            type="button"
                            onClick={() => handleImportRss(item.id, true)}
                            className="px-3 py-1.5 text-xs font-semibold bg-[#142D4E] text-white rounded"
                          >
                            आयात र प्रकाशन
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissRss(item.id)}
                            className="px-2 py-1.5 text-xs text-[#68778A] hover:text-red-700"
                          >
                            हटाउनुहोस्
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-md p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#142D4E]">सक्रिय RSS स्रोतहरू ({toNepaliDigits(rssSources.length)})</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {rssSources.map((s) => (
                    <div key={s.id} className="p-2.5 border border-slate-200 rounded">
                      <div className="font-bold text-[#142D4E]">{s.name}</div>
                      <div className="text-[#68778A] truncate">{s.feedUrl}</div>
                    </div>
                  ))}
                </div>
                {['SUPER_ADMIN', 'EDITOR_IN_CHIEF', 'NEWS_EDITOR'].includes(user.role) && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch('/api/admin/rss/sources', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify(newRss),
                      });
                      if (res.ok) {
                        setNewRss({ name: '', feedUrl: '', defaultCategory: 'राष्ट्रिय', defaultProvinceId: 'bagmati' });
                        await loadDashboardData(token, user);
                      }
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100"
                  >
                    <input
                      required
                      placeholder="स्रोत नाम"
                      value={newRss.name}
                      onChange={(e) => setNewRss({ ...newRss, name: e.target.value })}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                    />
                    <input
                      required
                      type="url"
                      placeholder="https://.../feed"
                      value={newRss.feedUrl}
                      onChange={(e) => setNewRss({ ...newRss, feedUrl: e.target.value })}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded sm:col-span-2"
                    />
                    <button type="submit" className="px-3 py-1.5 text-xs font-bold bg-[#142D4E] text-white rounded">
                      RSS थप्नुहोस्
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* 13-15. CATEGORIES, PROVINCES, DISTRICTS */}
          {activeTab === 'categories' && (
            <div className="bg-white border border-slate-200 rounded-md p-5">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E] mb-4">समाचार विधा व्यवस्थापन</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                {MAIN_CATEGORIES.map((c) => (
                  <div key={c} className="p-3 border border-slate-200 rounded flex justify-between">
                    <span className="font-semibold">{c}</span>
                    <span className="font-mono-num text-[#68778A]">
                      {toNepaliDigits(articles.filter((a) => a.category === c).length)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'provinces' && (
            <div className="bg-white border border-slate-200 rounded-md p-5">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E] mb-4">सात प्रदेश व्यवस्थापन</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {PROVINCES.map((p) => (
                  <div key={p.id} className="p-4 border border-slate-200 rounded">
                    <div className="font-bold text-[#142D4E]">{p.nameNp} ({p.nameEn})</div>
                    <div className="text-xs text-[#68778A] mt-1">राजधानी: {p.capitalNp}</div>
                    <div className="text-xs font-mono-num mt-1">
                      समाचार संख्या: {toNepaliDigits(articles.filter((a) => a.provinceId === p.id).length)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'districts' && (
            <div className="bg-white border border-slate-200 rounded-md p-5">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E] mb-4">
                ७७ जिल्ला तथा स्थानीय तह डेटाबेस
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs">
                {DISTRICTS.map((d) => (
                  <div key={d.id} className="p-2.5 border border-slate-200 rounded">
                    <div className="font-bold text-[#182536]">{d.nameNp}</div>
                    <div className="text-[#68778A]">मुकाम: {d.headquartersNp}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 16-17. REPORTERS & EDITORS RBAC */}
          {(activeTab === 'reporters' || activeTab === 'editors') && (
            <div className="bg-white border border-slate-200 rounded-md p-5 space-y-5">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E]">
                {activeTab === 'reporters' ? 'संवाददाता व्यवस्थापन' : 'सम्पादक तथा भूमिका व्यवस्थापन'}
              </h2>
              <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 bg-[#F5F7FA] p-4 rounded border border-slate-200">
                <input
                  required
                  placeholder="पूरा नाम"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                />
                <input
                  required
                  type="email"
                  placeholder="इमेल"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  placeholder="पासवर्ड"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                />
                <select
                  aria-label="भूमिका"
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                >
                  {Object.entries(ROLE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <button type="submit" className="px-3 py-2 text-xs font-bold bg-[#142D4E] text-white rounded">
                  थप्नुहोस्
                </button>
              </form>

              <div className="divide-y divide-slate-200 text-xs">
                {users.map((u) => (
                  <div key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-[#182536]">{u.name}</span> · {u.email}
                    </div>
                    <span className="font-semibold text-[#142D4E]">{ROLE_LABELS[u.role]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 18. MEDIA LIBRARY */}
          {activeTab === 'media' && (
            <div className="bg-white border border-slate-200 rounded-md p-5 space-y-5">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E]">मिडिया पुस्तकालय</h2>
              <form onSubmit={handleAddMediaUrl} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-[#F5F7FA] p-4 rounded border border-slate-200">
                <input
                  required
                  placeholder="तस्बिर शीर्षक"
                  value={newMedia.title}
                  onChange={(e) => setNewMedia({ ...newMedia, title: e.target.value })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                />
                <input
                  placeholder="तस्बिर URL (वा तल अपलोड गर्नुहोस्)"
                  value={newMedia.url}
                  onChange={(e) => setNewMedia({ ...newMedia, url: e.target.value })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                />
                <label className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded cursor-pointer text-center font-semibold text-[#142D4E]">
                  फाइल अपलोड (PNG/JPG)
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleMediaUploadFile} className="hidden" />
                </label>
                <button type="submit" className="px-3 py-2 text-xs font-bold bg-[#142D4E] text-white rounded">
                  URL सुरक्षित गर्नुहोस्
                </button>
              </form>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {media.map((m) => (
                  <div key={m.id} className="border border-slate-200 rounded overflow-hidden">
                    <img src={m.url} alt={m.title} className="aspect-[16/10] w-full object-cover" />
                    <div className="p-2.5 text-xs">
                      <div className="font-bold line-clamp-1">{m.title}</div>
                      <div className="text-[#68778A]">{m.source} · {m.credit}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 19. ADVERTISEMENTS */}
          {activeTab === 'ads' && (
            <div className="bg-white border border-slate-200 rounded-md p-5 space-y-5">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E]">विज्ञापन व्यवस्थापन</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch('/api/admin/ads', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify(newAd),
                  });
                  if (res.ok) {
                    setNewAd({ title: '', placement: 'sidebar', sponsorName: '', destinationUrl: '#' });
                    await loadDashboardData(token, user);
                    onPublicDataChanged();
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-[#F5F7FA] p-4 rounded border border-slate-200"
              >
                <input
                  required
                  placeholder="विज्ञापन शीर्षक"
                  value={newAd.title}
                  onChange={(e) => setNewAd({ ...newAd, title: e.target.value })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                />
                <input
                  placeholder="प्रायोजक नाम"
                  value={newAd.sponsorName}
                  onChange={(e) => setNewAd({ ...newAd, sponsorName: e.target.value })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                />
                <select
                  aria-label="विज्ञापन स्थान"
                  value={newAd.placement}
                  onChange={(e) => setNewAd({ ...newAd, placement: e.target.value as Advertisement['placement'] })}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                >
                  <option value="homepage_top">Homepage Top</option>
                  <option value="header">Header</option>
                  <option value="sidebar">Sidebar</option>
                  <option value="between_sections">Between Sections</option>
                  <option value="article_page">Article Page</option>
                  <option value="provincial_page">Provincial Page</option>
                  <option value="footer">Footer</option>
                </select>
                <button type="submit" className="px-3 py-2 text-xs font-bold bg-[#142D4E] text-white rounded">
                  विज्ञापन थप्नुहोस्
                </button>
              </form>

              <div className="divide-y divide-slate-200 text-xs">
                {ads.map((ad) => (
                  <div key={ad.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-[#142D4E]">{ad.title}</span> · {ad.placement} · क्लिक: {toNepaliDigits(ad.clicks)}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/ads/${ad.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ active: !ad.active }),
                        });
                        await loadDashboardData(token, user);
                        onPublicDataChanged();
                      }}
                      className={`px-2.5 py-1 rounded border font-semibold ${
                        ad.active ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'border-slate-300'
                      }`}
                    >
                      {ad.active ? 'सक्रिय' : 'निष्क्रिय'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 20. COMMENTS */}
          {activeTab === 'comments' && (
            <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E]">पाठक प्रतिक्रिया व्यवस्थापन</h2>
              {comments.length === 0 ? (
                <p className="text-xs text-[#68778A]">हाल कुनै प्रतिक्रिया छैन।</p>
              ) : (
                <div className="divide-y divide-slate-200 text-xs">
                  {comments.map((c) => (
                    <div key={c.id} className="py-3 flex justify-between gap-4">
                      <div>
                        <div className="font-bold text-[#142D4E]">{c.authorName} · {c.articleHeadline}</div>
                        <p className="mt-1 text-[#182536]">{c.body}</p>
                      </div>
                      <div className="space-x-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/comments/${c.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ status: 'approved' }),
                            });
                            await loadDashboardData(token, user);
                          }}
                          className="px-2 py-1 border border-emerald-300 text-emerald-800 rounded"
                        >
                          स्वीकृत
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/comments/${c.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ status: 'rejected' }),
                            });
                            await loadDashboardData(token, user);
                          }}
                          className="px-2 py-1 border border-red-300 text-red-700 rounded"
                        >
                          अस्वीकृत
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 21. NEWSLETTER & CONTACTS */}
          {activeTab === 'newsletter' && (
            <div className="bg-white border border-slate-200 rounded-md p-5 space-y-6">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#142D4E] mb-3">
                  समाचारपत्र सदस्य ({toNepaliDigits(subscribers.length)})
                </h2>
                <div className="divide-y divide-slate-100 text-xs">
                  {subscribers.map((s) => (
                    <div key={s.id} className="py-2 flex justify-between">
                      <span>{s.email}</span>
                      <span className="text-[#68778A]">{s.active ? 'सक्रिय' : 'हटाइएको'}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200">
                <h3 className="font-bold text-sm text-[#142D4E] mb-2">सम्पर्क सन्देशहरू ({toNepaliDigits(contacts.length)})</h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {contacts.map((c) => (
                    <div key={c.id} className="py-2">
                      <div className="font-bold">{c.name} ({c.email}) — {c.subject}</div>
                      <div className="text-[#68778A] mt-0.5">{c.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 22. WEBSITE SETTINGS & POLICIES */}
          {activeTab === 'settings' && settingsForm && (
            <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-md p-5 space-y-5">
              <h2 className="font-editorial text-xl font-bold text-[#142D4E]">प्रकाशन पहिचान, रङ र नीति सेटिङ</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label htmlFor="set-np" className="block font-bold mb-1">प्रकाशन नाम (नेपाली)</label>
                  <input
                    id="set-np"
                    value={settingsForm.publicationNameNp}
                    onChange={(e) => setSettingsForm({ ...settingsForm, publicationNameNp: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label htmlFor="set-en" className="block font-bold mb-1">प्रकाशन नाम (English)</label>
                  <input
                    id="set-en"
                    value={settingsForm.publicationNameEn}
                    onChange={(e) => setSettingsForm({ ...settingsForm, publicationNameEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="set-tag" className="block font-bold mb-1">नारा / Tagline</label>
                  <input
                    id="set-tag"
                    value={settingsForm.tagline}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label htmlFor="set-email" className="block font-bold mb-1">सम्पर्क इमेल</label>
                  <input
                    id="set-email"
                    value={settingsForm.contactEmail}
                    onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label htmlFor="set-phone" className="block font-bold mb-1">सम्पर्क फोन</label>
                  <input
                    id="set-phone"
                    value={settingsForm.contactPhone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-xs pt-3 border-t border-slate-200">
                <div>
                  <label htmlFor="col-navy" className="block font-bold mb-1">Primary Navy</label>
                  <input
                    id="col-navy"
                    type="color"
                    value={settingsForm.primaryNavy}
                    onChange={(e) => setSettingsForm({ ...settingsForm, primaryNavy: e.target.value })}
                    className="h-9 w-full border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label htmlFor="col-red" className="block font-bold mb-1">Breaking Red</label>
                  <input
                    id="col-red"
                    type="color"
                    value={settingsForm.breakingRed}
                    onChange={(e) => setSettingsForm({ ...settingsForm, breakingRed: e.target.value })}
                    className="h-9 w-full border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label htmlFor="col-gold" className="block font-bold mb-1">Accent Gold</label>
                  <input
                    id="col-gold"
                    type="color"
                    value={settingsForm.accentGold}
                    onChange={(e) => setSettingsForm({ ...settingsForm, accentGold: e.target.value })}
                    className="h-9 w-full border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                <div className="font-bold text-[#142D4E]">कानुनी तथा नीति पृष्ठ सम्पादन</div>
                <select
                  aria-label="नीति पृष्ठ छनोट"
                  value={selectedPolicySlug}
                  onChange={(e) => setSelectedPolicySlug(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded bg-white"
                >
                  {Object.values(settingsForm.policies).map((pol) => (
                    <option key={pol.slug} value={pol.slug}>{pol.titleNp}</option>
                  ))}
                </select>
                {settingsForm.policies[selectedPolicySlug] && (
                  <textarea
                    rows={5}
                    aria-label="नीति पृष्ठ सामग्री"
                    value={settingsForm.policies[selectedPolicySlug].content}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        policies: {
                          ...settingsForm.policies,
                          [selectedPolicySlug]: {
                            ...settingsForm.policies[selectedPolicySlug],
                            content: e.target.value,
                            updatedAt: new Date().toISOString(),
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                )}
              </div>

              <button type="submit" className="px-5 py-2.5 text-xs font-bold bg-[#142D4E] text-white rounded">
                सबै सेटिङ सुरक्षित गर्नुहोस्
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-md p-4">
      <div className="text-xs text-[#68778A] font-medium">{label}</div>
      <div className="mt-1 font-editorial text-2xl font-bold text-[#142D4E] font-mono-num">{value}</div>
    </div>
  );
}
