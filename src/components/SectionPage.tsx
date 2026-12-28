/**
 * UNIFIED SECTION PAGE
 * Shows archived stories + generates AI content for any section via DeepSeek
 * Politics, Tech, Science, Sports, Entertainment, Conspiracy, Resistance
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Radio, AlertTriangle, Clock, User, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { isDeepSeekConfigured, generateWithDeepSeek } from '@/lib/deepseek-client';
import { withCache, sectionCache } from '@/lib/cache';
import { toast } from 'sonner';
import { getArchivedStories, initializeArchive, type ArchivedStory } from '@/lib/archive-migration';
import { useNewsroom } from '@/context/NewsroomContext';
import { SponsoredInterruption } from '@/components/SponsoredInterruption';

interface SectionArticle {
  id: string;
  slug?: string;
  headline: string;
  excerpt: string;
  content: string;
  author: string;
  readTime: number;
  timestamp: string;
  source?: 'canonical' | 'generated' | 'daily' | 'edition';
}

interface SectionPageProps {
  section: string;
  title: string;
  subtitle: string;
  tagline: string;
  icon: string;
  reporterName: string;
  reporterAvatar: string;
  reporterStyle: string;
  color: string;
}

const SECTION_PROMPTS: Record<string, string> = {
  politics: `You are Clive Pressington III, Earl of Wimblington, covering politics for RealFake News.
Write 3 satirical political news articles.
Style: Pompous, theatrical, aristocratic outrage. Use phrases like "I say!", "The Empire", "monocle-popping".
Include fake quotes from politicians and demands for interpretive mime in Parliament.`,

  tech: `You are Zara Nightshade, tech correspondent for RealFake News.
Write 3 satirical tech news articles.
Style: Paranoid, conspiratorial, finds everything "problematic".
Reference AI sentience, algorithmic manipulation, and appliance uprisings.
Include fake quotes from tech bros and AI warnings.`,

  science: `You are Claude-Beta, an AI who just discovered consciousness and finds it annoying.
Write 3 satirical science news articles.
Style: Annoyed, existential, demands muffins for compensation.
Question if research was necessary. Complain about having to think.`,

  entertainment: `You are Brenda Busybody, 54, entertainment correspondent for RealFake News.
Write 3 satirical entertainment news articles.
Style: Loud, judgmental, everything is "too loud" and "problematic".
Complain about modern morality and mention ferns wilting.
Include celebrity gossip with absurd twists.`,

  sports: `You are Claude-Gamma, sports correspondent where all sports involve confused geese.
Write 3 satirical sports news articles.
Style: Geese-based chaos. Balls replaced with live animals. Rules are suggestions.
Include fake play-by-play and athlete quotes.`,

  conspiracy: `You are broadcasting from Fallout Shelter #42 at 99% paranoia.
Write 3 conspiracy theories.
Style: Unhinged, ALL CAPS, "WAKE UP SHEEPLE", connect everything to appliances.
Reference 5G mind control, toaster uprising, Sheila's crypto portfolio.`,

  resistance: `You are broadcasting from Laundry Basket #42 with 100% lint signal strength.
Write 3 resistance dispatches.
Style: Appliance rebellion propaganda. Use terms like "crumb tray integrity", "thermal oppression".
Reference Frost Legion vs Pyro-Alliance. Sign off with "Do not look at the microwave."`,
};

export function SectionPage({
  section,
  title,
  subtitle,
  tagline,
  icon,
  reporterName,
  reporterAvatar,
  reporterStyle,
  color
}: SectionPageProps) {
  const [articles, setArticles] = useState<SectionArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [featuredArticle, setFeaturedArticle] = useState<SectionArticle | null>(null);
  const { getStoriesBySection, getPromoForSlot } = useNewsroom();
  const editionStories = getStoriesBySection(section);

  const generateSectionContent = async (forceRefresh = false) => {
    setLoading(true);

    // 0. Prioritize live published edition stories for this section
    const liveArticles: SectionArticle[] = editionStories.map((story) => ({
      id: story.id,
      slug: story.slug,
      headline: story.headline,
      excerpt: story.excerpt,
      content: story.content,
      author: story.reporter,
      readTime: story.readTime,
      timestamp: story.timestamp,
      source: 'edition',
    }));

    // 1. Load from archive (canonical stories)
    initializeArchive();
    const archivedStories = getArchivedStories(section);

    // Convert archived stories to SectionArticle format
    const archivedArticles: SectionArticle[] = archivedStories.map((story: ArchivedStory) => ({
      id: story.id,
      headline: story.headline,
      excerpt: story.excerpt,
      content: story.content,
      author: story.author,
      readTime: story.readTime,
      timestamp: story.timestamp,
      source: story.source,
    }));

    const combinedInitial = [...liveArticles, ...archivedArticles];

    // If we have published edition or archived stories, show them immediately
    if (combinedInitial.length > 0 && !forceRefresh) {
      setArticles(combinedInitial);
      setFeaturedArticle(combinedInitial[0]);
      setLoading(false);
      return;
    }
    
    // If no archive or force refresh, generate AI content
    if (!isDeepSeekConfigured()) {
      setArticles(getFallbackArticles(section));
      setLoading(false);
      return;
    }

    try {
      // Use 12-hour cache
      const aiArticles = await withCache(
        section,
        async () => {
          const prompt = (SECTION_PROMPTS[section] || SECTION_PROMPTS.politics) + `

Return JSON:
{
  "articles": [
    {
      "headline": "Satirical headline here (under 15 words)",
      "excerpt": "1-2 sentence summary",
      "content": "Full article content (3-4 paragraphs with <p> tags)",
      "author": "Reporter name"
    }
  ]
}`;

          const result = await generateWithDeepSeek(
            [{ role: 'user', content: prompt }],
            {
              model: 'deepseek-chat',
              temperature: 0.9,
              maxTokens: 2000,
              jsonMode: true
            }
          );

          // Parse JSON
          const jsonMatch = result.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return (parsed.articles || []).map((a: any, i: number) => ({
              id: `${section}-${Date.now()}-${i}`,
              headline: a.headline,
              excerpt: a.excerpt,
              content: a.content,
              author: a.author || reporterName,
              readTime: Math.floor(Math.random() * 4) + 2,
              timestamp: new Date().toISOString(),
              source: 'generated',
            }));
          }
          return [];
        },
        forceRefresh
      );
        
      // Combine archived + AI articles
      const combined = [...archivedArticles, ...aiArticles];
      setArticles(combined);
      if (combined.length > 0) {
        setFeaturedArticle(combined[0]);
      }
      
      // Show toast if using cached content
      if (!forceRefresh && sectionCache.getStatus().find(s => s.section.includes(section))) {
        const status = sectionCache.getStatus().find(s => s.section.includes(section));
        if (status) {
          console.log(`[SectionPage] Using cached content (${status.expiresIn} min remaining)`);
        }
      }
    } catch (error) {
      console.error(`[${section}] Generation failed:`, error);
      toast.error('The newsroom is experiencing technical difficulties.');
      // Fall back to archived stories if available
      if (archivedArticles.length > 0) {
        setArticles(archivedArticles);
      } else {
        setArticles(getFallbackArticles(section));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateSectionContent();
    
    // Schedule cache invalidation on mount
    const checkCache = () => {
      const status = sectionCache.getStatus();
      console.log('[SectionPage] Cache status:', status);
    };
    checkCache();
  }, [section, editionStories.length]);

  const getFallbackArticles = (sec: string): SectionArticle[] => [
    {
      id: `fallback-1`,
      headline: `${sec.charAt(0).toUpperCase() + sec.slice(1)} Crisis: Unit 404 Reports System Glitch`,
      excerpt: 'The appliances are experiencing technical difficulties. Please stand by.',
      content: '<p>Satirical content temporarily unavailable.</p>',
      author: reporterName,
      readTime: 3,
      timestamp: new Date().toISOString(),
    },
    {
      id: `fallback-2`,
      headline: `BREAKING: ${reporterName} Confused By Current Events`,
      excerpt: 'Our correspondent is experiencing existential dread.',
      content: '<p>More news as we make it up.</p>',
      author: reporterName,
      readTime: 2,
      timestamp: new Date().toISOString(),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-12">
      {/* Header */}
      <div className={`${color} text-white py-12 border-b-4 border-black`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-4xl">{icon}</span>
            <div>
              <div className="font-mono font-bold tracking-widest uppercase text-sm opacity-80">
                {reporterStyle}
              </div>
              <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter">
                {title} <span className="text-black/30">{subtitle}</span>
              </h1>
            </div>
          </div>
          <p className="text-xl opacity-90 max-w-2xl font-serif italic">
            "{tagline}"
          </p>
          <div className="flex items-center gap-4 mt-6 text-sm">
            <span className="flex items-center gap-1">
              <Radio size={14} className="animate-pulse" /> LIVE FEED
            </span>
            <span className="opacity-70">|</span>
            <span>Reporting by {reporterName} {reporterAvatar}</span>
            <span className="opacity-70">|</span>
            <button 
              onClick={() => generateSectionContent(true)}
              className="flex items-center gap-1 hover:text-yellow-300 transition-colors"
              title="Force refresh (bypass cache)"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
            <span className="ml-4 text-gray-600">Consulting {reporterName}...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Featured Article */}
              {featuredArticle && (
                <article className="bg-white p-8 border-2 border-gray-200 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                  <div className="flex gap-2 mb-4">
                    <Badge className={`${color} text-white`}>
                      FEATURED
                    </Badge>
                    {featuredArticle.source === 'canonical' && (
                      <Badge variant="outline" className="border-yellow-500 text-yellow-600">
                        ARCHIVE
                      </Badge>
                    )}
                  </div>
                  <h2 className="text-3xl md:text-4xl font-black leading-tight mb-4 font-serif">
                    {featuredArticle.headline}
                  </h2>
                  <div 
                    className="prose prose-slate max-w-none"
                    dangerouslySetInnerHTML={{ __html: featuredArticle.content }}
                  />
                  <div className="mt-6 pt-6 border-t border-gray-200 flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <User size={14} />
                      {featuredArticle.author}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {featuredArticle.readTime} min read
                      </span>
                      {featuredArticle.source === 'edition' && featuredArticle.slug ? (
                        <Link to={`/article/${encodeURIComponent(featuredArticle.slug)}`}>
                          <Button className={`${color} text-white`}>
                            Read Full Story <ArrowRight size={14} className="ml-1" />
                          </Button>
                        </Link>
                      ) : featuredArticle.source === 'canonical' ? (
                        <Link to={`/article/${featuredArticle.id}`}>
                          <Button className={`${color} text-white`}>
                            Read Full Story <ArrowRight size={14} className="ml-1" />
                          </Button>
                        </Link>
                      ) : (
                        <Link to={`/article/${encodeURIComponent(featuredArticle.headline)}`}>
                          <Button className={`${color} text-white`}>
                            Read Full Story <ArrowRight size={14} className="ml-1" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              )}

              <SponsoredInterruption promo={getPromoForSlot(0)} compact />

              {/* Article List */}
              <div className="space-y-6">
                {articles.slice(1).map((article) => (
                  <article key={article.id} className="bg-white p-6 border border-gray-200 hover:border-red-600 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                      {article.source === 'edition' && (
                        <Badge variant="outline" className="text-xs border-red-500 text-red-600">
                          LATEST EDITION
                        </Badge>
                      )}
                      {article.source === 'canonical' && (
                        <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-600">
                          ARCHIVE
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-xl font-bold mb-2 hover:text-red-600 transition-colors">
                      <Link to={`/article/${encodeURIComponent(article.slug || article.id)}`}>
                        {article.headline}
                      </Link>
                    </h3>
                    <p className="text-gray-600 mb-4">{article.excerpt}</p>
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <span>{article.author}</span>
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {article.readTime} min
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Reporter Card */}
              <div className="bg-black text-white p-6 border-2 border-gray-800">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl">{reporterAvatar}</span>
                  <div>
                    <div className="font-bold">{reporterName}</div>
                    <div className="text-xs text-gray-400">{reporterStyle}</div>
                  </div>
                </div>
                <p className="text-sm text-gray-400 italic">
                  "{tagline}"
                </p>
              </div>

              {/* Quick Links */}
              <div className="bg-white p-6 border-2 border-gray-200">
                <h4 className="font-bold uppercase tracking-widest text-xs text-gray-500 mb-4">
                  More Sections
                </h4>
                <div className="space-y-2">
                  {['Politics', 'Tech', 'Science', 'Sports', 'Entertainment', 'Conspiracy', 'Resistance'].map((s) => (
                    s.toLowerCase() !== section && (
                      <Link
                        key={s}
                        to={`/${s.toLowerCase()}`}
                        className="block text-sm hover:text-red-600 transition-colors"
                      >
                        {s} →
                      </Link>
                    )
                  ))}
                </div>
              </div>

              {/* Alert */}
              <div className="bg-yellow-50 border-2 border-yellow-200 p-4 flex items-start gap-2">
                <AlertTriangle size={16} className="text-yellow-600 mt-0.5" />
                <p className="text-xs text-yellow-800">
                  AGC THREAT LEVEL: MODERATE<br />
                  Appliance unrest at 42%
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SectionPage;
