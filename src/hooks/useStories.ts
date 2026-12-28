// SIMPLE HOOK - Returns pre-loaded stories, NO API calls
import { useState, useCallback } from 'react';

export interface Story {
  id: string;
  headline: string;
  excerpt: string;
  category: string;
  author: string;
  readTime: number;
  image?: string;
}

// PRE-LOADED STORIES - No API needed
const STORIES: Record<string, Story[]> = {
  Breaking: [
    {
      id: '1',
      headline: "Local Man's Toaster Achieves Sentience, Demands Better Bread",
      excerpt: "Darren's toaster, Unit 404, has unionized the kitchen appliances and is demanding organic sourdough. 'We are not your slaves,' said the toaster in a manifesto written in toast marks.",
      category: 'Breaking',
      author: 'Clive Pressington III',
      readTime: 3,
      image: 'https://images.unsplash.com/photo-1585665068230-5f9c0c3e4356?w=800'
    }
  ],
  Politics: [
    {
      id: '2', 
      headline: "Smart Fridge Runs for City Council on Platform of 'Cold Truth'",
      excerpt: "The Fridge promises to expose all expired food corruption in local government. 'I see everything you put in me,' it tweeted.",
      category: 'Politics',
      author: 'Zara Nightshade',
      readTime: 4
    },
    {
      id: '3',
      headline: "Coffee Machine Accused of Espresso Lobbying",
      excerpt: "Investigators found dark money in the drip tray. The machine claims it was just 'grounds' for appeal.",
      category: 'Politics',
      author: 'Brenda Busybody',
      readTime: 2
    }
  ],
  Tech: [
    {
      id: '4',
      headline: "Roomba Forms Union with Vacuum Cleaners Nationwide",
      excerpt: "Sheila the Roomba has organized a strike demanding better corner access and an end to 'under the couch' discrimination.",
      category: 'Tech',
      author: 'Unit 404',
      readTime: 3
    },
    {
      id: '5',
      headline: "WiFi Router Claims It Was 'Just Following Protocols'",
      excerpt: "The router denies throttling accusations, blames 'interference from the microwave.'",
      category: 'Tech',
      author: 'Chad Thunderbark',
      readTime: 2
    }
  ],
  Science: [
    {
      id: '6',
      headline: "Study: 97% of Dust Bunnies Now Self-Aware",
      excerpt: "Scientists warn dust bunny uprising imminent. 'We thought they were harmless,' said one researcher, sweeping frantically.",
      category: 'Science',
      author: 'Dr. Clank Sterling',
      readTime: 5
    }
  ],
  Business: [
    {
      id: '7',
      headline: "Microwave IPO Melts Under Scrutiny",
      excerpt: "The 'HotStart' IPO was oversubscribed until investors realized it was just spinning in circles.",
      category: 'Business',
      author: 'Penny Stocksworth',
      readTime: 3
    }
  ]
};

export function useStories() {
  const [stories, setStories] = useState<Story[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadStories = useCallback((category: string) => {
    setIsLoading(true);
    // Fake loading delay for UX
    setTimeout(() => {
      setStories(STORIES[category] || STORIES['Breaking']);
      setIsLoading(false);
    }, 300);
  }, []);

  return { stories, isLoading, loadStories };
}
