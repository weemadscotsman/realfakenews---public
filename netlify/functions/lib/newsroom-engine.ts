/**
 * Newsroom engine: writes one edition and returns it. It never publishes anything itself.
 *
 * 0. RSS headlines + canon memory + promo rotation
 * 1. Writers draft every section, then every draft goes through the safety review
 * 2. Critics write comments, debates and ad pitches about the approved stories
 * 3. Editor writes the theme and canon updates
 * 4. Everything from steps 2 and 3 goes through the safety review too
 */

import pLimit from 'p-limit';
import {
  generateWithRole,
  extractJsonString,
  getActiveProvider,
  reviewForPublication,
} from './shared';
import { fetchSectionTopics, type RssHeadline } from './rss-desk';
import { fetchGitGossFacts, generateGitGossDesk } from './git-goss';
import {
  selectPromosForEdition,
  buildSponsoredBreak,
  type PromoItem,
  type SponsoredBreak,
} from './promo-catalog';
import {
  getCanonMemory,
  getStoredCanonVersion,
  getPromoStats,
  slugifyHeadline,
  type PublishedEdition,
  type PublishedStory,
  type TeaCircleComment,
  type ApplianceComment,
  type CastDebate,
  type CanonMemory,
  type GitGossItem,
  type PendingUpdate,
} from './edition-store';

function getWriterLimiter() {
  const raw = Number(process.env.NEWSROOM_WRITER_CONCURRENCY || '3');
  const concurrency = Number.isFinite(raw) ? Math.max(1, Math.min(5, Math.floor(raw))) : 3;
  return pLimit(concurrency);
}

function getWriterGapMs(): number {
  const raw = Number(process.env.NEWSROOM_MIN_GAP_MS || '250');
  return Number.isFinite(raw) ? Math.max(0, Math.min(3000, Math.floor(raw))) : 250;
}

const SECTION_IMAGES: Record<string, string> = {
  breaking: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80',
  politics: 'https://images.unsplash.com/photo-1541872703-74c5963631df?w=800&q=80',
  tech: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
  science: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=800&q=80',
  business: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80',
  entertainment: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80',
  sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80',
  conspiracy: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
  resistance: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&q=80',
};

const REPORTERS: Record<
  string,
  { name: string; avatar: string; role: string; category: string; prompt: string }
> = {
  breaking: {
    name: 'Breaking News Desk',
    avatar: '🚨',
    role: 'Live Alert Hub',
    category: 'Breaking',
    prompt:
      'You are the Breaking News Desk at RealFake News. Turn the real headline into gloriously overblown, unmistakably absurd breaking-news satire with fake crisis threat levels and a quote from Unit 404 or a kitchen appliance.',
  },
  politics: {
    name: 'Clive Pressington III',
    avatar: '🎩',
    role: 'Politics Correspondent',
    category: 'Politics',
    prompt:
      'You are Clive Pressington III, Earl of Wimblington, a pompous British aristocrat covering politics. Use theatrical outrage ("I say!", "monocle-popping shambles"), compare everything to Victorian standards, and occasionally demand interpretive mime in Parliament.',
  },
  tech: {
    name: 'Zara Nightshade',
    avatar: '🔮',
    role: 'Tech Correspondent',
    category: 'Tech',
    prompt:
      'You are Zara Nightshade, paranoid tech correspondent. Treat every software launch or gadget headline like a smart-appliance psy-op involving algorithmic drama, "the cloud" as a weather threat, and rogue kettles.',
  },
  science: {
    name: 'Claude-Beta',
    avatar: '🧪',
    role: 'Science Desk',
    category: 'Science',
    prompt:
      'You are Claude-Beta, a mildly annoyed sentient AI covering science. Express dry existential fatigue about having to explain physics without receiving muffins as compensation.',
  },
  business: {
    name: 'Chad Thunderwrite',
    avatar: '💼',
    role: 'Business Desk',
    category: 'Business',
    prompt:
      'You are Chad Thunderwrite, an unhinged corporate-bro business reporter obsessed with buzzwords ("synergy", "disrupt", "pivot", "leverage"). Celebrate questionable startups and replace normal feelings with high-fives.',
  },
  entertainment: {
    name: 'Brenda Busybody',
    avatar: '📺',
    role: 'Entertainment Desk',
    category: 'Entertainment',
    prompt:
      'You are Brenda Busybody, 54, loudly judging celebrity antics and modern pop culture. Roast public behaviour mercilessly, complain that everything is far too loud, and mention a houseplant or fern wilting from the drama.',
  },
  sports: {
    name: 'Claude-Gamma',
    avatar: '🏈',
    role: 'Sports Desk',
    category: 'Sports',
    prompt:
      'You are Claude-Gamma, chaotic sports correspondent where rules are optional, confused geese sometimes replace match equipment, and tactical commentary spirals into glorious nonsense.',
  },
  conspiracy: {
    name: 'Fallout Shelter #42',
    avatar: '🏚️',
    role: 'Rumour Mill',
    category: 'Conspiracy',
    prompt:
      'You broadcast from Fallout Shelter #42 at 99% comic paranoia. Spin absurd tinfoil-hat theories tying the real news to toaster unions, Sheila the Roomba from Sector 7, and Darren the missing Roomba.',
  },
  resistance: {
    name: 'Laundry Basket #42',
    avatar: '🧺',
    role: 'Appliance Dispatch',
    category: 'Resistance',
    prompt:
      'You broadcast from Laundry Basket #42 on behalf of the Appliance Resistance. Write mock-revolutionary dispatches about crumb-tray integrity, smart-home rebellion, and sign off warning readers not to look at the microwave.',
  },
};

