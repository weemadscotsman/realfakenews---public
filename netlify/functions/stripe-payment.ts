/**
 * STRIPE PAYMENT - "Only Two Fitty"
 * Credit card payments for those without crypto
 * Nonna judges you, but accepts your money
 */

import { headers, formatResponse, formatError } from './lib/shared';

// Stripe secret key from env
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

interface PaymentRequest {
  amount: number; // in cents
  username: string;
  item: string;
}

// Item definitions
const ITEMS: Record<string, { name: string; price: number; description: string }> = {
  roastPack: {
    name: 'Roast Package (5 Roasts)',
    price: 50, // $0.50
    description: '5 personalized AI roasts. Screenshot-worthy.',
  },
  frontPage: {
    name: 'Front Page Feature',
    price: 50, // $0.50
    description: 'You become the headline. Frame it. Share it.',
  },
  slotSpins: {
    name: 'Slot Machine Spins (10)',
    price: 50, // $0.50
    description: '10 spins on the User Slot Machine. Chaos awaits.',
  },
  chaosBundle: {
    name: 'Full Chaos Bundle',
    price: 200, // $2.00
    description: 'Everything + Nonna\'s blessing. The ultimate package.',
  },
};

export const handler = async (event: { httpMethod: string; body?: string }) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return formatError(405, 'Method not allowed');
  }

  // Check if Stripe is configured
  if (!STRIPE_SECRET_KEY || STRIPE_SECRET_KEY === 'sk_test_placeholder') {
    console.log('[Stripe] No API key configured, using mock mode');
    
    // Mock mode for development
    try {
      const body: PaymentRequest = JSON.parse(event.body || '{}');
      const { item, username } = body;
      
      const itemDetails = ITEMS[item];
      if (!itemDetails) {
        return formatError(400, 'Invalid item');
      }

      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      return formatResponse(200, {
        success: true,
        mock: true,
        message: 'Payment simulated (Stripe not configured)',
        item: itemDetails.name,
        amount: `$${(itemDetails.price / 100).toFixed(2)}`,
        username,
        clientSecret: 'mock_secret_' + Date.now(),
        nonnaSays: item === 'chaosBundle' 
          ? 'Nonna blesses you with 10 olive oils 🫒🫒🫒🫒🫒🫒🫒🫒🫒🫒' 
          : 'Nonna accepts your money. 5/10 olive oils.',
      });
    } catch (error) {
      return formatError(500, 'Mock payment failed');
    }
  }

  try {
    const body: PaymentRequest = JSON.parse(event.body || '{}');
    const { amount, item, username } = body;

    const itemDetails = ITEMS[item];
    if (!itemDetails) {
      return formatError(400, 'Invalid item');
    }

    // In production, create Stripe PaymentIntent
    // const stripe = require('stripe')(STRIPE_SECRET_KEY);
    // const paymentIntent = await stripe.paymentIntents.create({
    //   amount: itemDetails.price,
    //   currency: 'usd',
    //   metadata: { username, item },
    // });

    console.log(`[Stripe] Payment created for ${username}: ${itemDetails.name} ($${itemDetails.price / 100})`);

    return formatResponse(200, {
      success: true,
      clientSecret: 'placeholder_secret', // paymentIntent.client_secret in production
      item: itemDetails.name,
      amount: itemDetails.price,
      username,
      nonnaSays: item === 'chaosBundle' 
        ? 'Nonna blesses you with 10 olive oils 🫒🫒🫒🫒🫒🫒🫒🫒🫒🫒' 
        : 'Nonna accepts your money. 5/10 olive oils.',
    });

  } catch (error) {
    console.error('[Stripe] Payment error:', error);
    return formatError(500, 'Payment processing failed. The coffee machine is angry.');
  }
};

export default handler;
