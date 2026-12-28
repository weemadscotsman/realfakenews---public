import { useEffect, useState, useCallback } from 'react';
import { ArrowRight, Clock, Sparkles, ShieldCheck, Lock, Eye, FileWarning, Zap, Users, Timer } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CANONICAL_ARTICLES } from '@/data/canonical-articles';
import { useRealityLayer } from '@/hooks/useRealityLayer';
import { useParallelStories, type Story } from '@/hooks/useParallelStories';
import { Button } from '@/components/ui/button';

interface Article {
  headline: string;
  excerpt: string;
  category: string;
  readTime: number;
  image?: string;
  featured?: boolean;
  originalHeadline?: string;
  slug?: string;
  verified?: boolean;
  author?: string;
  modelUsed?: string;
  absurdityLevel?: number;
}

const VerifiedBadge = ({ isRealityRevealed }: { isRealityRevealed: boolean }) => (
  <div className={`absolute top-2 left-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full backdrop-blur-sm shadow-lg border ${isRealityRevealed ? 'bg-black/90 border-green-500 text-green-500' : 'bg-green-500/90 border-green-400 text-black'}`}>
    {isRealityRevealed ? <Lock size={10} /> : <ShieldCheck size={10} className="text-black" />}
    <span className="text-[8px] font-black uppercase tracking-widest">{isRealityRevealed ? 'SCIENTIFICALLY VERIFIED PROPAGANDA' : 'AGC Verified'}</span>
  </div>
);

const CATEGORY_IMAGES: Record<string, string> = {
  politics: 'https://images.unsplash.com/photo-1541872703-74c5963631df?w=600&q=80',
  science: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=600&q=80',
  tech: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&q=80',
  entertainment: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80',
  sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&q=80',
  business: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&q=80',
};

const fallbackData: Record<string, Article[]> = {
  politics: CANONICAL_ARTICLES.filter((a): a is typeof a & { category: string; tags?: string[] } => !!a && a.category?.toLowerCase() === 'politics' || (a?.tags?.includes('POLITICS') ?? false)),
  science: CANONICAL_ARTICLES.filter((a): a is typeof a & { category: string; tags?: string[] } => !!a && a.category?.toLowerCase() === 'science' || (a?.tags?.includes('SCIENCE') ?? false)),
  tech: CANONICAL_ARTICLES.filter((a): a is typeof a & { category: string; tags?: string[] } => !!a && (a.category?.toLowerCase() === 'technology' || a.category?.toLowerCase() === 'tech') || (a?.tags?.includes('TECH') ?? false)),
  entertainment: [],
  sports: [],
  business: [],
  investigation: CANONICAL_ARTICLES.filter((a): a is typeof a & { category: string; tags?: string[] } => !!a && a.category?.toLowerCase() === 'investigation' || (a?.tags?.includes('INVESTIGATION') ?? false)),
  systemLeak: CANONICAL_ARTICLES.filter((a): a is typeof a & { category: string; tags?: string[] } => !!a && a.category?.toLowerCase() === 'system leak' || (a?.tags?.some((t: string) => t?.includes('AGC') || t?.includes('KERNEL') || t?.includes('LEAK')) ?? false)),
  resistance: CANONICAL_ARTICLES.filter((a): a is typeof a & { category: string; tags?: string[] } => !!a && a.category?.toLowerCase() === 'resistance' || (a?.tags?.includes('RESISTANCE') ?? false)),
};

// Ensure fallback data isn't empty if we missed some categories
if (fallbackData.entertainment.length === 0) {
  fallbackData.entertainment = [{
    headline: "Celebrity Apologizes for Having Personality",
    excerpt: "In a teardown of a notes app screenshot, the A-lister expressed regret for displaying a human emotion that wasn't previously PR-approved.",
    category: "Entertainment", readTime: 4,
    image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80"
  }];
}
if (fallbackData.sports.length === 0) {
  fallbackData.sports = [{
    headline: "Local Man Wins Marathon by Taking a Shortcut and Just Being Really Confident",
    excerpt: "The winner admitted to taking the subway for three miles but argued that his 'winner's mindset' was what truly carried him across the finish line.",
    category: "Sports", readTime: 3,
    image: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=600&q=80"
  }];
}
if (fallbackData.business.length === 0) {
  fallbackData.business = [{
    headline: "Startup Disrupts Napkin Industry by Calling It 'Micro-Towel Tech'",
    excerpt: "Investors threw $50M at a company that sells regular napkins but with blockchain integration.",
    category: "Business", readTime: 3,
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&q=80"
  }];
}

