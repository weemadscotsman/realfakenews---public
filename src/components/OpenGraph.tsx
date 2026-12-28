/**
 * OPENGRAPH META TAGS
 * Generates social media preview cards
 * 
 * Usage: <OpenGraph title="..." description="..." image="..." />
 */

import { useEffect } from 'react';

interface OpenGraphProps {
  title?: string;
  description?: string;
  headline?: string;
  reporter?: string;
  stability?: number;
  category?: string;
  image?: string;
  url?: string;
}

export function OpenGraph({
  title,
  description,
  headline,
  reporter = 'Unit 404',
  stability = 40,
  category = 'Breaking',
  image,
  url,
}: OpenGraphProps) {
  useEffect(() => {
    // Generate OG image URL if not provided
    const ogImage = image || generateOGImageUrl({ headline: headline || title || 'RealFake News', reporter, stability, category });
    const ogUrl = url || window.location.href;
    const ogTitle = title || headline || 'RealFake News';
    const ogDesc = description || 'Fact-Optional Journalism™ — It\'s just like the real thing.';
    
    // Set meta tags
    setMetaTag('og:title', ogTitle);
    setMetaTag('og:description', ogDesc);
    setMetaTag('og:image', ogImage);
    setMetaTag('og:url', ogUrl);
    setMetaTag('og:type', 'article');
    setMetaTag('og:site_name', 'RealFake News');
    
    // Twitter Cards
    setMetaTag('twitter:card', 'summary_large_image');
    setMetaTag('twitter:title', ogTitle);
    setMetaTag('twitter:description', ogDesc);
    setMetaTag('twitter:image', ogImage);
    
    // Update document title
    document.title = `${ogTitle} | RealFake News`;
    
    return () => {
      // Cleanup not needed - tags persist for SPA navigation
    };
  }, [title, description, headline, reporter, stability, category, image, url]);

  return null; // This component doesn't render anything
}

// Generate OG image URL
function generateOGImageUrl(params: {
  headline: string;
  reporter: string;
  stability: number;
  category: string;
}): string {
  const { headline, reporter, stability, category } = params;
  const baseUrl = window.location.origin;
  const query = new URLSearchParams({
    headline: headline.substring(0, 100),
    reporter,
    stability: stability.toString(),
    category,
  });
  return `${baseUrl}/.netlify/functions/og-image?${query.toString()}`;
}

// Helper to set meta tag
function setMetaTag(property: string, content: string): void {
  // Try to find existing tag
  let tag = document.querySelector(`meta[property="${property}"]`);
  if (!tag) {
    tag = document.querySelector(`meta[name="${property}"]`);
  }
  
  if (tag) {
    tag.setAttribute('content', content);
  } else {
    // Create new tag
    const newTag = document.createElement('meta');
    if (property.startsWith('og:') || property.startsWith('twitter:')) {
      newTag.setAttribute('property', property);
    } else {
      newTag.setAttribute('name', property);
    }
    newTag.setAttribute('content', content);
    document.head.appendChild(newTag);
  }
}

// Default meta tags component
export function DefaultOpenGraph() {
  return (
    <OpenGraph
      title="RealFake News"
      description="The world's most trusted source of completely fabricated information. If you believe anything here, we have a bridge to sell you."
      headline="RealFake News - Fact-Optional Journalism"
      reporter="Unit 404"
      stability={40}
      category="Breaking"
    />
  );
}

export default OpenGraph;
