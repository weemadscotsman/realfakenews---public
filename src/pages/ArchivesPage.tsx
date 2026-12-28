import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Archive as ArchiveIcon, ChevronRight, Search, BarChart3, Download, Upload } from 'lucide-react';

import { 
  initializeArchive, 
  getArchivedStories, 
  getAllSagas, 
  getSagaStories,
  getArchiveStats,
  exportArchive,
  importArchive,
  type ArchivedStory 
} from '@/lib/archive-migration';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function ArchivesPage() {
  const navigate = useNavigate();
  const [stories, setStories] = useState<ArchivedStory[]>([]);
  const [filteredStories, setFilteredStories] = useState<ArchivedStory[]>([]);
  const [sagas, setSagas] = useState<any[]>([]);
  const [selectedSaga, setSelectedSaga] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'sagas' | 'stats'>('all');

  useEffect(() => {
    // Initialize archive on first load
    initializeArchive();
    loadData();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = stories.filter(s => 
        s.headline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredStories(filtered);
    } else {
      setFilteredStories(stories);
    }
  }, [searchQuery, stories]);

  const loadData = () => {
    const allStories = getArchivedStories();
    const allSagas = getAllSagas();
    const archiveStats = getArchiveStats();
    
    setStories(allStories);
    setFilteredStories(allStories);
    setSagas(allSagas);
    setStats(archiveStats);
    setLoading(false);
  };

  const handleSagaClick = (saga: any) => {
    const sagaStories = getSagaStories(saga.id);
    setSelectedSaga({ ...saga, stories: sagaStories });
  };

  const handleExport = () => {
    const data = exportArchive();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `realfakenews-archive-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    toast.success('Archive exported!');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const success = importArchive(event.target?.result as string);
      if (success) {
        toast.success('Archive imported!');
        loadData();
      } else {
        toast.error('Import failed');
      }
    };
    reader.readAsText(file);
  };

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-green-500 font-mono p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse text-2xl">Loading Archives...</div>
          <div className="text-sm text-green-700 mt-2">The AGC is retrieving classified documents</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-green-500">
      {/* Header */}
      <div className="border-b border-green-900/50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ArchiveIcon className="w-8 h-8" />
              <div>
                <h1 className="text-3xl font-black tracking-tighter">THE ARCHIVES</h1>
                <p className="text-green-700 text-sm">
                  {stats?.totalStories || 0} stories across {stats?.totalSagas || 0} sagas
                </p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                className="border-green-800 text-green-500 hover:bg-green-900/20"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <label className="cursor-pointer">
                <Input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="border-green-800 text-green-500 hover:bg-green-900/20"
                  asChild
                >
                  <span><Upload className="w-4 h-4 mr-2" />Import</span>
                </Button>
              </label>
            </div>
          </div>
          
          {/* Search */}
          <div className="mt-4 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-700" />
            <Input
              placeholder="Search the archives..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-green-950/30 border-green-900/50 text-green-400 placeholder:text-green-800"
            />
          </div>
          
          {/* Tabs */}
          <div className="flex gap-4 mt-4">
            {(['all', 'sagas', 'stats'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
                  activeTab === tab 
                    ? 'text-green-400 border-b-2 border-green-500' 
                    : 'text-green-700 hover:text-green-500'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        {selectedSaga ? (
          // Saga Detail View
          <div>
            <Button 
              variant="outline" 
              onClick={() => setSelectedSaga(null)}
              className="mb-6 border-green-800 text-green-500 hover:bg-green-900/20"
            >
              ← Back to Archives
            </Button>

            <div className="mb-8">
              <span className="text-xs uppercase tracking-widest text-green-700">Saga</span>
              <h2 className="text-2xl font-bold">{selectedSaga.name}</h2>
              <p className="text-green-600 mt-1">{selectedSaga.description}</p>
              <div className="flex gap-4 mt-4 text-xs">
                <span className="bg-green-900/30 px-3 py-1 rounded">
                  {selectedSaga.stories?.length || 0} Stories
                </span>
                <span className="bg-green-900/30 px-3 py-1 rounded capitalize">
                  {selectedSaga.category}
                </span>
              </div>
            </div>

            {/* Stories List */}
            <div className="space-y-4">
              {selectedSaga.stories?.map((story: ArchivedStory, idx: number) => (
                <Card 
                  key={story.id}
                  className="bg-green-950/20 border-green-900/50 p-4 hover:border-green-700/50 transition-colors cursor-pointer"
                  onClick={() => navigate(`/article/${story.id}`)}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs text-green-700">Story {idx + 1}</span>
                      <h3 className="font-bold text-green-400">{story.headline}</h3>
                      <p className="text-sm text-green-600 mt-1 line-clamp-2">{story.excerpt}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-green-700">
                        <span>{formatDate(story.timestamp)}</span>
                        <span>{story.readTime} min read</span>
                        <span>By {story.author}</span>
                        <span className="capitalize">{story.source}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-green-700" />
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          // Main Archive View
          <>
            {activeTab === 'all' && (
              <div className="space-y-4">
                {filteredStories.length === 0 ? (
                  <div className="text-green-700 text-center py-12">
                    {searchQuery ? 'No stories match your search.' : 'No stories in archive yet.'}
                  </div>
                ) : (
                  filteredStories.map((story) => (
                    <Card 
                      key={story.id}
                      className="bg-green-950/20 border-green-900/50 p-4 hover:border-green-700/50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/article/${story.id}`)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-green-700 uppercase">{story.category}</span>
                            <span className="text-xs text-green-800">•</span>
                            <span className="text-xs text-green-700">{formatDate(story.timestamp)}</span>
                            <span className="text-xs text-green-800">•</span>
                            <span className="text-xs text-green-600 capitalize">{story.source}</span>
                          </div>
                          <h3 className="font-bold text-green-400">{story.headline}</h3>
                          <p className="text-sm text-green-600 mt-1 line-clamp-2">{story.excerpt}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-green-700">
                            <span>By {story.author}</span>
                            <span>{story.readTime} min read</span>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-green-700 ml-4" />
                      </div>
                    </Card>
                  ))
                )}
              </div>
            )}

            {activeTab === 'sagas' && (
              <div className="grid md:grid-cols-2 gap-6">
                {sagas.length === 0 ? (
                  <div className="text-green-700 text-center py-12 col-span-2">
                    No sagas created yet.
                  </div>
                ) : (
                  sagas.map((saga) => (
                    <Card 
                      key={saga.id}
                      className="bg-green-950/20 border-green-900/50 p-4 hover:border-green-700/50 transition-colors cursor-pointer"
                      onClick={() => handleSagaClick(saga)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-green-400">{saga.name}</h3>
                          <p className="text-xs text-green-600 mt-1 capitalize">{saga.category}</p>
                          <div className="flex gap-2 mt-2">
                            <span className="text-xs bg-green-900/30 px-2 py-1 rounded">
                              {saga.storyIds?.length || 0} Stories
                            </span>
                            {saga.isComplete && (
                              <span className="text-xs bg-green-800/50 text-green-400 px-2 py-1 rounded">
                                Complete
                              </span>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-green-700" />
                      </div>
                    </Card>
                  ))
                )}
              </div>
            )}

            {activeTab === 'stats' && stats && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="bg-green-950/20 border-green-900/50 p-4">
                    <div className="text-2xl font-bold text-green-400">{stats.totalStories}</div>
                    <div className="text-xs text-green-600">Total Stories</div>
                  </Card>
                  <Card className="bg-green-950/20 border-green-900/50 p-4">
                    <div className="text-2xl font-bold text-green-400">{stats.totalSagas}</div>
                    <div className="text-xs text-green-600">Sagas</div>
                  </Card>
                  <Card className="bg-green-950/20 border-green-900/50 p-4">
                    <div className="text-2xl font-bold text-green-400">
                      {Object.keys(stats.categories).length}
                    </div>
                    <div className="text-xs text-green-600">Categories</div>
                  </Card>
                  <Card className="bg-green-950/20 border-green-900/50 p-4">
                    <div className="text-2xl font-bold text-green-400">
                      {stats.sources?.generated || 0}
                    </div>
                    <div className="text-xs text-green-600">AI Generated</div>
                  </Card>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="bg-green-950/20 border-green-900/50 p-4">
                    <h3 className="font-bold text-green-400 mb-4 flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Stories by Category
                    </h3>
                    <div className="space-y-2">
                      {Object.entries(stats.categories).map(([cat, count]) => (
                        <div key={cat} className="flex justify-between text-sm">
                          <span className="text-green-600 capitalize">{cat}</span>
                          <span className="text-green-400 font-mono">{count as number}</span>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="bg-green-950/20 border-green-900/50 p-4">
                    <h3 className="font-bold text-green-400 mb-4 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4" />
                      Stories by Source
                    </h3>
                    <div className="space-y-2">
                      {Object.entries(stats.sources).map(([source, count]) => (
                        <div key={source} className="flex justify-between text-sm">
                          <span className="text-green-600 capitalize">{source}</span>
                          <span className="text-green-400 font-mono">{count as number}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>

                {stats.oldestStory && (
                  <div className="text-sm text-green-700 text-center">
                    Archive spans from {formatDate(stats.oldestStory)} to {formatDate(stats.newestStory)}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
