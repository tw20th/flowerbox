// apps/web/lib/firebaseAdmin.ts
import 'server-only';

import { getApps, initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { ServiceAccount } from 'firebase-admin/app';

let cachedDb: Firestore | null = null;

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID ?? 'content-engine-357c7';

const initAdmin = () => {
  if (getApps().length > 0) return;

  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (json) {
    const raw = JSON.parse(json) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };

    const serviceAccount: ServiceAccount = {
      projectId: raw.project_id,
      clientEmail: raw.client_email,
      privateKey: raw.private_key,
    };

    initializeApp({
      credential: cert(serviceAccount),
      projectId: raw.project_id,
    });
    return;
  }

  initializeApp({
    credential: applicationDefault(),
    projectId: PROJECT_ID,
  });
};

export const getAdminDb = (): Firestore => {
  if (cachedDb) return cachedDb;
  initAdmin();
  cachedDb = getFirestore();
  return cachedDb;
};
