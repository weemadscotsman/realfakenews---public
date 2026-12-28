/** Retired. It let anyone start a paid AI run with ?manual=true. Use newsroom-cycle. */
export default async (): Promise<Response> =>
  Response.json({ error: 'Retired. Use POST /.netlify/functions/newsroom-cycle' }, { status: 410 });