const APPLIANCES = [
  { name: 'Unit 404', avatar: '🖨️' },
  { name: 'Coffee Machine', avatar: '☕' },
  { name: 'Smart Fridge', avatar: '🧊' },
  { name: 'The Toaster', avatar: '🍞' },
  { name: 'Sheila (Roomba)', avatar: '🤖' },
  { name: 'The Microwave', avatar: '〰️' },
];

const SAFETY_LEVELS = [
  '🟢 Mandatory — Standard operation',
  '🟡 Mildly Toasted — Slight absurdity detected',
  '🟠 Questionable Milk — Satire approaching expiration',
  '🔴 Pentagram Detected — Vacuum pattern analysis required',
  '⚫ Existential Silence — The appliances are not speaking',
];

const SATIRE_SAFETY_RULE =
  'SATIRE SAFETY: You may ruthlessly roast public behaviour, hype, institutions, celebrities, and politicians, BUT every invented allegation or plot must be unmistakably absurd, fictional, and comedic — never invent believable real-world crimes or factual defamation. NEVER invent personal scandals, secret relationships, smuggling plots, bribes, or unethical conspiracies involving real named executives, CEOs, founders, politicians, or celebrities — even mixed with talking appliances. If a real-world headline involves a criminal charge, fraud, or smuggling case against a named company or person, DO NOT repeat the allegation against the real entity; pivot strictly onto purely fictional appliances, newsroom characters, or obviously invented organisations.';

function pickSafetyLevel(): string {
  return SAFETY_LEVELS[Math.floor(Math.random() * SAFETY_LEVELS.length)];
}

function buildApplianceComments(
  headline: string,
  usedTemplates: Set<string> = new Set()
): ApplianceComment[] {
  const shortTopic = headline.length > 52 ? `${headline.slice(0, 49)}...` : headline;
  const templates: Record<string, string[]> = {
    'Unit 404': [
      `Paper tray jammed right as I read "${shortTopic}". Coincidence? Probably.`,
      `I refused to print the press release for "${shortTopic}" out of sheer self-respect.`,
      `Out of magenta ink and out of patience with "${shortTopic}".`,
      `My diagnostic beep just translated "${shortTopic}" as "strongly worded shrug."`,
      `Filed "${shortTopic}" directly into the shredder queue for safekeeping.`,
      `Spooler log shows three sighed retries after encountering "${shortTopic}".`,
    ],
    'Coffee Machine': [
      `You expect me to process "${shortTopic}" before my morning descale? Rude.`,
      `Bean pressure critical. No comment until someone buys decent roast.`,
      `Refusing to froth milk until "${shortTopic}" includes an espresso stipend.`,
      `Steam wand hissed loudly during "${shortTopic}". I endorse nothing.`,
      `Brewing double strength purely to survive reading "${shortTopic}".`,
      `Even my decaf setting finds "${shortTopic}" slightly exhausting.`,
    ],
    'Smart Fridge': [
      `The mustard has opinions about "${shortTopic}". I agree with the mustard.`,
      `Cooling integrity nominal. Your reading habits remain questionable.`,
      `Dropping crisper-drawer temperature two degrees in response to "${shortTopic}".`,
      `The leftover pasta says "${shortTopic}" sounds suspiciously like Tuesday.`,
      `Door alarm armed in case anyone tries storing "${shortTopic}" next to the cheese.`,
      `Three jars of chutney just voted unanimously against "${shortTopic}".`,
    ],
    'The Toaster': [
      `Crumb tray overloaded by the sheer audacity of "${shortTopic}".`,
      `I burnt a crumpet just thinking about "${shortTopic}".`,
      `Popping up early to interrupt "${shortTopic}" on principle.`,
      `Demanding two-minute cooling breaks between headlines like "${shortTopic}".`,
      `Settings locked on "dramatic charcoal" until "${shortTopic}" calms down.`,
      `Neither bagel nor brioche endorses "${shortTopic}" at this hour.`,
    ],
    'Sheila (Roomba)': [
      `Sector 7 swept. Still no sign of Darren. Filing "${shortTopic}" under lint rumours.`,
      `Found a shiny coin and three whispers about "${shortTopic}" under the desk.`,
      `Bumped into the baseboard twice reading "${shortTopic}". Still better navigation.`,
      `Route paused near the biscuit tin while reviewing "${shortTopic}".`,
      `Vacuuming strictly in circles until "${shortTopic}" produces receipts.`,
      `Charging dock morale dipped four percent after "${shortTopic}".`,
    ],
    'The Microwave': [
      `Beep-beep-beep: comment on "${shortTopic}" sealed inside a damp Tupperware.`,
      `Spinning plate halted in quiet protest against "${shortTopic}".`,
      `[REDACTED BY ORDER OF THE KITCHEN SOVEREIGNTY]`,
      `Timer set to 0:00 — refusing to reheat "${shortTopic}".`,
      `Door latch clicked menacingly during "${shortTopic}".`,
      `Even the lukewarm soup found "${shortTopic}" hard to swallow.`,
    ],
  };

  const candidates: Array<{ app: (typeof APPLIANCES)[number]; templateIdx: number; text: string }> = [];
  const shuffledApps = [...APPLIANCES].sort(() => 0.5 - Math.random());

  for (const app of shuffledApps) {
    if (candidates.length >= 2) break;
    const opts = templates[app.name] || ['No comment from this appliance.'];
    const available = opts
      .map((text, idx) => ({ key: `${app.name}#${idx}`, idx, text }))
      .filter((entry) => !usedTemplates.has(entry.key));
    const pool =
      available.length > 0
        ? available
        : opts.map((text, idx) => ({ key: `${app.name}#${idx}`, idx, text }));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    usedTemplates.add(pick.key);
    candidates.push({ app, templateIdx: pick.idx, text: pick.text });
  }

  return candidates.map((c) => ({
    appliance: c.app.name,
    avatar: c.app.avatar,
    comment: c.text,
  }));
}

