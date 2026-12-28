-- Real Fake News Network - v5 Autonomous Newsroom Schema (Optional Supabase Mirror)
-- Netlify Blobs is the primary store; run this in Supabase SQL Editor only if you
-- want a PostgreSQL mirror for dashboards, analytics, or long-term SQL queries.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Published Editions (Morning / Evening / Special)
CREATE TABLE IF NOT EXISTS newsroom_editions (
  id TEXT PRIMARY KEY,
  edition_type TEXT NOT NULL CHECK (edition_type IN ('morning', 'evening', 'special')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  headline_theme TEXT NOT NULL,
  edition_summary TEXT,
  stories_count INTEGER NOT NULL DEFAULT 0,
  provider_used TEXT,
  models_used JSONB DEFAULT '[]'::jsonb,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Published Articles (searchable / shareable per-slug records)
CREATE TABLE IF NOT EXISTS newsroom_articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  edition_id TEXT NOT NULL REFERENCES newsroom_editions(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  category TEXT NOT NULL,
  headline TEXT NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL,
  reporter TEXT NOT NULL,
  reporter_avatar TEXT,
  read_time INTEGER DEFAULT 3,
  original_headline TEXT,
  original_source TEXT,
  safety_level TEXT,
  model_used TEXT,
  provider_used TEXT,
  callbacks JSONB DEFAULT '[]'::jsonb,
  tea_circle_comments JSONB DEFAULT '[]'::jsonb,
  appliance_comments JSONB DEFAULT '[]'::jsonb,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Persistent Canon Memory (singleton row updated after each edition)
CREATE TABLE IF NOT EXISTS canon_memory (
  id TEXT PRIMARY KEY DEFAULT 'global-canon',
  active_threads JSONB NOT NULL DEFAULT '[]'::jsonb,
  recurring_jokes JSONB NOT NULL DEFAULT '[]'::jsonb,
  cast_rivalries JSONB NOT NULL DEFAULT '[]'::jsonb,
  recent_editions JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO canon_memory (id)
VALUES ('global-canon')
ON CONFLICT (id) DO NOTHING;

-- 4. Ecosystem Promo Click Tracking
CREATE TABLE IF NOT EXISTS promo_clicks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  promo_id TEXT NOT NULL,
  edition_id TEXT,
  slot TEXT,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_newsroom_editions_published ON newsroom_editions(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_newsroom_articles_edition ON newsroom_articles(edition_id);
CREATE INDEX IF NOT EXISTS idx_newsroom_articles_section ON newsroom_articles(section, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_promo_clicks_promo ON promo_clicks(promo_id, clicked_at DESC);

-- Row Level Security (public read, service_role write)
ALTER TABLE newsroom_editions ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsroom_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE canon_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE promo_clicks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read newsroom_editions" ON newsroom_editions;
CREATE POLICY "Public read newsroom_editions" ON newsroom_editions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read newsroom_articles" ON newsroom_articles;
CREATE POLICY "Public read newsroom_articles" ON newsroom_articles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read canon_memory" ON canon_memory;
CREATE POLICY "Public read canon_memory" ON canon_memory FOR SELECT USING (true);

-- Promo clicks remain private to service_role (aggregated via promo-click?stats=1)
