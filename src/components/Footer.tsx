import { useState } from 'react';
import type { SiteSettings } from '../types/news.ts';
import { PROVINCES } from '../data/nepalGeography.ts';
import { BrandLogo } from './BrandLogo.tsx';
import type { ActiveRoute } from './Header.tsx';

export function Footer({
  settings,
  onNavigate,
}: {
  settings: SiteSettings;
  onNavigate: (route: ActiveRoute) => void;
}) {
  const [email, setEmail] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [isError, setIsError] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setIsError(false);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'सदस्यता असफल भयो।');
      } else {
        setEmail('');
        setStatusMsg(data.message || 'सदस्यता सफल भयो।');
      }
    } catch {
      setIsError(true);
      setStatusMsg('सञ्जाल त्रुटि भयो।');
    }
  };

  const policyLinks = [
    { slug: 'about', label: 'हाम्रो बारेमा' },
    { slug: 'contact', label: 'सम्पर्क' },
    { slug: 'editorial', label: 'सम्पादकीय नीति' },
    { slug: 'privacy', label: 'गोपनीयता नीति' },
    { slug: 'terms', label: 'प्रयोगका सर्तहरू' },
    { slug: 'corrections', label: 'सच्याइ नीति' },
    { slug: 'copyright', label: 'प्रतिलिपि अधिकार' },
    { slug: 'advertising', label: 'विज्ञापन नीति' },
    { slug: 'guidelines', label: 'संवाददाता आचारसंहिता' },
  ];

  return (
    <footer className="bg-[#142D4E] text-white/90 mt-14 border-t-4 border-[#D9A441] no-print">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo
              primaryColor="#0E213A"
              accentColor={settings.breakingRed}
              goldColor={settings.accentGold}
              size={38}
            />
            <div>
              <div className="font-editorial text-xl font-bold text-white">{settings.publicationNameNp}</div>
              <div className="text-xs tracking-wider text-white/70">{settings.publicationNameEn}</div>
            </div>
          </div>
          <p className="mt-3 text-sm text-white/80 leading-relaxed">{settings.tagline}</p>
          <div className="mt-4 space-y-1 text-xs text-white/75">
            <div>कार्यालय: {settings.officeAddress}</div>
            <div>सम्पर्क: {settings.contactPhone}</div>
            <div>इमेल: {settings.contactEmail}</div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white border-b border-white/15 pb-2 mb-3">सात प्रदेश समाचार</h3>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {PROVINCES.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'province', provinceId: p.id })}
                  className="text-white/80 hover:text-white hover:underline text-left"
                >
                  {p.nameNp}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white border-b border-white/15 pb-2 mb-3">नीति र पारदर्शिता</h3>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {policyLinks.map((p) => (
              <li key={p.slug}>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'policy', slug: p.slug })}
                  className="text-white/80 hover:text-white hover:underline text-left"
                >
                  {p.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white border-b border-white/15 pb-2 mb-3">दैनिक समाचारपत्र</h3>
          <p className="text-xs text-white/80 leading-relaxed mb-3">
            राष्ट्रिय तथा प्रादेशिक मुख्य समाचार सारांश सिधै इमेलमा प्राप्त गर्नुहोस्।
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2">
            <label htmlFor="footer-newsletter-email" className="sr-only">इमेल ठेगाना</label>
            <input
              id="footer-newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="तपाईंको इमेल ठेगाना"
              className="w-full px-3 py-2 text-sm rounded bg-white text-[#182536] placeholder:text-[#68778A] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full py-2 px-4 text-sm font-semibold rounded bg-[#D9A441] text-[#142D4E] hover:bg-[#e5b354] transition-colors"
            >
              सदस्यता लिनुहोस्
            </button>
          </form>
          {statusMsg && (
            <p className={`mt-2 text-xs ${isError ? 'text-red-300' : 'text-emerald-300'}`}>{statusMsg}</p>
          )}
          <div className="mt-4 flex items-center gap-4 text-xs text-white/75">
            <a href="/rss.xml" target="_blank" rel="noopener noreferrer" className="hover:text-white">RSS Feed</a>
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-white">Sitemap</a>
            <a href="/news-sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-white">News Sitemap</a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/70 px-4">
        © {new Date().getFullYear()} {settings.publicationNameNp} ({settings.publicationNameEn}) · संकलित समाचारहरूमा मूल प्रकाशकको नाम र लिङ्क सुरक्षित छ।
      </div>
    </footer>
  );
}
