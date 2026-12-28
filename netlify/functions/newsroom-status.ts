/** Retired. Job receipts are at newsroom-cycle?job=ID (admin secret needed). */
export default async (): Promise<Response> =>
  Response.json({ error: 'Retired. Use POST /.netlify/functions/newsroom-cycle' }, { status: 410 });
