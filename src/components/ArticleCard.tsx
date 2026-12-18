import { Bookmark, ExternalLink } from 'lucide-react';
import type { Article } from '../types/news.ts';
import { getDistrictById, getProvinceById } from '../data/nepalGeography.ts';
import { formatRelativeNepaliTime } from '../utils/nepaliDate.ts';
import { sanitizeUrl } from '../utils/editorial.ts';

interface ArticleCardProps {
  article: Article;
  onOpenArticle: (slug: string) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (articleId: number) => void;
  variant?: 'standard' | 'compact' | 'editorial';
}

export function ArticleCard({
  article,
  onOpenArticle,
  isBookmarked = false,
  onToggleBookmark,
  variant = 'standard',
}: ArticleCardProps) {
  const province = getProvinceById(article.provinceId);
  const district = getDistrictById(article.districtId);
  const safeImg = sanitizeUrl(article.featuredImage);
  const locationLabel = district?.nameNp || province?.nameNp || 'नेपाल';

  if (variant === 'compact') {
    return (
      <article className="py-3.5 border-b border-slate-200 last:border-b-0">
        <div className="flex items-center gap-2 text-xs text-[#68778A]">
          <span className="font-semibold text-[#142D4E]">{article.category}</span>
          <span aria-hidden="true">·</span>
          <span>{locationLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{formatRelativeNepaliTime(article.publishedAt)}</span>
        </div>
        <h3 className="mt-1.5 text-base font-bold leading-snug text-[#182536] headline-balance">
          <button
            type="button"
            onClick={() => onOpenArticle(article.slug)}
            className="text-left hover:text-[#D62828] transition-colors focus-visible:outline-2 focus-visible:outline-[#142D4E]"
          >
            {article.nepaliHeadline}
          </button>
        </h3>
        <div className="mt-1.5 text-xs text-[#68778A]">
          स्रोत: {article.originalSource}
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col bg-white border border-slate-200 rounded-md overflow-hidden hover:border-slate-300 transition-colors">
      {safeImg ? (
        <button
          type="button"
          onClick={() => onOpenArticle(article.slug)}
          className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left block"
          aria-label={article.nepaliHeadline}
        >
          <img
            src={safeImg}
            alt={article.imageCaption || article.nepaliHeadline}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          {article.isIllustrativeImage && (
            <span className="absolute bottom-2 right-2 bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white rounded">
              प्रतीकात्मक तस्बिर
            </span>
          )}
        </button>
      ) : (
        <div className="h-1.5 w-full bg-[#142D4E]" aria-hidden="true" />
      )}

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#68778A]">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-semibold text-[#D62828] whitespace-nowrap">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{locationLabel}</span>
          </div>
          <span className="whitespace-nowrap shrink-0">
            {formatRelativeNepaliTime(article.publishedAt)}
          </span>
        </div>

        <h3 className="mt-2 font-editorial text-lg font-bold leading-snug text-[#182536] headline-balance">
          <button
            type="button"
            onClick={() => onOpenArticle(article.slug)}
            className="text-left hover:text-[#142D4E] transition-colors focus-visible:outline-2 focus-visible:outline-[#142D4E]"
          >
            {article.nepaliHeadline}
          </button>
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-[#68778A] line-clamp-3 flex-1">
          {article.summary}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-[#68778A]">
          <span className="truncate">स्रोत: {article.originalSource}</span>
          <div className="flex items-center gap-2 shrink-0">
            {article.originalUrl && (
              <a
                href={sanitizeUrl(article.originalUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#142D4E] hover:text-[#D62828] font-medium whitespace-nowrap"
                title="मूल समाचार स्रोतमा जानुहोस्"
                aria-label={`मूल समाचार पढ्नुहोस्: ${article.originalSource}`}
              >
                <span>मूल लिंक</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(article.id)}
                aria-label={isBookmarked ? 'बुकमार्क हटाउनुहोस्' : 'बुकमार्क सुरक्षित गर्नुहोस्'}
                className={`p-1 rounded transition-colors ${
                  isBookmarked ? 'text-[#D9A441]' : 'text-slate-400 hover:text-[#142D4E]'
                }`}
              >
                <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
