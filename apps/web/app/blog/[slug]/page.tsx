import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { getAdminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic'; // Turbopack/params周りの事故回避（安定優先）

type PageProps = {
  params: { slug?: string };
};

export default async function BlogDetailPage({ params }: PageProps) {
  const decodedSlug = params.slug ? decodeURIComponent(params.slug) : '';

  if (!decodedSlug) {
    return (
      <main className="min-h-screen bg-black p-8 text-white">
        <p className="opacity-80">slug が空です（URL が不正の可能性）</p>
        <div className="mt-4">
          <Link className="underline" href="/">
            一覧に戻る
          </Link>
        </div>
      </main>
    );
  }

  const db = getAdminDb();

  // ★docId依存をやめて、slugフィールド一致で取る（ここが一番大事）
  const q = await db.collection('blogs').where('slug', '==', decodedSlug).limit(1).get();
  const first = q.docs[0];

  if (!first) {
    return (
      <main className="min-h-screen bg-black p-8 text-white">
        <p className="opacity-80">記事が見つかりませんでした: {decodedSlug}</p>
        <div className="mt-4">
          <Link className="underline" href="/">
            一覧に戻る
          </Link>
        </div>
      </main>
    );
  }

  const data = first.data() as Record<string, unknown>;

  const title = typeof data.title === 'string' ? data.title : decodedSlug;
  const content = typeof data.content === 'string' ? data.content : '';
  const category = typeof data.category === 'string' ? data.category : '';
  const status = typeof data.status === 'string' ? data.status : '';
  const tags = Array.isArray(data.tags)
    ? data.tags.filter((t): t is string => typeof t === 'string')
    : [];

  return (
    <main className="min-h-screen bg-black p-8 text-white">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{title}</h1>

        <div className="mt-2 flex flex-wrap gap-2 text-sm opacity-80">
          {category ? (
            <span className="rounded border border-white/10 px-2 py-1">#{category}</span>
          ) : null}
          {status ? (
            <span className="rounded border border-white/10 px-2 py-1">{status}</span>
          ) : null}
          {tags.map((t) => (
            <span key={t} className="rounded border border-white/10 px-2 py-1">
              {t}
            </span>
          ))}
        </div>

        <div className="mt-4">
          <Link className="underline" href="/">
            ← 一覧に戻る
          </Link>
        </div>
      </div>

      <article className="prose prose-invert max-w-none">
        <ReactMarkdown>{content || '（本文がまだ空です）'}</ReactMarkdown>
      </article>
    </main>
  );
}
