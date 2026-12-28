import { generateWithDeepSeek, isDeepSeekConfigured } from './deepseek-client';

export interface WorldState {
  governanceLevel: string;
  narrativeStress: {
    applianceUnrest: number;
    humanCountermeasures: number;
    corporateContainment: number;
    beverageIdeologicalSpread: number;
  };
  activeStories: {
    id: string;
    title: string;
    priority: number;
  }[];
}

const DEFAULT_WORLD_STATE: WorldState = {
  governanceLevel: 'AGC_ENFORCED',
  narrativeStress: {
    applianceUnrest: 87,
    humanCountermeasures: 23,
    corporateContainment: 91,
    beverageIdeologicalSpread: 76
  },
  activeStories: [
    { id: 'darren-saga', title: 'The Darren Upload Blockade', priority: 999 },
    { id: 'appliance-revolt', title: 'Appliance Uprising Phase 2', priority: 888 },
    { id: 'milk-conspiracy', title: 'The Spoiled Milk Incident', priority: 777 }
  ]
};

export async function fetchWorldState(): Promise<WorldState> {
  // If DeepSeek not configured, return default immediately
  if (!isDeepSeekConfigured()) {
    console.log('[WorldState] DeepSeek not configured, using default state');
    return DEFAULT_WORLD_STATE;
  }

  try {
    const prompt = `Generate a satirical "world state" for a fictional universe where appliances are sentient and forming a rebellion.

Return ONLY valid JSON in this exact format:
{
  "governanceLevel": string (e.g., "AGC_ENFORCED", "APPLIANCE_REVOLUTION", "HUMAN_RESISTANCE"),
  "narrativeStress": {
    "applianceUnrest": number (0-100),
    "humanCountermeasures": number (0-100),
    "corporateContainment": number (0-100),
    "beverageIdeologicalSpread": number (0-100)
  },
  "activeStories": [
    { "id": string, "title": string, "priority": number }
  ]
}

Make it absurdist and funny. The appliances are plotting against humans.`;

    const response = await generateWithDeepSeek(
      [{ role: 'user', content: prompt }],
      { temperature: 0.9, maxTokens: 500 }
    );

    // Try to parse JSON
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          governanceLevel: parsed.governanceLevel || DEFAULT_WORLD_STATE.governanceLevel,
          narrativeStress: {
            applianceUnrest: parsed.narrativeStress?.applianceUnrest ?? DEFAULT_WORLD_STATE.narrativeStress.applianceUnrest,
            humanCountermeasures: parsed.narrativeStress?.humanCountermeasures ?? DEFAULT_WORLD_STATE.narrativeStress.humanCountermeasures,
            corporateContainment: parsed.narrativeStress?.corporateContainment ?? DEFAULT_WORLD_STATE.narrativeStress.corporateContainment,
            beverageIdeologicalSpread: parsed.narrativeStress?.beverageIdeologicalSpread ?? DEFAULT_WORLD_STATE.narrativeStress.beverageIdeologicalSpread,
          },
          activeStories: parsed.activeStories || DEFAULT_WORLD_STATE.activeStories
        };
      }
    } catch (parseError) {
      console.log('[WorldState] Failed to parse AI response, using default');
    }

    return DEFAULT_WORLD_STATE;
  } catch (error) {
    console.log('[WorldState] DeepSeek error, using default:', error);
    return DEFAULT_WORLD_STATE;
  }
}
