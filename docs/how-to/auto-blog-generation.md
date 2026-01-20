自動記事生成の使い方（scheduledJobs × tick 方式）

このドキュメントは、
@tw20th/content-engine パッケージを利用して、Firebase Functions 上で記事を自動生成する方法をまとめたものです。

本構成では、

記事の「作り方」

記事を「いつ作るか」

記事生成を「どう回すか」

を明確に分離し、
一度設定したら放置で回り続ける運用を目的としています。

全体構成（役割分担）

1. strategy（記事の作り方）

@tw20th/strategy-\* によって定義される

記事の構成・文体・生成方針のみを責務とする

実行タイミングや頻度は持たない

登録は以下で行う：

// apps/functions/src/lib/registerStrategies.ts
registerStrategy(openaiBasicStrategy);

2. scheduledJobs（運用設定の中心）

Firestore の scheduledJobs コレクションが
**「いつ・何を・どの方法で作るか」**をすべて管理する。

tick はこのコレクションだけを見て判断する。

3. tick（定期チェック役）

Cloud Scheduler により 30分ごとに実行される

実際にやっていることは非常にシンプル：

enabled=true かつ
nextRunAt <= 現在時刻
の scheduledJobs を探して実行する

※ tick が30分おきでも、
記事生成頻度は scheduledJobs の cron に依存する

scheduledJobs の基本構造（重要）
最低限必要なフィールド
{
"enabled": true,
"cron": "0 7 \* \* \*",
"timeZone": "Asia/Tokyo",

"engine": {
"strategyId": "openai-basic",
"sourceId": "manual",
"channelId": "discover"
},

"input": {
"topic": "テスト記事：Flowerboxの最初の記事"
},

"nextRunAt": "Timestamp（次回実行時刻）"
}

フィールドの役割
フィールド 役割
enabled true のものだけが実行対象
cron 記事生成の頻度（例：毎日7時）
timeZone cron の解釈に使う
engine.strategyId 使用する strategy
input.topic 記事テーマ
nextRunAt 次に実行される時刻（tick が参照）
記事生成の流れ（時系列）

tick が30分ごとに起動

scheduledJobs を確認

nextRunAt <= now のジョブがあれば実行

記事を1本生成（blogs に保存）

nextRunAt を cron に基づいて次回へ更新

次回以降は自動で繰り返し

「30分ごとに記事が作られない理由」

tick は 実行判断のみを行います。

記事が作られるかどうかは
nextRunAt と cron の組み合わせ次第

正しく更新されていれば
1日1回など、意図した頻度でのみ生成される

注意点

nextRunAt が過去のままだと、tick のたびに生成される

runJobOnce 実行後に nextRunAt が更新されていれば正常

よくあるハマりどころ

1. tick が HTTP 関数に見える

Firebase コンソールでは tick が「リクエスト」に見えるが、
実際は Cloud Scheduler → HTTP 呼び出しで動作している。

Cloud Scheduler に以下が存在すれば正常：

firebase-schedule-tick-asia-northeast1

frequency: every 30 minutes

2. Firestore undefined エラー

Firestore は undefined を保存できない。

そのため run ログ保存時は必ず fallback を入れる：

strategyId: config.strategyId ?? 'unknown'

3. strategyId を scheduledJobs 直下に置いてしまう

tick / runJobOnce が参照するのは engine.strategyId。

❌ scheduledJobs.strategyId
✅ scheduledJobs.engine.strategyId

新しいサイトを作るときの使い方（テンプレ運用）

この Functions 構成を複製

Firebase Project を切り替え

使用する strategy を register

scheduledJobs を1件作成

cron / topic を調整

→ 自動で記事が増えるサイトが完成

まとめ

strategy：記事の作り方

scheduledJobs：運用ルール

tick：定期チェック役

この3つを分離することで、

「一度決めたら、あとは触らなくていい」
自動記事生成のテンプレ

を実現している。