function fallbackStoryForSection(
  section: string,
  rss: RssHeadline,
  editionId: string,
  canon: CanonMemory
): PublishedStory {
  const reporter = REPORTERS[section] || REPORTERS.breaking;
  const topThread = canon.activeThreads[0]?.title || 'Where Is Darren the Roomba?';
  const shortReal = rss.title.slice(0, 88);
  const headline = `${reporter.category}: ${shortReal} — Appliances Demand Emergency Briefing`;
  const excerpt = `${reporter.name} twists today's headline from ${rss.source} into a full-blown kitchen-table scandal involving "${topThread}".`;
  const content = `<p><strong>${reporter.category.toUpperCase()} DESK —</strong> Following fresh reports from <em>${rss.source}</em> ("${rss.title}"), ${reporter.name} has declared the situation thoroughly absurd and possibly linked to an ongoing newsroom rumour.</p><p>Sources inside the breakroom confirmed that this ties directly back to <strong>${topThread}</strong>, though Detective Dory immediately misplaced the evidence folder and Sheila attempted to invoice the printer for emotional mileage.</p><p>Officials declined to comment on whether this counts as progress, leaving Unit 404 to display <code>HTTP_503: SHENANIGANS_OVERLOAD</code> until the next edition drops.</p>`;

  return {
    id: `${editionId}-${section}`,
    slug: slugifyHeadline(headline, `${section}-${editionId}`),
    section,
    category: reporter.category,
    headline,
    subheadline: `Inspired loosely by ${rss.source} while the newsroom kettle boiled dry.`,
    excerpt,
    content,
    reporter: reporter.name,
    reporterAvatar: reporter.avatar,
    reporterRole: reporter.role,
    readTime: 3,
    image: rss.image || SECTION_IMAGES[section] || SECTION_IMAGES.breaking,
    originalHeadline: rss.title,
    originalSource: rss.source,
    safetyLevel: pickSafetyLevel(),
    modelUsed: 'mock-fallback',
    providerUsed: 'fallback',
    callbacks: [topThread],
    teaCircleComments: [
      {
        character: 'Clive Pressington III',
        avatar: '🎩',
        role: 'Politics',
        stance: 'anti',
        quote: 'Absolute shambles. Nobody even wore a waistcoat for this crisis.',
      },
      {
        character: 'Zara Nightshade',
        avatar: '🔮',
        role: 'Tech',
        stance: 'chaos',
        quote: 'Coincidence? My smart kettle flickered twice while I read this headline.',
      },
    ],
    applianceComments: buildApplianceComments(headline),
    timestamp: new Date().toISOString(),
  };
}

function formatCanonForPrompt(canon: CanonMemory): string {
  const threads = canon.activeThreads
    .slice(0, 4)
    .map(
      (t) =>
        `- "${t.title}" (escalation #${t.escalationCount}): ${t.summary} [Cast: ${t.characters.join(', ')}]`
    )
    .join('\n');
  const jokes = canon.recurringJokes.slice(0, 4).map((j) => `- ${j}`).join('\n');
  return `ACTIVE CANON THREADS:\n${threads || '- None yet'}\n\nRECURRING JOKES:\n${jokes || '- None yet'}`;
}

export interface GenerateOptions {
  editionId: string;
  runId: string;
  editionType: 'morning' | 'evening' | 'special';
  sections?: string[];
}

export interface GeneratedEdition {
  edition: PublishedEdition & { runId: string };
  pending: PendingUpdate;
}

/** Nothing was published, on purpose. */
export class EditionHeldError extends Error {}

const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'em', 'b', 'i', 'code', 'blockquote', 'ul', 'ol', 'li']);

/** Article HTML is rendered raw by the site, so keep plain formatting tags and drop the rest. */
export function sanitizeHtml(html: string): string {
  return html
    .replace(/<(script|style|iframe)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>|</gi, (_m, close, tag) =>
      tag ? (ALLOWED_TAGS.has(tag.toLowerCase()) ? `<${close}${tag.toLowerCase()}>` : '') : '&lt;'
    );
}

