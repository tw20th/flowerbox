//apps/functions/src/schedules/monthlyInsight.ts
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onRequest } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions/v2';
import { defineSecret } from 'firebase-functions/params';

import { runMonthlyPipeline } from '@tw20th/content-engine/monthly';

const REGION = 'asia-northeast1';
const TIME_ZONE = 'Asia/Tokyo';

const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY');

const toPrevMonth = (now: Date): string => {
  const y = now.getFullYear();
  const m = now.getMonth();
  const prev = new Date(y, m - 1, 1);

  const yy = prev.getFullYear();
  const mm = String(prev.getMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
};

export const monthlyInsight = onSchedule(
  {
    schedule: '0 6 1 * *',
    timeZone: TIME_ZONE,
    region: REGION,
    secrets: [OPENAI_API_KEY],
  },
  async () => {
    process.env.OPENAI_API_KEY ||= OPENAI_API_KEY.value();

    const month = toPrevMonth(new Date());
    logger.info(`[monthlyInsight] start month=${month}`);

    await runMonthlyPipeline({ month, open: false });

    logger.info(`[monthlyInsight] done month=${month}`);
  },
);

export const monthlyInsightDebug = onRequest(
  {
    region: REGION,
    secrets: [OPENAI_API_KEY],
  },
  async (req, res) => {
    process.env.OPENAI_API_KEY ||= OPENAI_API_KEY.value();

    const monthParam = typeof req.query.month === 'string' ? req.query.month : null;
    const month =
      monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : toPrevMonth(new Date());

    logger.info(`[monthlyInsightDebug] start month=${month}`);

    await runMonthlyPipeline({ month, open: false });

    logger.info(`[monthlyInsightDebug] done month=${month}`);

    res.status(200).json({ ok: true, month });
  },
);
