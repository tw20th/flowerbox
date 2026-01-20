# New Functions Project（安定テンプレ・bundle方式）

この手順は、`@tw20th/content-engine/firebase` に runDue / runJob / tick を寄せた構成の  
**「Cloud Build で詰まらない」「GitHub Packages 認証を要求しない」**  
最小かつ安定した Functions テンプレを、新規プロジェクトで動かすための手順。

---

## 0. このテンプレの前提（必読）

このテンプレは、以下の方針で設計されている。

- Cloud Build（Firebase deploy 中）で **GitHub Packages 認証を行わない**
- `@tw20th/*` は `apps/functions/package.json` の dependencies に **入れない**
- `@tw20th/*` は esbuild で **bundle に含める**
- deploy 時の依存解決は **npmjs（firebase-admin / firebase-functions 等）のみ**

この方針により、

- NODE_AUTH_TOKEN 不要
- GitHub Packages の 401 / SSO / 権限問題を回避
- `firebase deploy` だけで完結

という「楽で事故らない」運用ができる。

---

## 1. テンプレをコピー

新プロジェクト（例: `my-new-site`）に `apps/functions` をコピーする。

```bash
cp -R apps/functions apps/functions-mynew
※ 実運用では apps/functions をそのまま使い回すことが多いので、
新規リポジトリに apps/functions を丸ごとコピーでもOK。

2. functions の依存を確認する（重要）
apps/functions/package.json の dependencies は 以下のみにする。

firebase-admin

firebase-functions

cron-parser（使う場合）

@tw20th/ は入れない。*

例：

json
コードをコピーする
{
  "dependencies": {
    "firebase-admin": "^12.7.0",
    "firebase-functions": "^4.9.0",
    "cron-parser": "^4.9.0"
  }
}
@tw20th/* は build 時に bundle に含まれるため、
functions の dependencies に存在する必要はない。

3. build.mjs（bundle方式であることを確認）
apps/functions/scripts/build.mjs は以下の方針になっていること。

@tw20th/* を external にしない

firebase 系のみ external

例（抜粋）：

js
コードをコピーする
external: [
  'firebase-admin',
  'firebase-admin/*',
  'firebase-functions',
  'firebase-functions/*',
  'cron-parser',
]
これにより、@tw20th/* はすべて lib/index.js に bundle される。

4. strategy 登録だけ編集する（唯一の差分）
apps/functions/src/lib/registerStrategies.ts を編集する。

このプロジェクトで使う strategy だけ register する。
使わない strategy は消してOK。

例：

ts
コードをコピーする
import { registerStrategy } from '@tw20th/content-engine';
import { openaiBasicStrategy } from '@tw20th/strategy-openai-basic';

export const registerAllStrategies = (): void => {
  registerStrategy(openaiBasicStrategy);
};
5. index.ts は基本テンプレ固定
apps/functions/src/index.ts は原則そのままでOK。

ts
コードをコピーする
import { setGlobalOptions } from 'firebase-functions/v2';
import { registerAllStrategies } from './lib/registerStrategies.js';

setGlobalOptions({
  region: 'asia-northeast1',
  secrets: ['OPENAI_API_KEY'],
});

registerAllStrategies();

export { tick, runDue, runJob } from '@tw20th/content-engine/firebase';
6. Secret を設定する（必須）
OpenAI を使う場合、必ず Secret を設定する。

bash
コードをコピーする
firebase functions:secrets:set OPENAI_API_KEY
※ bundle 方式のため、NODE_AUTH_TOKEN は不要。

7. Firebase Emulator を起動（Firestore + Functions）
プロジェクトルートで：

bash
コードをコピーする
firebase emulators:start --only functions,firestore --project <YOUR_PROJECT_ID>
例（flowerbox）：

bash
コードをコピーする
firebase emulators:start --only functions,firestore --project flowerbox-a5f0a
8. scheduledJobs を 1件入れる（動作確認）
Firestore Emulator UI（例: http://127.0.0.1:4000/firestore）で
scheduledJobs にドキュメントを追加。

推奨フィールド
nextRunAt (number): 0（即時実行）

strategyId (string): openai-basic

payload (map)

例：

json
コードをコピーする
{
  "nextRunAt": 0,
  "strategyId": "openai-basic",
  "payload": {
    "topic": "テスト記事",
    "sourceId": "keywords",
    "channelId": "discover"
  }
}
9. 動作確認（runDue → runJob）
9-1. runDue（runs を queued で作る）
bash
コードをコピーする
curl http://127.0.0.1:5001/<PROJECT_ID>/asia-northeast1/runDue
9-2. runJob（queued → success / error）
bash
コードをコピーする
curl http://127.0.0.1:5001/<PROJECT_ID>/asia-northeast1/runJob
10. 正常系の期待結果（Firestore）
runs ドキュメントが：

status: "success"

finishedAt が入っている

result.title が入っている

11. 失敗系の期待結果（止まらないことが重要）
存在しない strategyId で runJob を実行すると：

status: "error"

finishedAt が入る

error に理由が入る

※ "processing で止まる" 状態にならないことが重要。

12. デプロイ（build込み）
bash
コードをコピーする
firebase deploy --only functions
この deploy は内部で build を実行し、
bundle 済みコードをそのままアップロードする。

13. 月次分析（Analytics）を有効にする（任意・推奨）
このテンプレは、月次で生成結果を集計し、
次に使う preset を判断・反映する仕組みを組み込める。

13-1. monthlyInsight を追加
apps/functions/src/schedules/monthlyInsight.ts を追加。

役割：

月初に1回実行

先月分の runs / blogs を集計

Firestore に判断用データを保存

※ 実装例は docs/analytics/overview.md を参照。

14. 判断フロー（超重要）
monthlyInsight が月初に実行

monthlyInsights/{YYYY-MM} を確認

recommendations（score）を見る

preset を1つ選ぶ

contentEngineConfig/current.activePresetId を変更

次回以降の job に自動反映

※ CLI コマンドによる判断は不要。

まとめ（このテンプレの意図）
このテンプレは、

動かすだけの Functions

判断しながら育てる Functions

の両方に対応している。

bundle 方式により、

Cloud Build 認証トラブルなし

deploy が安定

管理が楽

な構成になっている。
```
