import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useRealityLayer } from '@/hooks/useRealityLayer';
import { useStories } from '@/hooks/useStories';
import { ArrowRight, Clock, Zap } from 'lucide-react';

export function SimpleHero() {
  const isRealityRevealed = useRealityLayer();
  const { stories, isLoading, loadStories } = useStories();
  
  const mainStory = stories[0];

  useEffect(() => {
    loadStories('Breaking');
  }, [loadStories]);

  return (
    <section className={`py-8 ${isRealityRevealed ? 'bg-black' : 'bg-white'}`}>
      <div className="max-w-7xl mx-auto px-4">
        {/* Breaking Banner */}
        <div className={`flex items-center gap-4 mb-6 pb-4 border-b-2 ${isRealityRevealed ? 'border-green-900' : 'border-red-600'}`}>
          <div className={`px-3 py-1 text-xs font-black uppercase ${isRealityRevealed ? 'bg-green-900 text-green-400' : 'bg-red-600 text-white'}`}>
            {isRealityRevealed ? 'AGC ALERT' : 'BREAKING'}
          </div>
          {isLoading ? (
            <span className={isRealityRevealed ? 'text-green-500' : 'text-red-600'}>
              <Zap className="w-4 h-4 inline animate-pulse" /> Loading...
            </span>
          ) : (
            <span className={isRealityRevealed ? 'text-green-600' : 'text-gray-500'}>
              Just now • Story Squad deployed
            </span>
          )}
        </div>

        {/* Main Story */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left - Story */}
          <div>
            {isLoading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-4" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
              </div>
            ) : mainStory ? (
              <>
                <h1 className={`text-3xl lg:text-5xl font-black leading-tight mb-4 ${isRealityRevealed ? 'text-green-500' : 'text-gray-900'}`}>
                  {mainStory.headline}
                </h1>
                <p className={`text-lg mb-4 ${isRealityRevealed ? 'text-green-600' : 'text-gray-600'}`}>
                  {mainStory.excerpt}
                </p>
                <div className="flex items-center gap-4 text-sm">
                  <span className={`font-bold ${isRealityRevealed ? 'text-green-500' : 'text-red-600'}`}>
                    By {mainStory.author}
                  </span>
                  <span className="flex items-center gap-1 text-gray-500">
                    <Clock className="w-4 h-4" />
                    {mainStory.readTime} min
                  </span>
                </div>
                <Link 
                  to={`/article/${mainStory.id}`}
                  className={`inline-flex items-center gap-2 mt-6 font-bold ${isRealityRevealed ? 'text-green-500' : 'text-red-600'}`}
                >
                  Read Full Story <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            ) : null}
          </div>

          {/* Right - Image */}
          <div className="hidden lg:block">
            {mainStory?.image && (
              <img 
                src={mainStory.image} 
                alt="News" 
                className="w-full h-80 object-cover rounded-lg"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default SimpleHero;
