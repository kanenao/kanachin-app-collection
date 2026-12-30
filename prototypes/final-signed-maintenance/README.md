# 最終保護移行の統合 fixture（本番使用禁止）

#711 (521bb2c6)、#716 (fdb8f818)、#715 (15934cf9) を固定し、開発用の署名・実core・SQLite・Windows保護handleの組合せを独立したレビュー対象にする。main、stable、実PC、実キー、実feedは変更しない。

- Final core は #715 exact core SHA54c9c36f6871b1c96ea5f2dae18d17daaf010e6a697fb53e8d2604cb52dda16a と #712 exact board blob c4a04b107596fd44ba7a59227de8c8804fd7fb26 から合成。既存の signed operational loader/公開async adapter の initial 1.4.3 fixture versionに揃える。生成する12固定ファイル・各512KiB/計2MiBの既存上限を守る。Board module bytesは初期coreにも含むが、独立boardロール署名を#716 scopeでも検証する。新しいouter journalが正確なfixture token/承認scope/committedを示さない限り、coreの外部board操作、子の24h期限処理、BAN fixture受信を閉じる。元のcore/board committed writer gate・nonce/HMAC・署名・rollbackは維持。
- 一つの合成承認digestは#716独立review/bootstrap/core/board pinと署名、#711 exact manual stop scope、旧active1.4.2・三固定入力/active/autostart digest、root/owner、候補bundle/board/launcher、実fixture child PID/parent/port/start/args/exe/token digestを束ねる。実旧ファイルはinert fixtureのみ。対象子を実CID/Windows CIM + loopback challengeで記録し、合成operatorが承認後にその子だけIPCで手動終了する（本物のPCや実service/Task Schedulerを停止しない）。終了・port free・writer ownershipを再確認してからexact backup/atomic journalへ進む。
- Windows の lease helper は #716 read-only checkerから生成。保護ディレクトリ/不変署名資料・runtime・verifierのhandlesを維持したまま、承認と手動停止後に書換え対象5固定ファイルのhandlesのみ閉じる。直前にexact bytesと所有者・scopeを再確認、排他transaction lockを保持。既存#708署名bootstrapが唯一のsupervisor書換え主体。trial外部閉鎖確認後、元autostart fixture record復元とouter journal commit。失敗時は既知trialの終了を証明して元5固定recordを復元し、実公開旧core1.4.2のloopback healthを確認。未知bytes/所有権は隔離停止、実ファイル/DBを削除しない。
- Windows/Linux fixtureは同じrootの旧board/旧BAN保存・旧activeを使い、正常commit/healthy trial不合格の両方を実行する。実機ではないため、外部公開Funnelは試験対象外。実際の旧user supervisor/launcherのbytesは使わず、旧版の公開core bytesを起動して復旧を検証する。Board期限は実時刻60秒でboard呼出しなしのcatchup、戻しtrial中62秒経過でも0件、signed board-only更新でcore同一PID、HMAC replay、旧データ保持。

## 本番前に残るもの（このdraftは実行/配布禁止）

この候補はfixture-only gateで動く。特に保護ディレクトリのowner/ACLは信頼主体そのものによる敵対的同時書込みを完全には防げないため、実機では検証済み専用保護ルートと承認された単一installerの排他所有を確立し、置換直前のhandle/ACL/identityを再確認できる本番loader/署名済み配布物を別途レビューすること。未知のDドライブ祖先ACLなら権限変更せず停止。実際の手動CMD/起動owner、task/service/autostart不存在または管理されたpause、実coreの完全drain/port/SQLite writer、公開Funnel側healthは別途読み取り検証が必要。実キー custody、独立pin、実署名feed、実機向けpackage、ユーザー承認なしでは動かさない。

最終利用手順は、承認済みread-only check 1回→完全な署名scope/保守同意1回→確認済み手動CMDだけ停止→独占writerを確認したprotected installerが試行/復旧→公開health確認。停止時間保証はしない。通常の適合する署名board-only更新はcore再起動なし。実際のデータ削除・別機能開発はこの作業の対象外。
