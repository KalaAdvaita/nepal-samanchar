import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { SiteSettings } from '../types/news.ts';
import type { ActiveRoute } from './Header.tsx';

export function PolicyPageView({
  slug,
  settings,
  onNavigate,
}: {
  slug: string;
  settings: SiteSettings;
  onNavigate: (route: ActiveRoute) => void;
}) {
  const policy = settings.policies[slug] || settings.policies.about;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, honeypot }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setFeedback(data.error || 'सन्देश पठाउन सकिएन।');
      else {
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
        setFeedback(data.message || 'तपाईंको सन्देश प्राप्त भयो।');
      }
    } catch {
      setFeedback('सञ्जाल समस्या भयो।');
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate({ view: 'home' })}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142D4E] hover:text-[#D62828]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>मुख्य पृष्ठ</span>
      </button>

      <article className="bg-white border border-slate-200 rounded-md p-6 sm:p-8 space-y-5">
        <div className="border-b border-slate-200 pb-4">
          <div className="text-xs font-semibold tracking-wider text-[#68778A] uppercase">
            {policy.titleEn}
          </div>
          <h1 className="mt-1 font-editorial text-3xl font-bold text-[#142D4E]">
            {policy.titleNp}
          </h1>
        </div>

        <div className="space-y-4 text-base leading-relaxed text-[#182536] whitespace-pre-line">
          {policy.content}
        </div>

        {slug === 'contact' && (
          <section className="pt-6 border-t border-slate-200">
            <h2 className="text-lg font-bold text-[#142D4E] mb-4">सम्पर्क फारम</h2>
            <form onSubmit={handleContact} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold mb-1">पूरा नाम *</label>
                  <input
                    id="contact-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold mb-1">इमेल *</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold mb-1">विषय</label>
                <input
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <input
                type="text"
                tabIndex={-1}
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold mb-1">सन्देश *</label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-bold text-white bg-[#142D4E] rounded hover:bg-[#1d3f6b]"
                >
                  सन्देश पठाउनुहोस्
                </button>
                {feedback && <span className="text-sm font-medium text-[#142D4E]">{feedback}</span>}
              </div>
            </form>
          </section>
        )}
      </article>
    </main>
  );
}
