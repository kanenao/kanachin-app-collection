# KPP参考推定（v0.5.79候補）

自宅サーバーの環境変数 `KICK_KPP_CONFIRMED_SLUGS` に、参加を本人の公開情報等で確認できたチャンネルslugだけをカンマ区切りで設定します。未設定では全員「参加未確認」と表示します。認証済みバッジは参加の証明に使用しません。確認取り消し時は設定から削除し、プロセスを再起動してください。

同一配信の公式同接サンプル間を台形積分し、観測人時×0.10 USD×既存USD/JPYレートで円換算します。0.10は第三者の参考モデルで公式単価ではありません。180秒を超える空白は補完せず、再起動後は観測を再開します。KPPの有効状態や同時配信、実際の報酬は確認できません。ギフト24時間収益と配信観測分は合算しません。

参考: https://help.kick.com/en/articles/17225591-how-we-calculate-kpp-rates / https://kickrank.net/guide/revenue

## v0.5.80候補：参加確認名簿

自宅サーバーのデータフォルダ（RANKING_DATA_DIR、既定は data）に `kick-kpp-roster-v1.json` を作成すると環境変数より優先します。形式は `{"schema":1,"entries":[]}`。各要素は slug、status（confirmed または revoked）、checkedAt（確認日時 ISO 8601）、source（本人の公開情報などのHTTPS URL）です。確認後30日で期限切れ、revokedで解除。約30秒ごとに読み直し、異常な名簿では金額表示を停止します。名簿がない場合だけ旧環境変数を利用します。名簿は公開APIに出しません。自動的な参加判定ではありません。実際に参加していることを確認してから登録してください。

Cloudflare側も自宅サーバーから受信した24時間ギフト参考円換算の内訳を表示します。自宅サーバー停止時は独自推測せず取得待ちになります。

## 緑の認証マーク

Kickの署名検証済みWebhookの broadcaster.is_verified、および公式公開APIの broadcaster_user.is_verified が明示される場合のみ利用します。配信者IDが一致した最新の真偽値を採用し、Webhook確認は24時間で失効。認証済みだけ緑のチェックを表示し、KPP参加確認とは区別します。未取得時は非表示。ショボンランキングはKPP確認の参考情報に限定し、自動転載・自動取得は追加していません。公式イベント仕様: https://github.com/KickEngineering/KickDevDocs/blob/main/events/event-types.md

## v0.5.82候補：本人・公式根拠と固有IDによる参加確認

自宅サーバーデータディレクトリの `kick-kpp-evidence-v2.json`（例はリポジトリの `live-ranking-updates/kpp-evidence-v2.example.json`）に管理者が本人または公式の明確な参加公表を確認して登録する。各項目: broadcasterId（公式APIの数値IDを文字列で）、slug、status（confirmed/revoked/reference）、kind（official/self/reference）、source（個別の公開HTTPS URL）、checkedAt（確認日時）、evidenceAt（公表日時）。日時はISO 8601。30日以内の確認・公表のみ有効。公式情報と本人情報の区別は管理者の確認に基づくもので、自動検証ではない。名前の一致だけでは登録不可。確認済み名簿v1および旧環境変数はID再確認待ちに変更するため、移行が必要。参考サイトの推定金額は参加証明とみなさない。認証のみは参加未確認、情報の矛盾は再確認待ち、確認終了時は金額非表示。根拠URLは公開APIに出さない。参加者を示す公式公開APIは確認できていないため、実名簿は空のサンプルのみ。自動的な参加者追加は実装しない。

公式参加条件: https://help.kick.com/en/articles/8894103-how-to-join-the-kick-partner-program
参考: https://kicktrends.jp/glossary/kcip
