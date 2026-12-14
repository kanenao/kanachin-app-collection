# Kick視聴者3指標ランキング

## 定義
- **同時視聴者**：Kickから取得した現在の視聴者数。レイド流入・水増し推定分を差し引かない。
- **実質視聴者（推定）**：同じ観測時点の同時視聴者から、AIが推定した水増し疑い人数を差し引く。レイド流入は残す。
- **実力視聴者（推定）**：実質視聴者から、独立して検出したレイド補正人数も差し引く。継続的な集客力を見るための参考値。

## ランキング入力契約
Kick配信行に次のオブジェクトを含める。これは信頼できるローカル収集・分析側が作成した結果のみを受け付ける。

```json
{
  "viewerAssessment": {
    "schema": 1,
    "source": "kanachin-ai",
    "status": "estimated",
    "startedAt": 1799999940000,
    "observedAt": 1800000000000,
    "baseViewers": 1000,
    "suspectedInflated": 100,
    "raidAdjustment": 50,
    "confidence": 82,
    "model": "viewer-model-v1",
    "evidence": ["viewer-change", "chat-activity", "raid-signal"]
  }
}
```

- `startedAt` は同じ配信枠の開始時刻（ミリ秒）と完全一致すること。別枠の評価を引き継がない。
- `baseViewers` は同じ配信行の `viewers` と完全一致すること。
- `observedAt` は現在時刻から120秒以内で、未来・配信開始前の値は拒否。
- `suspectedInflated` と `raidAdjustment` は0以上の整数で、合計が同時視聴者数を超えない。
- 水増し推定には `viewer-change` / `chat-activity` / `active-users` / `channel-history` の少なくとも1根拠が必要。
- レイド補正が0より大きい場合は `raid-signal` が必須。
- 根拠コードの重複・未定義、モデル名不正、信頼度1〜100以外は拒否。
- 計算式：`realViewers = baseViewers - suspectedInflated`、`powerViewers = realViewers - raidAdjustment`。
- 推定結果がない配信者は、0人に置き換えず該当する推定ランキングから除外する。カードには未取得を表示。
- 推定値は事実認定ではなく、配信者への不正断定に使わない。

## 現在の実装境界
新ランキングUI・Workerの入力検証・順位計算は実装。実際に `viewerAssessment` を作る自宅サーバー側のAI判定・レイド検出器は別途必要であり、実データ生成・実機接続は未完了。KickTrends JPは参照・取得しない。Kickのフォロワー数はKick公式サイトの未公開 `/api/v2/channels/{slug}` を直接取得した値のみ受け付ける。これは公開APIではなく仕様変更の可能性があるため、出所を `Kick公式サイト直接取得` と明記し、取得失敗は0ではなく未取得とする。


## レイド補正の制約
Kick公式Webhookの公開イベント一覧にはレイド通知が含まれない。したがって公式APIだけではレイド流入を確定できない。`raidAdjustment` は独立した信頼できる信号が検証できる場合だけ差し引き、未取得時は0のままにする。視聴者数の急増だけでレイドと断定しない。UIにはレイド補正未取得時は補正なしと表示する。


## v0.5.175候補：Kickフォロワー数の独自取得
`live-ranking-updates/v0.5.175-candidate.json` に、Kick公式サイトの未公開 `/api/v2/channels/{slug}` を最大50チャンネル・同時3件・15分キャッシュで取得する処理を追加。`followers_count` は非負整数または数字文字列のみ採用し、slug一致を確認。取得失敗・429・不正値は0にせず未取得として5分バックオフする。表示データのsourceは `Kick公式サイト直接取得`。これはKick公式Public APIではなく、Kick公式サイトが内部で使う未公開エンドポイントであるため、仕様変更・アクセス制限の可能性がある。正式manifestは変更せず、候補バンドルの単体テストを追加した段階。

参考：Kick公式Webhookイベント一覧 https://github.com/KickEngineering/KickDevDocs/blob/main/events/event-types.md ／ Kick公式サイトの未公開v2エンドポイントに関する第三者技術メモ https://github.com/AnisAbdellatif/kicksdk/blob/main/docs/KICK.md 。第三者技術メモは公式仕様ではないため、実機で応答・利用条件を確認してから採用する。

運用上の注意：この未公開エンドポイントはKickの公開開発者APIとして保証されたものではなく、第三者技術メモでも利用条件の確認が必要とされている。利用規約・開発者ポリシーを確認できるまでは、v0.5.175は候補扱いとし、正式manifestへ昇格・本番での定期取得を行わない。
