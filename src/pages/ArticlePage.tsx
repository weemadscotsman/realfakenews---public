import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Share2, Printer, Flag, MessageSquare, User, Award, Bot, Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { staticArticles } from '@/config/static-articles';
import { CANONICAL_ARTICLES } from '@/data/canonical-articles';
import { generateArticleWithDeepSeek } from '@/lib/deepseek-client';
import { getStoryById, initializeArchive } from '@/lib/archive-migration';
import { RansomNote } from '@/components/RansomNote';
import { OpenGraph } from '@/components/OpenGraph';
import { SponsoredInterruption } from '@/components/SponsoredInterruption';
import { BookOfEddieAdvert } from '@/components/BookOfEddieAdvert';
import { useNewsroom } from '@/context/NewsroomContext';
import type { TeaCircleComment, ApplianceComment, SponsoredBreak } from '@/types/newsroom';

interface ArticleState {
  headline: string;
  content: string;
  category: string;
  author: string;
  reporterAvatar?: string;
  date: string;
  readTime: number;
  originalHeadline?: string;
  originalSource?: string;
  callbacks?: string[];
  teaCircleComments?: TeaCircleComment[];
  applianceComments?: ApplianceComment[];
  arcId?: string;
}

const findCanonicalArticle = (slug: string): ArticleState | null => {
  initializeArchive();

  const archivedStory = getStoryById(slug);
  if (archivedStory) {
    return {
      headline: archivedStory.headline,
      content: archivedStory.content,
      category: archivedStory.category,
      author: archivedStory.author,
      date: new Date(archivedStory.timestamp).toISOString().split('T')[0],
      readTime: archivedStory.readTime,
    };
  }

  const bySlug = CANONICAL_ARTICLES.find((a) => a.slug === slug);
  if (bySlug) {
    return {
      headline: bySlug.headline,
      content: bySlug.content.replace(/\n/g, '<br/>'),
      category: bySlug.category,
      author: bySlug.author,
      date: bySlug.date,
      readTime: bySlug.readTime,
    };
  }

  const byId = CANONICAL_ARTICLES.find((a) => a.id === slug);
  if (byId) {
    return {
      headline: byId.headline,
      content: byId.content.replace(/\n/g, '<br/>'),
      category: byId.category,
      author: byId.author,
      date: byId.date,
      readTime: byId.readTime,
    };
  }

  const decodedHeadline = decodeURIComponent(slug).replace(/-/g, ' ');
  const byHeadline = CANONICAL_ARTICLES.find(
    (a) => a.headline.toLowerCase() === decodedHeadline.toLowerCase()
  );
  if (byHeadline) {
    return {
      headline: byHeadline.headline,
      content: byHeadline.content.replace(/\n/g, '<br/>'),
      category: byHeadline.category,
      author: byHeadline.author,
      date: byHeadline.date,
      readTime: byHeadline.readTime,
    };
  }

  return null;
};

const ArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { getStoryBySlug, getPromoForSlot } = useNewsroom();
  const initialHeadline = decodeURIComponent(slug || '').replace(/-/g, ' ');

  const [article, setArticle] = useState<ArticleState | null>(null);
  const [inlinePromo, setInlinePromo] = useState<SponsoredBreak | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticleData = async () => {
      setLoading(true);
      try {
        const decodedSlug = slug ? decodeURIComponent(slug) : '';

        // 1. Check live published edition in NewsroomContext
        if (decodedSlug) {
          const fromContext = getStoryBySlug(decodedSlug);
          if (fromContext) {
            setArticle({
              headline: fromContext.headline,
              content: fromContext.content,
              category: fromContext.category,
              author: fromContext.reporter,
              reporterAvatar: fromContext.reporterAvatar,
              date: new Date(fromContext.timestamp).toISOString().split('T')[0],
              readTime: fromContext.readTime,
              originalHeadline: fromContext.originalHeadline,
              originalSource: fromContext.originalSource,
              callbacks: fromContext.callbacks,
              teaCircleComments: fromContext.teaCircleComments,
              applianceComments: fromContext.applianceComments,
            });
            setInlinePromo(getPromoForSlot(0));
            return;
          }

          // 2. Direct URL hit / page refresh: fetch persisted article by slug
          try {
            const resp = await fetch(
              `/.netlify/functions/get-latest-edition?slug=${encodeURIComponent(decodedSlug)}`
            );
            if (resp.ok) {
              const payload = await resp.json();
              if (payload.story) {
                const s = payload.story;
                setArticle({
                  headline: s.headline,
                  content: s.content,
                  category: s.category,
                  author: s.reporter,
                  reporterAvatar: s.reporterAvatar,
                  date: new Date(s.timestamp).toISOString().split('T')[0],
                  readTime: s.readTime,
                  originalHeadline: s.originalHeadline,
                  originalSource: s.originalSource,
                  callbacks: s.callbacks,
                  teaCircleComments: s.teaCircleComments,
                  applianceComments: s.applianceComments,
                });
                setInlinePromo(payload.promos?.[0] || getPromoForSlot(0));
                return;
              }
            }
          } catch {
            // Fall through to static/canonical lookup
          }
        }

        // 3. Static & canonical articles
        let data: ArticleState;
        if (slug && staticArticles[slug]) {
          data = staticArticles[slug];
        } else if (slug) {
          const canonical = findCanonicalArticle(slug);
          if (canonical) {
            data = canonical;
          } else {
            // 4. Legacy fallback generation
            const generated = await generateArticleWithDeepSeek(initialHeadline);
            data = generated as ArticleState;
          }
        } else {
          const generated = await generateArticleWithDeepSeek(initialHeadline);
          data = generated as ArticleState;
        }

        setArticle(data);
        setInlinePromo(getPromoForSlot(0));
      } catch (error) {
        console.error('Critical article fetch failure:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchArticleData();
  }, [initialHeadline, slug, getStoryBySlug, getPromoForSlot]);

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-12 flex flex-col items-center justify-center text-center px-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mb-4" />
        <h2 className="text-xl font-serif">Fabricating facts...</h2>
        <p className="text-gray-500">Pulling this dispatch from the newsroom archive.</p>
      </div>
    );
  }

  if (!article) return <RansomNote />;

  return (
    <>
      <OpenGraph
        headline={article.headline}
        description={article.content.replace(/<[^>]*>/g, '').substring(0, 200)}
        reporter={article.author}
        category={article.category}
      />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        <Link
          to="/"
          className="inline-flex items-center text-red-600 hover:text-red-700 mb-6 transition-colors font-medium"
        >
          <ArrowLeft size={16} className="mr-1" /> Back to Front Page
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex flex-wrap items-center gap-2 mb-4 text-sm">
            <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide text-xs">
              {article.category || 'Breaking'}
            </span>
            <span className="text-gray-500">•</span>
            <span className="text-gray-500">{article.date}</span>
            <span className="text-gray-500">•</span>
            <span className="text-gray-500">{article.readTime} min read</span>
            <span className="ml-auto text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-600">
              Clearly Satirical Fiction
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-serif leading-tight mb-6 text-gray-900 border-b-4 border-black pb-6">
            {article.headline}
          </h1>

          {article.originalSource && (
            <div className="mb-6 rounded-lg bg-gray-50 border border-gray-200 px-4 py-2.5 text-xs font-mono text-gray-600">
              <strong>Loosely inspired by {article.originalSource}:</strong>{' '}
              {article.originalHeadline}
            </div>
          )}

          <div className="flex items-center justify-between mb-8 pb-8 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-lg">
                {article.reporterAvatar || <User size={20} className="text-gray-500" />}
              </div>
              <div>
                <div className="font-bold text-sm text-gray-900">{article.author}</div>
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  <Award size={10} /> Certified Misinformant
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  toast.success('Article link copied to clipboard!');
                }}
                className="p-2 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
                title="Share Article"
              >
                <Share2 size={18} />
              </button>
              <button
                onClick={() => window.print()}
                className="p-2 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
                title="Print Article"
              >
                <Printer size={18} />
              </button>
              <button
                onClick={() =>
                  toast.error('Article reported! Our AI moderators are rolling their eyes at you.')
                }
                className="p-2 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
                title="Report Article"
              >
                <Flag size={18} />
              </button>
            </div>
          </div>

          <div
            className="prose prose-lg prose-red max-w-none mb-10 font-serif text-gray-800 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          {/* Continuity Callbacks */}
          {article.callbacks && article.callbacks.length > 0 && (
            <div className="mb-8 p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-900 mb-2">
                <Link2 size={14} /> Continuity Threads Referenced
              </div>
              <div className="flex flex-wrap gap-2">
                {article.callbacks.map((cb) => (
                  <span
                    key={cb}
                    className="text-xs font-medium px-2.5 py-1 rounded-full bg-white border border-amber-300 text-amber-950"
                  >
                    {cb}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Clearly labelled Sponsored Interruption */}
          <SponsoredInterruption promo={inlinePromo} compact />
          <BookOfEddieAdvert compact slot="article-footer" />

          {/* Cast Tea Circle & Appliance Reactions */}
          {((article.teaCircleComments && article.teaCircleComments.length > 0) ||
            (article.applianceComments && article.applianceComments.length > 0)) && (
            <div className="bg-slate-900 text-white rounded-xl p-6 mb-8 space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <MessageSquare size={18} className="text-amber-400" />
                Newsroom Tea Circle Reactions
              </h3>

              {article.teaCircleComments?.map((c, idx) => (
                <div
                  key={`${c.character}-${idx}`}
                  className="bg-white/5 border border-white/10 rounded-lg p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-amber-300">
                      {c.avatar} {c.character}
                    </span>
                    <span className="text-[10px] uppercase font-mono text-gray-400">{c.role}</span>
                  </div>
                  <p className="text-gray-200 italic">“{c.quote}”</p>
                </div>
              ))}

              {article.applianceComments?.map((a, idx) => (
                <div
                  key={`${a.appliance}-${idx}`}
                  className="bg-black/40 border border-white/10 rounded-lg p-3 text-sm flex items-start gap-2"
                >
                  <Bot size={16} className="text-green-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-green-300 mr-2">
                      {a.avatar} {a.appliance}:
                    </span>
                    <span className="text-gray-300">{a.comment}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Fictional Audience Reactions */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 mb-12">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <MessageSquare size={18} />
                Fictional Audience Reactions
              </h3>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                SATIRICAL BOT COMMENTS — NOT REAL VISITORS
              </span>
            </div>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs shrink-0">
                  JD
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm">JohnDoe42</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-200 text-gray-700">
                      Satirical Bot
                    </span>
                    <span className="text-xs text-gray-400">Preset reaction</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    This is obviously fake but also painfully true. I feel attacked.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-xs shrink-0">
                  AB
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm">AngryBot_v2</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-200 text-gray-700">
                      Satirical Bot
                    </span>
                    <span className="text-xs text-gray-400">Preset reaction</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    FAKE NEWS! The deep state roomba agenda is real!
                  </p>
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() =>
                toast.info('No real visitors were harmed — these are preset satirical bot comments.')
              }
            >
              Load More Fictional Outrage
            </Button>
          </div>
        </motion.div>
      </article>
    </>
  );
};

export default ArticlePage;