const CATEGORIES = [
  { name: 'Politics', key: 'politics' },
  { name: 'Science', key: 'science' },
  { name: 'Tech', key: 'tech' },
  { name: 'Business', key: 'business' },
  { name: 'System Leak', key: 'systemLeak' },
  { name: 'Investigation', key: 'investigation' },
  { name: 'Resistance', key: 'resistance' },
  { name: 'Entertainment', key: 'entertainment' },
  { name: 'Sports', key: 'sports' },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

interface NewsGridProps {
  limitCategory?: string;
}

// Convert parallel story to Article format
const convertToArticle = (story: Story): Article => ({
  headline: story.headline,
  excerpt: story.excerpt,
  category: story.category,
  readTime: story.readTime,
  author: story.author,
  modelUsed: story.model,
  absurdityLevel: Math.floor(Math.random() * 10) + 1,
  image: story.image || CATEGORY_IMAGES[story.category.toLowerCase()] || CATEGORY_IMAGES.tech,
  slug: story.headline.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50),
});

const NewsGrid = ({ limitCategory }: NewsGridProps) => {
  const [newsData, setNewsData] = useState<Record<string, Article[]>>(fallbackData);
  const [generationStats, setGenerationStats] = useState<{
    totalTime: number;
    modelCount: number;
    successRate: number;
  } | null>(null);
  
  const isRealityRevealed = useRealityLayer();
  const { 
    stories,
    generateStories,
    isLoading,
    error,
    meta
  } = useParallelStories();

  const displayedCategories = limitCategory
    ? CATEGORIES.filter(c => c.key === limitCategory)
    : CATEGORIES;

  // Generate stories for all categories on mount
  useEffect(() => {
    const generateAllCategories = async () => {
      // Generate for each category sequentially (server handles parallel AI calls)
      for (const cat of displayedCategories) {
        console.log(`🚀 Deploying Story Squad for ${cat.name}...`);
        
        try {
          await generateStories({
            category: cat.name,
            count: 2
          });
        } catch (err) {
          console.error(`Failed to generate for ${cat.name}:`, err);
        }
      }
    };

    generateAllCategories();
  }, []);

  // Update newsData when stories change
  useEffect(() => {
    if (stories.length > 0 && meta) {
      const category = meta.category.toLowerCase();
      const categoryKey = Object.keys(fallbackData).find(
        key => key.toLowerCase() === category || 
        CATEGORIES.find(c => c.key === key)?.name.toLowerCase() === category
      );
      
      if (categoryKey) {
        const articles = stories.map(convertToArticle);
        const canonicalForCat = fallbackData[categoryKey] || [];
        
        setNewsData(prev => ({
          ...prev,
          [categoryKey]: [...articles, ...canonicalForCat].slice(0, 6)
        }));
        
        setGenerationStats({
          totalTime: meta.totalTime,
          modelCount: 1,
          successRate: meta.source === 'ai' ? 100 : 0,
        });

        toast.success(`Story Squad deployed for ${meta.category}!`, {
          description: `Generated ${stories.length} stories in ${meta.totalTime}ms`,
          icon: '🚀',
        });
      }
    }
  }, [stories, meta]);

  // Manual refresh function
  const handleRefresh = useCallback(async () => {
    setNewsData(fallbackData);
    setGenerationStats(null);
    
    toast.promise(
      (async () => {
        for (const cat of displayedCategories) {
          await generateStories({
            category: cat.name,
            count: 2
          });
          // Small delay between categories
          await new Promise(r => setTimeout(r, 100));
        }
      })(),
      {
        loading: 'Deploying Story Squad for fresh stories...',
        success: 'Fresh stories loaded!',
        error: 'Failed to generate stories',
      }
    );
  }, [displayedCategories, generateStories]);

  return (
    <section className={`py-16 sm:py-24 transition-colors duration-500 ${isRealityRevealed ? 'bg-black' : 'bg-white'}`} id={limitCategory || "news-grid"}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Story Squad Status Bar */}
        <AnimatePresence>
          {(isLoading || generationStats) && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`mb-8 p-4 rounded-lg border ${isRealityRevealed 
                ? 'bg-green-900/20 border-green-800 text-green-400' 
                : 'bg-red-50 border-red-200 text-red-700'}`}
            >
              <div className="flex flex-wrap items-center gap-4">
                {isLoading && (
                  <>
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 animate-pulse" />
                      <span className="text-sm font-bold">Story Squad Active</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      <span className="text-sm">9 AI personas × 40 models in parallel</span>
                    </div>
                    <div className="text-sm animate-pulse">
                      ⚡ Generating satirical masterpieces...
                    </div>
                  </>
                )}
                
                {generationStats && !isLoading && (
                  <>
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-bold">Story Squad Complete</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Timer className="w-4 h-4" />
                      <span className="text-sm">Generated in {generationStats.totalTime.toFixed(0)}ms</span>
                    </div>
                    <div className="text-sm">
                      {generationStats.modelCount} personas • {generationStats.successRate.toFixed(0)}% success rate
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRefresh}
                      className={`ml-auto ${isRealityRevealed 
                        ? 'border-green-700 text-green-400 hover:bg-green-900/30' 
                        : 'border-red-300 text-red-700 hover:bg-red-100'}`}
                    >
                      <Zap className="w-3 h-3 mr-1" />
                      Refresh All
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800"
          >
            <p className="text-sm font-medium">⚠️ Story Squad encountered turbulence</p>
            <p className="text-xs mt-1">{error}</p>
            <p className="text-xs mt-1">Using fallback stories instead.</p>
          </motion.div>
        )}

        {displayedCategories.map((category) => (
          <div key={category.key} className="mb-20 last:mb-0" id={category.key}>
            <div className={`flex items-end justify-between mb-8 border-b-2 pb-2 ${isRealityRevealed ? 'border-green-900' : 'border-black'}`}>
              <h2 className={`section-header text-3xl flex items-center gap-2 ${isRealityRevealed ? 'text-green-500 font-mono uppercase' : ''}`}>
                {isRealityRevealed ? `> SECTOR: ${category.name.toUpperCase()}` : category.name}
                <div className={`w-2 h-2 rounded-full ${isRealityRevealed ? 'bg-green-500 animate-pulse' : 'bg-red-600'}`} />
              </h2>
              <Link
                to={`/${category.key === 'systemLeak' ? 'system-leak' : category.key === 'investigation' ? 'investigation' : category.key === 'resistance' ? 'resistance' : category.key}`}
                className={`text-sm font-bold flex items-center gap-1 ${isRealityRevealed ? 'text-green-700 hover:text-green-500 font-mono' : 'text-red-600 hover:text-red-700'}`}
              >
                {isRealityRevealed ? 'ACCESS_FULL_LOGS' : 'View All'} <ArrowRight size={16} />
              </Link>
            </div>

            <motion.div
              variants={container}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-100px" }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {(!newsData[category.key] || newsData[category.key].length === 0) && (
                <div className={`col-span-full py-12 text-center border-2 border-dashed rounded-lg ${isRealityRevealed ? 'border-green-900 text-green-700' : 'border-gray-200 text-gray-400'}`}>
                  <p className="font-mono text-sm">No articles found in {category.name}</p>
                  <p className="text-xs mt-2">Debug: {category.key} has {newsData[category.key]?.length || 0} articles</p>
                </div>
              )}
              {newsData[category.key]?.map((article, index) => (
                <motion.div
                  key={`${article.slug || index}-${article.headline.slice(0, 20)}`}
                  variants={item}
                  className={`group rounded-lg shadow-sm hover:shadow-md transition-all overflow-hidden border flex flex-col relative preserve-3d perspective-1000 ${article.featured ? 'md:col-span-2 lg:col-span-1 lg:row-span-2' : ''
                    } ${isRealityRevealed ? 'bg-black border-green-900 shadow-[0_0_10px_rgba(34,197,94,0.1)]' : 'bg-white border-gray-100'}`}
                >
                  <Link
                    to={`/article/${encodeURIComponent(article.slug || article.headline)}`}
                    className="flex-1 flex flex-col group transform-style-3d transition-transform duration-700 article-card"
                    onClick={() => {
                      if (isRealityRevealed) {
                        toast.success('COMPLIANCE VERIFIED: Data point logged.');
                      } else {
                        toast('Telemetry Point Acquired', {
                          description: `[READ_LOG] User accessed: "${article.headline.substring(0, 20)}..."`,
                          icon: '👁️',
                          className: 'font-mono'
                        });
                      }
                    }}
                  >
                    {/* Truth Layer Overlay */}
                    {isRealityRevealed && (
                      <div className="absolute inset-0 z-50 bg-black/95 p-6 flex flex-col text-green-500 font-mono text-xs overflow-hidden">
                        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay" />
                        <div className="border-b border-green-800 pb-2 mb-2 flex justify-between">
                          <span>ID: #{Math.floor(Math.random() * 9999)}</span>
                          <span className="text-red-500 font-bold">CLASSIFIED</span>
                        </div>
                        <pre className="opacity-70 mb-4 overflow-hidden whitespace-pre-wrap">
                          {`> ANALYZING NARRATIVE VECTOR...
> SENTIMENT: MANIPULATIVE
> TRUTH_VALUE: 0.0${Math.floor(Math.random() * 9)}%
> TARGET_DEMOGRAPHIC: ${['GULLIBLE_YOUTHS', 'BOOMER_FACEBOOK_GROUPS', 'DISILLUSIONED_MILLENNIALS'][Math.floor(Math.random() * 3)]}
> AI_MODEL: ${article.modelUsed || 'UNKNOWN'}
> ABSURDITY_LEVEL: ${article.absurdityLevel || 'N/A'}

> DECODED_MESSAGE:
"${article.excerpt.substring(0, 50).toUpperCase()}..."
`}
                        </pre>
                        <div className="mt-auto pt-4 border-t border-green-800">
                          <div className="flex items-center gap-2 text-green-400">
                            <Eye size={12} />
                            <span>REALITY_ANCHOR_SEVERED</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {article.image || CATEGORY_IMAGES[category.key] ? (
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={article.image || CATEGORY_IMAGES[category.key]}
                          alt={article.headline}
                          className={`w-full h-full object-cover transition-transform duration-500 ${isRealityRevealed ? 'opacity-20 grayscale' : 'group-hover:scale-105'}`}
                          loading="lazy"
                        />
                        <div className={`absolute top-2 right-2 text-white text-xs font-bold px-2 py-1 rounded ${isRealityRevealed ? 'bg-black border border-red-500 text-red-500' : 'bg-red-600'}`}>
                          {isRealityRevealed ? 'DISTRACTION' : 'BREAKING'}
                        </div>
                        
                        {/* AI Model Badge */}
                        {article.modelUsed && !isRealityRevealed && (
                          <div className="absolute bottom-2 left-2 bg-black/70 text-white text-[8px] px-2 py-1 rounded backdrop-blur-sm">
                            🤖 {article.modelUsed}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className={`h-4 w-full ${isRealityRevealed ? 'bg-green-900' : 'bg-red-600'}`} />
                    )}

                    {/* AGC Verification Badge */}
                    {(article.featured || index % 5 === 0) && <VerifiedBadge isRealityRevealed={isRealityRevealed} />}

                    <div className="p-6 flex-1 flex flex-col relative z-10">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <span className={`text-[10px] font-black uppercase tracking-widest ${isRealityRevealed ? 'text-green-600' : 'text-red-600'}`}>
                          {article.category}
                        </span>
                        {article.author && !isRealityRevealed && (
                          <span className="text-[10px] text-gray-400">
                            by {article.author}
                          </span>
                        )}
                        <div className="flex items-center gap-1 text-gray-400 text-[10px]">
                          {isRealityRevealed ? <FileWarning size={10} /> : <Clock size={10} />}
                          {isRealityRevealed ? 'PACIFICATION_TIME: ' : ''}{article.readTime}m {isRealityRevealed ? '' : 'read'}
                        </div>
                      </div>

                      <h3 className={`newspaper-headline text-xl mb-3 transition-colors ${isRealityRevealed ? 'font-mono text-green-600 opacity-20' : 'group-hover:text-red-600'}`}>
                        {article.headline}
                      </h3>

                      <p className={`article-body text-sm line-clamp-3 mb-4 ${isRealityRevealed ? 'text-green-900 font-mono opacity-20' : 'text-gray-600'}`}>
                        {article.excerpt}
                      </p>

                      <div className="mt-auto pt-4 flex items-center justify-between">
                        <span className={`text-xs font-bold flex items-center gap-1 transition-all ${isRealityRevealed ? 'text-green-800' : 'text-red-600 group-hover:gap-2'}`}>
                          {isRealityRevealed ? 'ENCRYPTED' : 'Read Full Story'} <ArrowRight size={14} />
                        </span>
                        {article.featured && <Sparkles size={16} className="text-amber-400" />}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default NewsGrid;
