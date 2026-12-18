import type { Advertisement } from '../types/news.ts';
import { sanitizeUrl } from '../utils/editorial.ts';

export function AdBanner({
  ads,
  placement,
  compact = false,
}: {
  ads: Advertisement[];
  placement: Advertisement['placement'];
  compact?: boolean;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const matching = ads.filter(
    (ad) => ad.active && ad.placement === placement && ad.startDate <= today && ad.endDate >= today
  );
  if (matching.length === 0) return null;
  const ad = matching[0];
  const safeDest = sanitizeUrl(ad.destinationUrl) || '#';
  const safeImg = sanitizeUrl(ad.imageUrl);

  const handleClick = () => {
    fetch(`/api/ads/${ad.id}/click`, { method: 'POST' }).catch(() => {});
  };

  return (
    <aside
      aria-label="प्रायोजित विज्ञापन"
      className={`border border-slate-200 bg-white ${compact ? 'p-3' : 'p-4'} rounded-md`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-[#68778A] tracking-wide">
            प्रायोजित विज्ञापन · {ad.sponsorName || 'सूचना डेस्क'}
          </div>
          <a
            href={safeDest}
            onClick={handleClick}
            target={safeDest.startsWith('http') ? '_blank' : undefined}
            rel={safeDest.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="mt-1 block text-sm font-semibold text-[#142D4E] hover:text-[#D62828] transition-colors truncate"
          >
            {ad.title}
          </a>
        </div>
        {safeImg && (
          <img
            src={safeImg}
            alt={ad.title}
            referrerPolicy="no-referrer"
            className="h-12 w-24 object-cover rounded shrink-0"
          />
        )}
      </div>
    </aside>
  );
}
