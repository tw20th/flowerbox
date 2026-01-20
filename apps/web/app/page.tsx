import Link from 'next/link';
import { getAdminDb } from '@/lib/firebaseAdmin';

type Blog = {
  title: string;
  slug: string;
  status?: string;
  createdAt?: unknown;
};

export default async function Home() {
  const db = getAdminDb();

  // createdAt が入ってる前提（入ってない古いデータが混ざるなら orderBy 外してOK）
  const snap = await db.collection('blogs').orderBy('createdAt', 'desc').limit(20).get();

  const blogs: Blog[] = snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      title: typeof data.title === 'string' ? data.title : d.id,
      slug: typeof data.slug === 'string' ? data.slug : d.id,
      status: typeof data.status === 'string' ? data.status : undefined,
      createdAt: data.createdAt,
    };
  });

  return (
    <main className="min-h-screen bg-black p-8 text-white">
      <h1 className="mb-6 text-4xl font-bold">Flowerbox 🌸</h1>

      {blogs.length === 0 ? (
        <p className="opacity-80">まだ記事がありません（blogs が空です）</p>
      ) : (
        <ul className="space-y-3">
          {blogs.map((b) => (
            <li key={b.slug} className="rounded-lg border border-white/10 p-4">
              <div className="text-lg font-semibold">{b.title}</div>

              <div className="text-sm opacity-70">
                {b.slug.slice(0, 60)}
                {b.slug.length > 60 ? '…' : ''} {b.status ? `• ${b.status}` : ''}
              </div>

              <div className="mt-2">
                {/* 日本語slugでも壊れないように encode */}
                <Link className="underline" href={`/blog/${encodeURIComponent(b.slug)}`}>
                  開く
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
