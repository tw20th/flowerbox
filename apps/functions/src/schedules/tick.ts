// apps/functions/src/schedules/tick.ts
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { Timestamp } from 'firebase-admin/firestore';

import { getAdminDb } from '../lib/firebaseAdmin.js';
import { initEngineOnce } from '../lib/initEngine.js';
import { listDueJobs, scheduledJobsCol } from '../lib/jobStore.js';
import { runJobOnce } from '../lib/runners/runJob.js';

const REGION = 'asia-northeast1';
const TIME_ZONE = 'Asia/Tokyo';

const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY');

export const tick = onSchedule(
  {
    schedule: 'every 30 minutes',
    timeZone: TIME_ZONE,
    region: REGION,
    secrets: [OPENAI_API_KEY],
  },
  async () => {
    // content-engine が process.env を見る前提に合わせる
    process.env.OPENAI_API_KEY ||= OPENAI_API_KEY.value();

    initEngineOnce();

    const db = getAdminDb();
    const nowTs = Timestamp.fromDate(new Date());

    const due = await listDueJobs(db, nowTs);

    if (due.length === 0) {
      logger.info('[tick] no due jobs');
      return;
    }

    logger.info(`[tick] due jobs: ${due.length}`);

    for (const { id: jobId, data: job } of due) {
      const result = await runJobOnce(db, jobId, job);

      await scheduledJobsCol(db).doc(jobId).update({
        lastRunAt: nowTs,
        nextRunAt: result.nextRunAt,
      });

      logger.info(
        `[tick] ran job=${jobId} runId=${result.runId} blogs=${result.createdBlogIds.length}`,
      );
    }
  },
);
