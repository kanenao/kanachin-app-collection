# KPP参考推定（v0.5.79候補）

自宅サーバーの環境変数 `KICK_KPP_CONFIRMED_SLUGS` に、参加を本人の公開情報等で確認できたチャンネルslugだけをカンマ区切りで設定します。未設定では全員「参加未確認」と表示します。認証済みバッジは参加の証明に使用しません。確認取り消し時は設定から削除し、プロセスを再起動してください。

同一配信の公式同接サンプル間を台形積分し、観測人時×0.10 USD×既存USD/JPYレートで円換算します。0.10は第三者の参考モデルで公式単価ではありません。180秒を超える空白は補完せず、再起動後は観測を再開します。KPPの有効状態や同時配信、実際の報酬は確認できません。ギフト24時間収益と配信観測分は合算しません。

参考: https://help.kick.com/en/articles/17225591-how-we-calculate-kpp-rates / https://kickrank.net/guide/revenue

## v0.5.80候補：参加確認名簿

自宅サーバーのデータフォルダ（RANKING_DATA_DIR、既定は data）に `kick-kpp-roster-v1.json` を作成すると環境変数より優先します。形式は `{"schema":1,"entries":[]}`。各要素は slug、status（confirmed または revoked）、checkedAt（確認日時 ISO 8601）、source（本人の公開情報などのHTTPS URL）です。確認後30日で期限切れ、revokedで解除。約30秒ごとに読み直し、異常な名簿では金額表示を停止します。名簿がない場合だけ旧環境変数を利用します。名簿は公開APIに出しません。自動的な参加判定ではありません。実際に参加していることを確認してから登録してください。

Cloudflare側も自宅サーバーから受信した24時間ギフト参考円換算の内訳を表示します。自宅サーバー停止時は独自推測せず取得待ちになります。

## 緑の認証マーク

Kickの署名検証済みWebhookの broadcaster.is_verified、および公式公開APIの broadcaster_user.is_verified が明示される場合のみ利用します。配信者IDが一致した最新の真偽値を採用し、Webhook確認は24時間で失効。認証済みだけ緑のチェックを表示し、KPP参加確認とは区別します。未取得時は非表示。ショボンランキングはKPP確認の参考情報に限定し、自動転載・自動取得は追加していません。公式イベント仕様: https://github.com/KickEngineering/KickDevDocs/blob/main/events/event-types.md
