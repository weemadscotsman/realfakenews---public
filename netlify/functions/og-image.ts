/**
 * OPENGRAPH IMAGE GENERATOR
 * Creates shareable preview cards for social media
 * 
 * URL: /.netlify/functions/og-image?headline=...&reporter=...&stability=...
 * 
 * Returns: PNG image for meta tags
 */

import { headers, formatError } from './lib/shared';

interface OGParams {
  headline: string;
  reporter?: string;
  stability?: string;
  category?: string;
}

// SVG template for OpenGraph card
function generateOGSVG(params: OGParams): string {
  const { headline, reporter = 'Unit 404', stability = '40', category = 'Breaking' } = params;
  
  // Clean headline (remove quotes, limit length)
  const cleanHeadline = headline
    .replace(/["']/g, '')
    .substring(0, 80) + (headline.length > 80 ? '...' : '');
  
  // Get color based on category
  const colors: Record<string, string> = {
    breaking: '#DC2626',
    politics: '#DC2626',
    tech: '#2563EB',
    science: '#16A34A',
    sports: '#EA580C',
    entertainment: '#9333EA',
    conspiracy: '#18181B',
    resistance: '#7F1D1D',
  };
  const color = colors[category.toLowerCase()] || '#DC2626';
  
  // Get reporter avatar
  const avatars: Record<string, string> = {
    'Unit 404': '🖨️',
    'Clive Pressington III': '🎩',
    'Zara Nightshade': '🔮',
    'Claude-Beta': '🧪',
    'Brenda Busybody': '👩‍💼',
    'Claude-Gamma': '🪿',
    'Detective Dory': '🕵️',
    'Nonna': '👵',
  };
  const avatar = avatars[reporter] || '🤖';
  
  // Parse stability for progress bar
  const stabilityNum = parseInt(stability) || 40;
  const stabilityColor = stabilityNum < 30 ? '#EF4444' : stabilityNum < 60 ? '#EAB308' : '#22C55E';
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="1200" height="630" fill="#0a0a0a"/>
  
  <!-- Grid pattern -->
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1a1a1a" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#grid)"/>
  
  <!-- Header bar -->
  <rect x="0" y="0" width="1200" height="80" fill="${color}"/>
  <text x="40" y="50" font-family="Arial Black, sans-serif" font-size="32" fill="white" font-weight="900">
    REALFAKE NEWS
  </text>
  <text x="600" y="50" font-family="monospace" font-size="14" fill="rgba(255,255,255,0.7)">
    FACT-OPTIONAL JOURNALISM™
  </text>
  
  <!-- Category badge -->
  <rect x="40" y="100" width="200" height="36" rx="4" fill="${color}" opacity="0.9"/>
  <text x="140" y="125" font-family="Arial, sans-serif" font-size="16" fill="white" font-weight="bold" text-anchor="middle">
    ${category.toUpperCase()}
  </text>
  
  <!-- Main headline -->
  <text x="60" y="220" font-family="Georgia, serif" font-size="56" fill="white" font-weight="bold">
    ${wrapText(cleanHeadline, 40).map((line, i) => `<tspan x="60" dy="${i === 0 ? 0 : 70}">${line}</tspan>`).join('')}
  </text>
  
  <!-- Reporter section -->
  <g transform="translate(60, 450)">
    <!-- Avatar circle -->
    <circle cx="40" cy="40" r="36" fill="#1a1a1a" stroke="${color}" stroke-width="3"/>
    <text x="40" y="55" font-size="40" text-anchor="middle">${avatar}</text>
    
    <!-- Reporter info -->
    <text x="100" y="35" font-family="Arial, sans-serif" font-size="18" fill="rgba(255,255,255,0.6)">
      Reporting by
    </text>
    <text x="100" y="65" font-family="Arial, sans-serif" font-size="24" fill="white" font-weight="bold">
      ${reporter}
    </text>
  </g>
  
  <!-- Reality Stability meter -->
  <g transform="translate(600, 450)">
    <text x="0" y="20" font-family="monospace" font-size="14" fill="rgba(255,255,255,0.6)">
      REALITY STABILITY
    </text>
    <!-- Progress bar background -->
    <rect x="0" y="35" width="300" height="20" rx="10" fill="#1a1a1a" stroke="#333" stroke-width="2"/>
    <!-- Progress bar fill -->
    <rect x="0" y="35" width="${stabilityNum * 3}" height="20" rx="10" fill="${stabilityColor}"/>
    <!-- Percentage -->
    <text x="320" y="52" font-family="Arial, sans-serif" font-size="24" fill="white" font-weight="bold">
      ${stabilityNum}%
    </text>
  </g>
  
  <!-- Footer -->
  <rect x="0" y="580" width="1200" height="50" fill="${color}" opacity="0.3"/>
  <text x="600" y="610" font-family="monospace" font-size="14" fill="rgba(255,255,255,0.5)" text-anchor="middle">
    Verified by the Appliance Governance Council • AGC THREAT LEVEL: MODERATE
  </text>
  
  <!-- Corner decoration -->
  <text x="1140" y="550" font-size="60" opacity="0.1">⚠️</text>
</svg>`;
}

// Simple text wrapping
function wrapText(text: string, maxLength: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  
  for (const word of words) {
    if ((currentLine + word).length > maxLength) {
      lines.push(currentLine.trim());
      currentLine = word + ' ';
    } else {
      currentLine += word + ' ';
    }
  }
  lines.push(currentLine.trim());
  return lines.slice(0, 3); // Max 3 lines
}

export const handler = async (event: { httpMethod: string; queryStringParameters: Record<string, string> }) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return formatError(405, 'Method not allowed');
  }

  try {
    const { headline, reporter, stability, category } = event.queryStringParameters || {};

    if (!headline) {
      return formatError(400, 'Headline required');
    }

    // Generate SVG
    const svg = generateOGSVG({ headline, reporter, stability, category });
    
    // Return SVG (browsers can render SVG in img tags for OG)
    // For PNG, you'd need a library like sharp - keeping SVG for now
    return {
      statusCode: 200,
      headers: {
        ...headers,
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
      },
      body: svg,
    };

  } catch (error) {
    console.error('[OGImage] Error:', error);
    return formatError(500, 'Image generation failed');
  }
};