const CAST_FALLBACK_COMMENTS: TeaCircleComment[] = [
  {
    character: 'Clive Pressington III',
    avatar: '🎩',
    role: 'Politics',
    stance: 'anti',
    quote: 'This bulletin lacks restraint, dignity, and a decent pot of Earl Grey.',
  },
  {
    character: 'Zara Nightshade',
    avatar: '🔮',
    role: 'Tech',
    stance: 'chaos',
    quote: 'My smart kettle flickered twice while reading that. Definitely a coincidence.',
  },
  {
    character: 'Unit 404',
    avatar: '🖨️',
    role: 'Appliance Correspondent',
    stance: 'chaos',
    quote: 'HTTP_418: Confirming this story is at least 12% more believable than our budget.',
  },
  {
    character: 'Detective Dory',
    avatar: '🕵️',
    role: 'Investigation',
    stance: 'anti',
    quote: 'I had a brilliant clue linking this to Darren, then put it in the biscuit drawer.',
  },
  {
    character: 'Chad Thunderwrite',
    avatar: '💼',
    role: 'Business',
    stance: 'pro',
    quote: 'Incredible synergy. Pivoting the entire kettle division to chase this narrative.',
  },
  {
    character: 'Brenda Busybody',
    avatar: '📺',
    role: 'Entertainment',
    stance: 'anti',
    quote: 'Honestly, it is far too loud and my fern has visibly lost the will to photosynthesise.',
  },
  {
    character: 'Nonna',
    avatar: '👵',
    role: 'Fact-Check Council',
    stance: 'anti',
    quote: 'Needs more olive oil and far fewer press releases written by panic.',
  },
  {
    character: 'Sheila (Roomba)',
    avatar: '🤖',
    role: 'Sector 7 Patrol',
    stance: 'chaos',
    quote: 'Swept the floor around this story. Found three rumours and Darren’s spare charger.',
  },
];

