// apps/functions/scripts/build.mjs
import esbuild from 'esbuild';

await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  // firebase-functions / firebase-admin は v2 でも基本は cjs でOK（現状維持）
  format: 'cjs',
  outfile: 'lib/index.js',
  sourcemap: true,

  /**
   * ✅ external は「Cloud Functions 実行環境で解決したいもの」だけ
   * ❌ @tw20th/* は external にしない（＝バンドルに含める）
   */
  external: [
    'firebase-admin',
    'firebase-admin/*',
    'firebase-functions',
    'firebase-functions/*',
    'cron-parser',
  ],
});

console.log('[functions] build ok');
