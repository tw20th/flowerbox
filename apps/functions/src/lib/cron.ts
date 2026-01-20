// apps/functions/src/lib/cron.ts
import cronParser from 'cron-parser';

export const getNextRunDate = (cron: string, from: Date): Date => {
  const it = cronParser.parseExpression(cron, { currentDate: from, tz: 'Asia/Tokyo' });
  return it.next().toDate();
};