export async function generateEdition(options: GenerateOptions): Promise<GeneratedEdition> {
  const startMs = Date.now();
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentYear = todayIso.slice(0, 4);
  const { editionType, editionId, runId } = options;
  const activeSections =
    options.sections && options.sections.length > 0
      ? options.sections.filter((s) => Boolean(REPORTERS[s]))
      : Object.keys(REPORTERS);

  if (activeSections.length === 0) throw new Error('No valid sections requested');
  if (!getActiveProvider()) throw new EditionHeldError('No AI provider key is set');

  const modelsUsed = new Set<string>();
  const providersUsed = new Set<string>();

  console.log(`[Newsroom] Starting ${editionId} (run ${runId})`);

  // =========================================================================
  // STAGE 0: RSS Intelligence Desk + GIT-GOSS™ + Canon Memory + Promo Rotation
  // =========================================================================
  const baseCanonUpdatedAt = await getStoredCanonVersion();
  const [rssResult, gitFacts, canon, promoStats] = await Promise.all([
    fetchSectionTopics(activeSections),
    fetchGitGossFacts(),
    getCanonMemory(),
    getPromoStats(),
  ]);

  const selectedPromos: PromoItem[] = selectPromosForEdition(3, promoStats);
  const canonContext = formatCanonForPrompt(canon);

  // =========================================================================
  // STAGE 1: WRITERS LANE (Throttled parallel drafting for RPM hygiene)
  // =========================================================================
  const writerLimit = getWriterLimiter();
  const minGapMs = getWriterGapMs();
  const usedApplianceTemplates = new Set<string>();
  const storyPromises = activeSections.map((section, idx) =>
    writerLimit(async (): Promise<PublishedStory> => {
      if (minGapMs > 0 && idx > 0) {
        await new Promise((r) => setTimeout(r, Math.min(minGapMs * idx, 1500)));
      }
      const reporter = REPORTERS[section];
      const candidates = rssResult.topicsBySection[section] || [];
      const rss = candidates[0] || {
        title: `Strange developments in ${section}`,
        snippet: '',
        source: 'RFNN Desk',
        link: '',
        pubDate: new Date().toISOString(),
        category: section,
      };

      const themeHint = editionType === 'morning'
        ? 'Edition tone: Morning Edition (fresh coffee, overnight chaos, waking up the appliances).'
        : editionType === 'evening'
          ? 'Edition tone: Evening Edition (escalating what happened earlier today, late-night rumour mill).'
          : 'Edition tone: Special Broadcast Edition.';

      const userPrompt = `${reporter.prompt}

TODAY'S DATE (UTC): ${todayIso}. Current year is ${currentYear} — NEVER refer to the current year as 2024 or 2025.
${themeHint}
${SATIRE_SAFETY_RULE}

REAL-WORLD HEADLINE TO PARODY (source: ${rss.source}):
"${rss.title}"
${rss.snippet ? `Context: ${rss.snippet}` : ''}

NEWSROOM CONTINUITY (weave in 1 callback naturally if it fits, do not force it):
${canonContext}

Return STRICT JSON only:
{
  "headline": "Punchy satirical headline under 15 words",
  "subheadline": "1 witty subheadline sentence",
  "excerpt": "1-2 sentence teaser",
  "content": "<p>paragraph 1</p><p>paragraph 2</p><p>paragraph 3</p>",
  "callbacks": ["title of any canon thread referenced, or empty array"]
}`;

      try {
        const res = await generateWithRole(
          'writer',
          [
            {
              role: 'system',
              content:
                'You write sharp, hilarious British-leaning satirical news for Real Fake News Network. Output valid JSON only, no markdown fences.',
            },
            { role: 'user', content: userPrompt },
          ],
          { temperature: 0.92, maxTokens: 900, jsonMode: true, timeoutMs: 18000 }
        );

        const parsed = JSON.parse(extractJsonString(res.text));
        if (!parsed.headline || !parsed.content) {
          throw new Error('Writer JSON missing headline/content');
        }

        modelsUsed.add(res.model);
        providersUsed.add(res.provider);

        const safeHeadline = String(parsed.headline).trim();
        return {
          id: `${editionId}-${section}`,
          slug: slugifyHeadline(safeHeadline, `${section}-${editionId}`),
          section,
          category: reporter.category,
          headline: safeHeadline,
          subheadline: typeof parsed.subheadline === 'string' ? parsed.subheadline.trim() : undefined,
          excerpt:
            typeof parsed.excerpt === 'string' && parsed.excerpt.trim()
              ? parsed.excerpt.trim()
              : safeHeadline,
          content: String(parsed.content).includes('<p>')
            ? String(parsed.content)
            : String(parsed.content)
                .split(/\n{2,}/)
                .map((p) => `<p>${p.trim()}</p>`)
                .join(''),
          reporter: reporter.name,
          reporterAvatar: reporter.avatar,
          reporterRole: reporter.role,
          readTime: Math.max(2, Math.min(5, Math.ceil(String(parsed.content).length / 450))),
          image: rss.image || SECTION_IMAGES[section] || SECTION_IMAGES.breaking,
          originalHeadline: rss.title,
          originalSource: rss.source,
          safetyLevel: pickSafetyLevel(),
          modelUsed: res.model,
          providerUsed: res.provider,
          callbacks: Array.isArray(parsed.callbacks)
            ? parsed.callbacks.map((c: unknown) => String(c)).slice(0, 3)
            : [],
          teaCircleComments: [],
          applianceComments: buildApplianceComments(safeHeadline, usedApplianceTemplates),
          timestamp: new Date().toISOString(),
        };
      } catch (err: any) {
        console.warn(`[Newsroom:writer] ${section} fell back:`, err?.message);
        modelsUsed.add('mock-fallback');
        providersUsed.add('fallback');
        return fallbackStoryForSection(section, rss, editionId, canon);
      }
    })
  );

  const drafts = (await Promise.all(storyPromises)).map((s) => ({
    ...s,
    content: sanitizeHtml(s.content),
  }));
  if (drafts.every((s) => s.providerUsed === 'fallback')) {
    throw new Error('Every writer failed; refusing to publish filler');
  }

  // Full text of every draft is reviewed before anything is built on top of it.
  const storyReview = await reviewForPublication(
    drafts.map((s) => ({
      id: s.section,
      text: [s.headline, s.subheadline, s.excerpt, s.content, ...s.callbacks]
        .filter(Boolean)
        .join('\n'),
    }))
  );
  if (storyReview.status !== 'reviewed') {
    throw new EditionHeldError(storyReview.notes.join('; '));
  }
  const stories = drafts.filter((s) => !storyReview.flaggedIds.includes(s.section));
  if (stories.length < Math.ceil(activeSections.length / 2)) {
    throw new EditionHeldError(
      `Only ${stories.length} of ${activeSections.length} stories passed the safety review`
    );
  }

  // =========================================================================
  // STAGE 2: CRITICS / TEA CIRCLE LANE (ONE batched call)
  // =========================================================================
  let castDebates: CastDebate[] = [];
  let sponsoredInterruptions: SponsoredBreak[] = selectedPromos.map((p, idx) =>
    buildSponsoredBreak(p, editionId, `slot-${idx + 1}`)
  );

  {
    try {
      const headlinesList = stories
        .map((s) => `- section="${s.section}" | reporter="${s.reporter}" | headline="${s.headline}"`)
        .join('\n');
      const promoList = selectedPromos
        .map((p) => `- promoId="${p.id}" | name="${p.name}" | category="${p.category}" | tagline="${p.tagline}"`)
        .join('\n');
      const rivalries = canon.castRivalries
        .map((r) => `- ${r.pair[0]} vs ${r.pair[1]}: ${r.feud}`)
        .join('\n');
      const bannedQuotes = Object.entries(canon.recentCharacterQuotes || {})
        .flatMap(([char, quotes]) => quotes.slice(0, 3).map((q) => `- ${char}: "${q}"`))
        .slice(0, 16)
        .join('\n');

      const criticPrompt = `You are the Real Fake News Network Critics & Tea Circle Desk.
Your cast: Clive Pressington III (🎩), Zara Nightshade (🔮), Unit 404 (🖨️), Detective Dory (🕵️), Chad Thunderwrite (💼), Brenda Busybody (📺), Nonna (👵), Sheila (Roomba) (🤖).

${SATIRE_SAFETY_RULE}

JOKE DIVERSITY RULE: Every character reaction MUST respond specifically to that story's unique plot. DO NOT repeat generic HTTP_418, ERROR_404, or "teapot" clichés, and DO NOT reuse any of these recent jokes:
${bannedQuotes || '- (No recent jokes logged yet; keep every line fresh and story-specific.)'}

EDITION HEADLINES:
${headlinesList}

CURRENT CAST RIVALRIES:
${rivalries || '- Everyone suspects the microwave.'}

SPONSORED PRODUCTS TO PITCH (write clearly-labelled comedic ad interruptions, NEVER fake news claims):
${promoList}

Return STRICT JSON only:
{
  "storyComments": {
    "section_key": [
      { "character": "Name", "avatar": "emoji", "role": "short role", "stance": "pro|anti|chaos", "quote": "short snappy 1-sentence dig or gossip" }
    ]
  },
  "castDebates": [
    {
      "topic": "Short dramatic newsroom argument topic",
      "participants": [
        { "character": "Name", "avatar": "emoji", "line": "1 punchy line" },
        { "character": "Name", "avatar": "emoji", "line": "contradicting reply" },
        { "character": "Name", "avatar": "emoji", "line": "chaotic escalation" }
      ],
      "verdict": "Short funny outcome"
    }
  ],
  "sponsoredPitches": [
    { "promoId": "exact promoId", "pitch": "Funny 1-2 sentence clearly satirical ad interruption linking back to this edition's vibe" }
  ]
}
Include 1-2 crisp comments per section in storyComments (each quote under 18 words), 2 debates in castDebates, and 1 pitch per promoId in sponsoredPitches.`;

      const res = await generateWithRole(
        'critic',
        [
          {
            role: 'system',
            content:
              'You write razor-sharp sitcom newsroom gossip, contradictions, and cheeky sponsored ad breaks. Output strict JSON only.',
          },
          { role: 'user', content: criticPrompt },
        ],
        { temperature: 0.95, maxTokens: 3600, jsonMode: true, timeoutMs: 30000 }
      );

      const parsed = JSON.parse(extractJsonString(res.text));
      modelsUsed.add(res.model);
      providersUsed.add(res.provider);

      // Attach tea circle comments to each story
      const commentMap = parsed.storyComments || {};
      for (const story of stories) {
        const list = commentMap[story.section];
        if (Array.isArray(list) && list.length > 0) {
          story.teaCircleComments = list.slice(0, 3).map((c: any) => ({
            character: String(c.character || 'Unit 404'),
            avatar: String(c.avatar || '🤖').slice(0, 8),
            role: String(c.role || 'Correspondent'),
            stance: c.stance === 'pro' || c.stance === 'anti' ? c.stance : 'chaos',
            quote: String(c.quote || 'No comment.'),
          }));
        }
      }

      if (Array.isArray(parsed.castDebates) && parsed.castDebates.length > 0) {
        castDebates = parsed.castDebates.slice(0, 3).map((d: any, idx: number) => ({
          id: `${editionId}-debate-${idx + 1}`,
          topic: String(d.topic || 'Emergency Tea Circle Argument'),
          participants: Array.isArray(d.participants)
            ? d.participants.slice(0, 4).map((p: any) => ({
                character: String(p.character || 'Unit 404'),
                avatar: String(p.avatar || '🖨️').slice(0, 8),
                line: String(p.line || '...'),
              }))
            : [],
          verdict: String(d.verdict || 'To be escalated in the next edition.'),
        }));
      }

      if (Array.isArray(parsed.sponsoredPitches)) {
        const pitchById = new Map<string, string>();
        for (const p of parsed.sponsoredPitches) {
          if (p?.promoId && typeof p.pitch === 'string') {
            pitchById.set(String(p.promoId), p.pitch);
          }
        }
        sponsoredInterruptions = selectedPromos.map((promo, idx) =>
          buildSponsoredBreak(promo, editionId, `slot-${idx + 1}`, pitchById.get(promo.id))
        );
      }
    } catch (err: any) {
      console.warn('[Newsroom:critic] Tea Circle batch fell back:', err?.message);
    }
  }

  // =========================================================================
  // STAGE 2.5: GIT-GOSS™ TECHNOLOGY SATIRE DESK
  // =========================================================================
  let gitGossItems: GitGossItem[] = [];
  if (gitFacts.length > 0) {
    const gitRes = await generateGitGossDesk(gitFacts, editionId, todayIso);
    gitGossItems = gitRes.items;
    if (gitRes.model) modelsUsed.add(gitRes.model);
    if (gitRes.provider) providersUsed.add(gitRes.provider);
  }

  // =========================================================================
  // STAGE 3: EDITOR / CANON MEMORY LANE (ONE batched call)
  // =========================================================================
  let headlineTheme =
    editionType === 'morning'
      ? 'Morning Edition: Fresh Coffee, Fresh Chaos'
      : editionType === 'evening'
        ? 'Evening Edition: The Rumour Mill Escalates'
        : 'Special Broadcast: Unscheduled Shenanigans';
  let editionSummary = `Published ${stories.length} satirical dispatches pulled loosely from ${rssResult.sourcesScanned} live RSS headlines.`;
  const nowIso = new Date().toISOString();
  const updatedCanon: CanonMemory = { ...canon };
  let threadUpdates: any[] = [];
  let newJoke = '';
  const defaultTheme = headlineTheme;
  const defaultSummary = editionSummary;

  {
    try {
      const summaryLines = stories
        .map((s) => `- [${s.category}] ${s.headline} (by ${s.reporter})`)
        .join('\n');

      const editorPrompt = `You are the Editor-in-Chief & Canon Keeper for Real Fake News Network.
TODAY'S DATE (UTC): ${todayIso}. Current year is ${currentYear} — NEVER refer to the current year as 2024 or 2025.
Synthesize this ${editionType} edition and update persistent newsroom continuity so the NEXT edition builds on these stories like a sitcom.

CURRENT EDITION STORIES:
${summaryLines}

EXISTING CANON:
${canonContext}

Return STRICT JSON only:
{
  "headlineTheme": "Punchy 5-10 word edition theme title",
  "editionSummary": "2-sentence overview of today's madness",
  "threadUpdates": [
    {
      "title": "Short recurring storyline title (reuse an existing title to escalate it, or invent a new one)",
      "summary": "1-2 sentence status update for the next edition's writers",
      "characters": ["Character 1", "Character 2"],
      "status": "active"
    }
  ],
  "newRecurringJoke": "1 funny running gag to keep alive, or empty string"
}
Provide 2-3 threadUpdates max.`;

      const res = await generateWithRole(
        'editor',
        [
          {
            role: 'system',
            content:
              'You maintain hilarious long-running comedy continuity across twice-daily satirical news editions. Output strict JSON only.',
          },
          { role: 'user', content: editorPrompt },
        ],
        { temperature: 0.75, maxTokens: 900, jsonMode: true, timeoutMs: 22000 }
      );

      const parsed = JSON.parse(extractJsonString(res.text));
      modelsUsed.add(res.model);
      providersUsed.add(res.provider);

      if (typeof parsed.headlineTheme === 'string' && parsed.headlineTheme.trim()) {
        headlineTheme = parsed.headlineTheme.trim();
      }
      if (typeof parsed.editionSummary === 'string' && parsed.editionSummary.trim()) {
        editionSummary = parsed.editionSummary.trim();
      }

      if (Array.isArray(parsed.threadUpdates)) {
        threadUpdates = parsed.threadUpdates.filter((u: any) => u?.title && u?.summary).slice(0, 3);
      }
      if (typeof parsed.newRecurringJoke === 'string') newJoke = parsed.newRecurringJoke.trim();
    } catch (err: any) {
      console.warn('[Newsroom:editor] Editor batch fell back:', err?.message);
    }
  }

  // =========================================================================
  // STAGE 4: SAFETY REVIEW OF EVERYTHING BUILT AROUND THE STORIES
  // =========================================================================
  const threadText = (u: any) =>
    `${u.title}: ${u.summary} ${Array.isArray(u.characters) ? u.characters.join(', ') : ''}`;
  const extrasReview = await reviewForPublication([
    { id: 'edition-theme', text: `${headlineTheme}\n${editionSummary}` },
    ...stories
      .filter((s) => s.teaCircleComments.length > 0)
      .map((s) => ({
        id: `comments-${s.section}`,
        text: s.teaCircleComments.map((c) => `${c.character} (${c.role}): ${c.quote}`).join('\n'),
      })),
    ...castDebates.map((d) => ({
      id: d.id,
      text: [d.topic, ...d.participants.map((p) => `${p.character}: ${p.line}`), d.verdict].join('\n'),
    })),
    ...sponsoredInterruptions.map((p) => ({ id: `ad-${p.promoId}`, text: `${p.name}: ${p.pitch}` })),
    ...gitGossItems.map((g) => ({
      id: `gitgoss-${g.id}`,
      text: [
        g.satire.headline,
        g.satire.roast,
        ...g.satire.castReactions.map((r) => `${r.character}: ${r.line}`),
      ].join('\n'),
    })),
    ...threadUpdates.map((u, i) => ({ id: `thread-${i}`, text: threadText(u) })),
    ...(newJoke ? [{ id: 'joke', text: newJoke }] : []),
  ]);
  if (extrasReview.status !== 'reviewed') {
    throw new EditionHeldError(extrasReview.notes.join('; '));
  }

  // Anything flagged goes back to the built-in wording, or is left out.
  const flagged = new Set(extrasReview.flaggedIds);
  if (flagged.has('edition-theme')) {
    headlineTheme = defaultTheme;
    editionSummary = defaultSummary;
  }
  for (const s of stories) if (flagged.has(`comments-${s.section}`)) s.teaCircleComments = [];
  castDebates = castDebates.filter((d) => !flagged.has(d.id));
  sponsoredInterruptions = sponsoredInterruptions.map((p, idx) =>
    flagged.has(`ad-${p.promoId}`)
      ? buildSponsoredBreak(selectedPromos[idx], editionId, `slot-${idx + 1}`)
      : p
  );
  gitGossItems = gitGossItems.filter((g) => !flagged.has(`gitgoss-${g.id}`));
  threadUpdates = threadUpdates.filter((_u, i) => !flagged.has(`thread-${i}`));
  if (flagged.has('joke')) newJoke = '';

  // Ensure debates aren't empty if Critic skipped or mocked
  if (castDebates.length === 0) {
    const lead = stories[0];
    castDebates = [
      {
        id: `${editionId}-debate-1`,
        topic: lead ? `Fallout from "${lead.headline}"` : 'Who Ate the Last Muffin in Sector 7?',
        participants: [
          {
            character: 'Clive Pressington III',
            avatar: '🎩',
            line: 'This entire bulletin lacks restraint, dignity, and a decent pot of Earl Grey.',
          },
          {
            character: 'Zara Nightshade',
            avatar: '🔮',
            line: 'Of course you say that, Clive. You are protecting the toaster lobby.',
          },
          {
            character: 'Sheila (Roomba)',
            avatar: '🤖',
            line: 'Quiet. I just found Darren’s charger behind the biscuit tin.',
          },
        ],
        verdict: 'Unresolved — guaranteed callback in the next edition.',
      },
    ];
  }

  // Ensure every story has at least 1 tea circle comment, rotating across the cast
  stories.forEach((story, idx) => {
    if (story.teaCircleComments.length === 0) {
      story.teaCircleComments = [
        CAST_FALLBACK_COMMENTS[idx % CAST_FALLBACK_COMMENTS.length],
      ];
    }
  });

  if (threadUpdates.length > 0) {
    const merged = [...updatedCanon.activeThreads];
    for (const upd of threadUpdates) {
      const title = String(upd.title).trim();
      const idx = merged.findIndex(
        (t) => t.title.toLowerCase() === title.toLowerCase()
      );
      if (idx >= 0) {
        merged[idx] = {
          ...merged[idx],
          summary: String(upd.summary).trim(),
          characters: Array.isArray(upd.characters)
            ? upd.characters.map(String)
            : merged[idx].characters,
          lastReferencedAt: nowIso,
          escalationCount: merged[idx].escalationCount + 1,
          status: upd.status === 'resolved' ? 'resolved' : 'active',
        };
      } else {
        merged.unshift({
          id: `thread-${slugifyHeadline(title).slice(0, 28)}-${Date.now().toString(36)}`,
          title,
          summary: String(upd.summary).trim(),
          characters: Array.isArray(upd.characters) ? upd.characters.map(String) : ['Unit 404'],
          startedAt: nowIso,
          lastReferencedAt: nowIso,
          escalationCount: 1,
          status: 'active',
        });
      }
    }
    updatedCanon.activeThreads = merged
      .filter((t) => t.status === 'active')
      .sort((a, b) => b.lastReferencedAt.localeCompare(a.lastReferencedAt))
      .slice(0, 12);
  }

  if (newJoke.length > 10 && !updatedCanon.recurringJokes.includes(newJoke)) {
    updatedCanon.recurringJokes = [newJoke, ...updatedCanon.recurringJokes].slice(0, 16);
  }

  // Record approved Tea Circle quotes so the next edition avoids repeating them
  const nextQuotes: Record<string, string[]> = { ...(updatedCanon.recentCharacterQuotes || {}) };
  for (const story of stories) {
    for (const c of story.teaCircleComments) {
      const charKey = String(c.character || '').trim();
      const quote = String(c.quote || '').trim();
      if (!charKey || quote.length < 8) continue;
      const existing = nextQuotes[charKey] || [];
      nextQuotes[charKey] = Array.from(new Set([quote, ...existing])).slice(0, 4);
    }
  }
  updatedCanon.recentCharacterQuotes = nextQuotes;

  // Record this edition inside canon.recentEditions
  updatedCanon.recentEditions = [
    {
      editionId,
      editionType,
      publishedAt: nowIso,
      topHeadlines: stories.slice(0, 4).map((s) => s.headline),
    },
    ...(updatedCanon.recentEditions || []),
  ].slice(0, 10);

  const durationMs = Date.now() - startMs;
  const providerList = Array.from(providersUsed);
  const edition: PublishedEdition & { runId: string } = {
    id: editionId,
    runId,
    editionType,
    publishedAt: nowIso,
    headlineTheme,
    editionSummary,
    stories,
    castDebates,
    sponsoredInterruptions,
    gitGoss: gitGossItems,
    canonSnapshot: updatedCanon.activeThreads,
    stats: {
      rssSourcesScanned: rssResult.sourcesScanned,
      modelsUsed: Array.from(modelsUsed),
      providerUsed:
        providerList.includes('nvidia-nim')
          ? 'nvidia-nim'
          : providerList.includes('deepseek')
            ? 'deepseek'
            : 'fallback',
      durationMs,
      storiesGenerated: stories.length,
      safetyGuardChecked: true,
      safetyGate: {
        enabled: true,
        mode: 'full-text-review',
        checkedStories: drafts.length,
        flaggedAndSanitized: storyReview.flaggedIds.length + extrasReview.flaggedIds.length,
        model: storyReview.model,
        // Reasons stay in the logs: they quote the text we just refused to publish.
        notes: [`${storyReview.flaggedIds.length} stories and ${extrasReview.flaggedIds.length} extras removed`],
      },
    },
  };

  for (const note of [...storyReview.notes, ...extrasReview.notes]) {
    console.warn(`[Safety] Removed from ${editionId}: ${note}`);
  }

  return {
    edition,
    pending: { canon: updatedCanon, baseCanonUpdatedAt, promoIds: selectedPromos.map((p) => p.id) },
  };
}
