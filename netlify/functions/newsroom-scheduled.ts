/**
 * Scheduled Newsroom Cycle
 * Runs every 15 minutes to generate fresh chaos
 * 
 * Configure schedule in netlify.toml
 * Cron format: every 15 minutes
 */

import { Handler } from '@netlify/functions';
import { handler as newsroomHandler } from './newsroom-cycle';

export const handler: Handler = async (event, context) => {
  // Verify this is a scheduled invocation or manual trigger
  const isScheduled = event.headers['x-netlify-event'] === 'schedule';
  const isManual = event.queryStringParameters?.manual === 'true';
  
  if (!isScheduled && !isManual) {
    return {
      statusCode: 403,
      body: JSON.stringify({ error: 'This endpoint is for scheduled invocations only' }),
    };
  }

  console.log('[NewsroomScheduled] Starting automated cycle...');
  console.log('[NewsroomScheduled] Trigger:', isScheduled ? 'schedule' : 'manual');

  try {
    // Call the main newsroom cycle
    const result = await newsroomHandler(
      { 
        httpMethod: 'POST', 
        body: JSON.stringify({ force: true }),
        headers: {}
      },
      context
    );

    // Store results in a cache/db for the frontend to fetch
    // This is where you'd write to Supabase, Redis, etc.
    
    console.log('[NewsroomScheduled] Cycle complete');
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Newsroom cycle completed',
        timestamp: new Date().toISOString(),
      }),
    };
  } catch (error) {
    console.error('[NewsroomScheduled] Failed:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: 'Scheduled cycle failed',
      }),
    };
  }
};
