import { useEffect, useState } from 'react';
import { History, Sparkles, Eye, Save, Send, CheckCircle, Archive } from 'lucide-react';
import type { Article, ArticleStatus, ArticleVersion, MediaAsset, NewsUser } from '../types/news.ts';
import { getDistrictsByProvince, MAIN_CATEGORIES, PROVINCES } from '../data/nepalGeography.ts';
import { canTransitionStatus } from '../utils/editorial.ts';
import { adToBs } from '../utils/nepaliDate.ts';

interface AdminArticleEditorProps {
  token: string;
  currentUser: NewsUser;
  editingArticle: Article | null;
  media: MediaAsset[];
  onSaved: () => void;
  onCancel: () => void;
}

const AUTOSAVE_KEY = 'nepal_news_editor_autosave';

export function AdminArticleEditor({
  token,
  currentUser,
  editingArticle,
  media,
  onSaved,
  onCancel,
}: AdminArticleEditorProps) {
  const [nepaliHeadline, setNepaliHeadline] = useState(editingArticle?.nepaliHeadline || '');
  const [originalHeadline, setOriginalHeadline] = useState(editingArticle?.originalHeadline || '');
  const [subheadline, setSubheadline] = useState(editingArticle?.subheadline || '');
  const [summary, setSummary] = useState(editingArticle?.summary || '');
  const [body, setBody] = useState(editingArticle?.body || '');
  const [originalSource, setOriginalSource] = useState(editingArticle?.originalSource || 'नेपाल समाचार डेस्क');
  const [originalUrl, setOriginalUrl] = useState(editingArticle?.originalUrl || '');
  const [originalAuthor, setOriginalAuthor] = useState(editingArticle?.originalAuthor || currentUser.name);
  const [category, setCategory] = useState(editingArticle?.category || MAIN_CATEGORIES[0]);
  const [provinceId, setProvinceId] = useState(editingArticle?.provinceId || currentUser.provinceId || 'bagmati');
  const [districtId, setDistrictId] = useState(editingArticle?.districtId || currentUser.districtId || 'kathmandu');
  const [municipality, setMunicipality] = useState(editingArticle?.municipality || '');
  const [featuredImage, setFeaturedImage] = useState(editingArticle?.featuredImage || '');
  const [imageCaption, setImageCaption] = useState(editingArticle?.imageCaption || '');
  const [imageSource, setImageSource] = useState(editingArticle?.imageSource || 'नेपाल समाचार फोटो डेस्क');
  const [imageCredit, setImageCredit] = useState(editingArticle?.imageCredit || 'प्रतीकात्मक तस्बिर');
  const [isIllustrativeImage, setIsIllustrativeImage] = useState(editingArticle?.isIllustrativeImage ?? true);
  const [tagsInput, setTagsInput] = useState((editingArticle?.tags || []).join(', '));
  const [seoTitle, setSeoTitle] = useState(editingArticle?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(editingArticle?.seoDescription || '');
  const [isBreaking, setIsBreaking] = useState(editingArticle?.isBreaking ?? false);
  const [breakingPriority, setBreakingPriority] = useState(editingArticle?.breakingPriority ?? 50);
  const [isFeatured, setIsFeatured] = useState(editingArticle?.isFeatured ?? false);
  const [isNational, setIsNational] = useState(editingArticle?.isNational ?? true);
  const [isInvestigative, setIsInvestigative] = useState(editingArticle?.isInvestigative ?? false);
  const [isOpinion, setIsOpinion] = useState(editingArticle?.isOpinion ?? false);
  const [scheduledAt, setScheduledAt] = useState(
    editingArticle?.publishedAt ? editingArticle.publishedAt.slice(0, 16) : new Date().toISOString().slice(0, 16)
  );
  const [verificationStatus, setVerificationStatus] = useState(editingArticle?.verificationStatus || 'समीक्षाधीन');

  const [versions, setVersions] = useState<ArticleVersion[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [hasAutosave, setHasAutosave] = useState(false);

  const districts = getDistrictsByProvince(provinceId);

  // Check autosave availability for new articles
  useEffect(() => {
    if (!editingArticle) {
      const saved = sessionStorage.getItem(AUTOSAVE_KEY);
      if (saved) setHasAutosave(true);
    }
  }, [editingArticle]);

  // Periodic autosave to sessionStorage
  useEffect(() => {
    if (editingArticle) return;
    const timer = setTimeout(() => {
      if (nepaliHeadline.trim() || summary.trim() || body.trim()) {
        sessionStorage.setItem(
          AUTOSAVE_KEY,
          JSON.stringify({ nepaliHeadline, subheadline, summary, body, originalSource, category, provinceId, districtId })
        );
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [editingArticle, nepaliHeadline, subheadline, summary, body, originalSource, category, provinceId, districtId]);

  useEffect(() => {
    if (!editingArticle) return;
    fetch(`/api/admin/articles/${editingArticle.id}/versions`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : { versions: [] }))
      .then((d: { versions: ArticleVersion[] }) => setVersions(d.versions || []))
      .catch(() => {});
  }, [editingArticle, token]);

  const recoverAutosave = () => {
    try {
      const raw = sessionStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Record<string, string>;
      setNepaliHeadline(d.nepaliHeadline || '');
      setSubheadline(d.subheadline || '');
      setSummary(d.summary || '');
      setBody(d.body || '');
      if (d.originalSource) setOriginalSource(d.originalSource);
      if (d.category) setCategory(d.category);
      if (d.provinceId) setProvinceId(d.provinceId);
      if (d.districtId) setDistrictId(d.districtId);
      setHasAutosave(false);
    } catch {
      setHasAutosave(false);
    }
  };

  const handleAiAssist = async (task: 'summary' | 'headline') => {
    setAiBusy(true);
    setFeedback('');
    try {
      const res = await fetch('/api/admin/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          sourceTitle: nepaliHeadline || originalHeadline,
          sourceSnippet: summary || body,
          task,
        }),
      });
      const data = (await res.json()) as { suggestion?: string; notice?: string; error?: string };
      if (!res.ok) {
        setFeedback(data.error || 'एआई सहायक उपलब्ध छैन।');
      } else if (data.suggestion) {
        if (task === 'summary') setSummary(data.suggestion);
        else setNepaliHeadline(data.suggestion);
        setFeedback(data.notice || 'एआई सुझाव तयार भयो — कृपया सम्पादक समीक्षा गर्नुहोस्।');
      }
    } catch {
      setFeedback('एआई अनुरोध असफल भयो।');
    } finally {
      setAiBusy(false);
    }
  };

  const submitArticle = async (targetStatus: ArticleStatus) => {
    setSaving(true);
    setFeedback('');
    try {
      const payload = {
        nepaliHeadline,
        originalHeadline: originalHeadline || nepaliHeadline,
        subheadline,
        summary,
        body: body || summary,
        originalSource,
        originalUrl,
        originalAuthor,
        category,
        provinceId,
        districtId,
        municipality,
        featuredImage,
        imageCaption,
        imageSource,
        imageCredit,
        isIllustrativeImage,
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
        seoTitle: seoTitle || nepaliHeadline,
        seoDescription: seoDescription || summary.slice(0, 155),
        status: targetStatus,
        verificationStatus: targetStatus === 'published' ? 'प्रमाणित' : verificationStatus,
        isBreaking,
        breakingPriority,
        isFeatured,
        isNational,
        isInvestigative,
        isOpinion,
        publishedAt: targetStatus === 'scheduled' ? new Date(scheduledAt).toISOString() : editingArticle?.publishedAt || new Date().toISOString(),
      };

      const url = editingArticle ? `/api/admin/articles/${editingArticle.id}` : '/api/admin/articles';
      const method = editingArticle ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error || 'समाचार सुरक्षित गर्न सकिएन।');
      } else {
        if (!editingArticle) sessionStorage.removeItem(AUTOSAVE_KEY);
        onSaved();
      }
    } catch {
      setFeedback('सञ्जाल समस्या भयो।');
    } finally {
      setSaving(false);
    }
  };

  const canPublish = canTransitionStatus(currentUser.role, editingArticle?.status || 'draft', 'published');

  return (
    <div className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-editorial text-2xl font-bold text-[#142D4E]">
            {editingArticle ? 'समाचार सम्पादन' : 'नयाँ समाचार थप्नुहोस्'}
          </h2>
          <p className="text-xs text-[#68778A]">
            तथ्य, स्रोत र भौगोलिक वर्गीकरणसहितको समाचार सम्पादक
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasAutosave && !editingArticle && (
            <button
              type="button"
              onClick={recoverAutosave}
              className="px-3 py-1.5 text-xs font-semibold bg-amber-50 border border-amber-300 text-amber-900 rounded"
            >
              अटोसेभ मस्यौदा पुनर्स्थापना
            </button>
          )}
          {editingArticle && (
            <button
              type="button"
              onClick={() => setShowVersions(!showVersions)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded hover:bg-slate-50"
            >
              <History className="w-3.5 h-3.5" />
              <span>संस्करण इतिहास ({versions.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded hover:bg-slate-50"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showPreview ? 'सम्पादकमा फर्कनुहोस्' : 'पूर्वावलोकन'}</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded text-[#68778A] hover:text-[#182536]"
          >
            रद्द गर्नुहोस्
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded border border-amber-200 bg-amber-50 text-xs font-medium text-amber-950">
          {feedback}
        </div>
      )}

      {showVersions && versions.length > 0 && (
        <div className="p-4 bg-[#F5F7FA] border border-slate-200 rounded space-y-2">
          <div className="text-xs font-bold text-[#142D4E]">संस्करण इतिहास (Revision History)</div>
          <div className="divide-y divide-slate-200 max-h-44 overflow-y-auto">
            {versions.map((v) => (
              <div key={v.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-[#182536]">{v.nepaliHeadline}</div>
                  <div className="text-[#68778A]">{v.editorName} · {v.note} · {adToBs(new Date(v.createdAt)).formattedNp}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNepaliHeadline(v.nepaliHeadline);
                    setSummary(v.summary);
                    setBody(v.body);
                    setShowVersions(false);
                  }}
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded font-semibold hover:border-[#142D4E]"
                >
                  लागू गर्नुहोस्
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showPreview ? (
        <div className="border border-slate-200 rounded p-6 bg-[#F5F7FA] space-y-4">
          <div className="text-xs font-bold text-[#D62828]">{category} · पूर्वावलोकन</div>
          <h3 className="font-editorial text-3xl font-bold text-[#142D4E]">{nepaliHeadline || 'शीर्षक'}</h3>
          {subheadline && <p className="text-base font-medium text-[#182536]/80">{subheadline}</p>}
          {featuredImage && <img src={featuredImage} alt={imageCaption} className="w-full max-h-80 object-cover rounded" />}
          <p className="p-3 bg-white rounded border border-slate-200 text-sm font-medium">{summary}</p>
          <div className="text-sm leading-relaxed whitespace-pre-line">{body}</div>
          <div className="text-xs text-[#68778A]">समाचार स्रोत: {originalSource}</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="ed-headline" className="text-xs font-bold text-[#182536]">नेपाली शीर्षक *</label>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleAiAssist('headline')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#142D4E] hover:text-[#D62828] disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>एआई शीर्षक सुधार</span>
                </button>
              </div>
              <input
                id="ed-headline"
                value={nepaliHeadline}
                onChange={(e) => setNepaliHeadline(e.target.value)}
                placeholder="सत्यतथ्यमा आधारित नेपाली शीर्षक लेख्नुहोस्..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#142D4E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ed-sub" className="block text-xs font-semibold mb-1">उपशीर्षक</label>
                <input
                  id="ed-sub"
                  value={subheadline}
                  onChange={(e) => setSubheadline(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div>
                <label htmlFor="ed-orig-head" className="block text-xs font-semibold mb-1">मूल समाचार शीर्षक</label>
                <input
                  id="ed-orig-head"
                  value={originalHeadline}
                  onChange={(e) => setOriginalHeadline(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="ed-summary" className="text-xs font-bold text-[#182536]">संक्षिप्त सारांश *</label>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleAiAssist('summary')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#142D4E] hover:text-[#D62828] disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>एआई सारांश ड्राफ्ट</span>
                </button>
              </div>
              <textarea
                id="ed-summary"
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="मूल नेपाली शब्दमा २–३ वाक्यको सारांश..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#142D4E]"
              />
            </div>

            <div>
              <label htmlFor="ed-body" className="block text-xs font-bold text-[#182536] mb-1">विस्तृत समाचार विवरण</label>
              <textarea
                id="ed-body"
                rows={8}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="अनुच्छेद छुट्याएर पूर्ण तथ्यगत विवरण लेख्नुहोस्..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#142D4E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="ed-src" className="block text-xs font-semibold mb-1">समाचार स्रोत *</label>
                <input
                  id="ed-src"
                  value={originalSource}
                  onChange={(e) => setOriginalSource(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div>
                <label htmlFor="ed-url" className="block text-xs font-semibold mb-1">मूल समाचार URL</label>
                <input
                  id="ed-url"
                  type="url"
                  value={originalUrl}
                  onChange={(e) => setOriginalUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div>
                <label htmlFor="ed-author" className="block text-xs font-semibold mb-1">लेखक / संवाददाता</label>
                <input
                  id="ed-author"
                  value={originalAuthor}
                  onChange={(e) => setOriginalAuthor(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label htmlFor="ed-seo-title" className="block text-xs font-semibold mb-1">SEO शीर्षक</label>
                <input
                  id="ed-seo-title"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded"
                />
              </div>
              <div>
                <label htmlFor="ed-tags" className="block text-xs font-semibold mb-1">ट्यागहरू (अल्पविरामले छुट्याउनुहोस्)</label>
                <input
                  id="ed-tags"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="संसद्, बजेट, काठमाडौँ"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ed-seo-desc" className="block text-xs font-semibold mb-1">SEO विवरण</label>
              <input
                id="ed-seo-desc"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded"
              />
            </div>
          </div>

          {/* Right Sidebar Metadata */}
          <div className="lg:col-span-4 space-y-4 bg-[#F5F7FA] p-4 rounded border border-slate-200">
            <div>
              <label htmlFor="ed-cat" className="block text-xs font-bold mb-1">समाचार विधा *</label>
              <select
                id="ed-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded"
              >
                {MAIN_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ed-prov" className="block text-xs font-bold mb-1">प्रदेश</label>
              <select
                id="ed-prov"
                value={provinceId}
                onChange={(e) => {
                  const p = e.target.value;
                  setProvinceId(p);
                  const firstDist = getDistrictsByProvince(p)[0];
                  if (firstDist) setDistrictId(firstDist.id);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded"
              >
                {PROVINCES.map((p) => (
                  <option key={p.id} value={p.id}>{p.nameNp}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ed-dist" className="block text-xs font-bold mb-1">जिल्ला</label>
              <select
                id="ed-dist"
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.nameNp}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ed-muni" className="block text-xs font-bold mb-1">नगरपालिका / गाउँपालिका</label>
              <input
                id="ed-muni"
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <label htmlFor="ed-img" className="block text-xs font-bold">प्रमुख तस्बिर छनोट वा URL</label>
              <select
                aria-label="मिडिया पुस्तकालयबाट छान्नुहोस्"
                value={featuredImage}
                onChange={(e) => setFeaturedImage(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="">-- मिडिया पुस्तकालयबाट छान्नुहोस् --</option>
                {media.map((m) => (
                  <option key={m.id} value={m.url}>{m.title}</option>
                ))}
              </select>
              <input
                id="ed-img"
                value={featuredImage}
                onChange={(e) => setFeaturedImage(e.target.value)}
                placeholder="/src/assets/images/... वा https://..."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
              />
              <input
                aria-label="तस्बिर विवरण"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="तस्बिर विवरण (Caption)"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
              />
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isIllustrativeImage}
                  onChange={(e) => setIsIllustrativeImage(e.target.checked)}
                />
                <span>प्रतीकात्मक तस्बिर चिह्न देखाउनुहोस्</span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-[#142D4E]">प्रकाशन प्राथमिकता</div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={isNational} onChange={(e) => setIsNational(e.target.checked)} />
                <span>राष्ट्रिय समाचारमा देखाउनुहोस्</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                <span>मुख्य / विशेष समाचार (Featured)</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={isBreaking} onChange={(e) => setIsBreaking(e.target.checked)} />
                <span>ब्रेकिङ समाचार पट्टीमा देखाउनुहोस्</span>
              </label>
              {isBreaking && (
                <input
                  type="number"
                  value={breakingPriority}
                  onChange={(e) => setBreakingPriority(Number(e.target.value))}
                  aria-label="ब्रेकिङ प्राथमिकता अंक"
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded"
                />
              )}
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={isInvestigative} onChange={(e) => setIsInvestigative(e.target.checked)} />
                <span>खोजमूलक रिपोर्टिङ</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={isOpinion} onChange={(e) => setIsOpinion(e.target.checked)} />
                <span>विचार र सम्पादकीय</span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
              <label htmlFor="ed-sched" className="block font-bold">तालिकाबद्ध प्रकाशन समय</label>
              <input
                id="ed-sched"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded"
              />
              <select
                aria-label="तथ्य जाँच अवस्था"
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value as Article['verificationStatus'])}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded"
              >
                <option value="समीक्षाधीन">समीक्षाधीन</option>
                <option value="प्रमाणित">प्रमाणित</option>
                <option value="अपडेट गरिएको">अपडेट गरिएको</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={saving}
          onClick={() => submitArticle('draft')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border border-slate-300 bg-white rounded hover:bg-slate-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>मस्यौदा सुरक्षित (Save Draft)</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => submitArticle('pending_review')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-amber-600 text-white rounded hover:bg-amber-700"
        >
          <Send className="w-3.5 h-3.5" />
          <span>समीक्षाका लागि पठाउनुहोस्</span>
        </button>

        {canPublish && (
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => submitArticle('scheduled')}
              className="px-4 py-2 text-xs font-bold bg-slate-700 text-white rounded hover:bg-slate-800"
            >
              तालिकाबद्ध गर्नुहोस् (Schedule)
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => submitArticle('published')}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-[#142D4E] text-white rounded hover:bg-[#1c3d68]"
            >
              <CheckCircle className="w-3.5 h-3.5 text-[#D9A441]" />
              <span>{editingArticle ? 'अद्यावधिक तथा प्रकाशन' : 'प्रकाशन गर्नुहोस् (Publish)'}</span>
            </button>

            {editingArticle && (
              <button
                type="button"
                disabled={saving}
                onClick={() => submitArticle('archived')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border border-slate-300 text-[#68778A] rounded hover:bg-slate-100"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>संग्रह (Archive)</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
