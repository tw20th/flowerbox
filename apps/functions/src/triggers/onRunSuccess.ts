//apps/functions/src/triggers/onRunSuccess.ts
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { logger } from 'firebase-functions';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeApp, getApps } from 'firebase-admin/app';

type UnknownObj = Record<string, unknown>;

const REGION = 'asia-northeast1';

const ensureAdmin = (): void => {
  if (getApps().length === 0) initializeApp();
};

const toStringOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);

const slugify = (s: string): string =>
  s
    .trim()
    .toLowerCase()
    .replace(/[\s　]+/g, '-')
    .replace(/[^a-z0-9\-]/g, '')
    .replace(/\-+/g, '-')
    .replace(/^\-|\-$/g, '');

const pickResult = (data: UnknownObj): UnknownObj | null => {
  const r = data['result'];
  if (!r || typeof r !== 'object') return null;
  return r as UnknownObj;
};

export const onRunSuccess = onDocumentUpdated(
  {
    document: 'runs/{runId}',
    region: REGION,
  },
  async (event) => {
    const after = event.data?.after.data();
    const before = event.data?.before.data();
    if (!after || !before) return;

    const afterObj = after as UnknownObj;
    const beforeObj = before as UnknownObj;

    const afterStatus = toStringOrNull(afterObj['status']);
    const beforeStatus = toStringOrNull(beforeObj['status']);

    if (afterStatus !== 'success' || beforeStatus === 'success') return;

    const result = pickResult(afterObj);
    if (!result) {
      logger.warn('onRunSuccess: missing result', { runId: event.params.runId });
      return;
    }

    const title = toStringOrNull(result['title']) ?? `Untitled-${event.params.runId}`;
    const content = toStringOrNull(result['content']) ?? toStringOrNull(result['text']) ?? '';
    const slug = slugify(title) || `run-${event.params.runId}`;

    ensureAdmin();
    const db = getFirestore();

    const blogRef = db.collection('blogs').doc(slug);

    await blogRef.set(
      {
        title,
        content,
        slug,
        status: 'draft',
        sourceRunId: event.params.runId,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    logger.info('onRunSuccess: blog saved', { slug, runId: event.params.runId });
  },
);
