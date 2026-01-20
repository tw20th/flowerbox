// apps/functions/src/lib/engineConfig.ts
import type { Firestore } from 'firebase-admin/firestore';

export const getActivePresetId = async (db: Firestore): Promise<string | null> => {
  const snap = await db.collection('contentEngineConfig').doc('current').get();
  const data = snap.data() as { activePresetId?: string } | undefined;
  return data?.activePresetId ?? null;
};
