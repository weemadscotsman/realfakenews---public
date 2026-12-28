/** Evening edition. Schedule is in netlify.toml (UTC). Starts the background worker and exits. */

import { dispatchEdition } from './lib/newsroom-jobs';

export default async (): Promise<void> => {
  const { jobId, outcome } = await dispatchEdition('evening', process.env.URL || '');
  console.log(`[Newsroom] ${jobId}: ${outcome}`);
};
