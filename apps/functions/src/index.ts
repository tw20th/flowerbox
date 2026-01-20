// apps/functions/src/index.ts
import { setGlobalOptions } from 'firebase-functions/v2';
import { registerStrategies } from './lib/registerStrategies.js';

setGlobalOptions({
  region: 'asia-northeast1',
  secrets: ['OPENAI_API_KEY'],
});

registerStrategies();

// ✅ tick は自前を使う
export { tick } from './schedules/tick.js';

// ✅ runDue/runJob はパッケージのまま使う（必要なら）
export { runDue, runJob } from '@tw20th/content-engine/firebase';

export { monthlyInsight, monthlyInsightDebug } from './schedules/monthlyInsight.js';
export { onRunSuccess } from './triggers/onRunSuccess.js';
