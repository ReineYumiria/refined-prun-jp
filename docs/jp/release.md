# JP版バージョン・リリース準備

## v1.2.0正式確定（Phase 5-B-5C）

manifestは1.2.0、本家由来のpackage.jsonは維持します。ユーザーの最終実機検証は合格し、3commit・注釈付きタグ・originへのpushが承認されました。JP-F002の[対応範囲とDEFAULT互換性](time-zone.md)を確定し、公式CONT・公式チャットを対象外とします。

- 初期値DEFAULT、UTC/Asia/Tokyo/LOCALの4択、保存後ページreload。日英/12H24Hを維持。
- 主ETA変換と完全日時tooltip、XIT PROD/CONTCの日時補足、財務ラベル/記録日時tooltip、NOTS直接補足を区別。
- 財務集計/圧縮/週比較/目盛計算、所要時間、元timestampは変更しない。
- JP-B001は空きスロットの所要時間を絶対timestampとして返す不具合の独立修正。
- NOTSはユーザー実機合格。CONTC、PRODCO空き/満杯、FINCH/FINBSは個別実機確認を保留。

ユーザーの最終実機検証合格と、CONTC/PRODCO空き・満杯/FINCH/FINBSの個別保留は区別します。JP-CI001は一般配布前の安定化へ引き継ぎ、CI変更・手動実行は行いません。

最終確認はbuild/check:build/test/lint/tsc/diff、public/distの1.2.0一致、同じ読込先の拡張機能reload→ゲームreload→正常起動を順に行います。検証のために契約や注文を作りません。実機機会のみ不足する項目は自動/隔離検証の根拠と残存リスクを明示し、重大な懸念があれば確定を停止します。

承認後のcommit案:
1. `fix: correct production order completion timestamp`：B001のcore/testとPRODCOの該当hunk。
2. `feat: add configurable time zone display`：JP-F002の設定・表示・NOTS・辞書・関連テスト/開発資料。
3. `chore: prepare Refined PrUn JP v1.2.0`：manifest、変更履歴、README、リリース表記。

PRODCOの同一ファイルや共通文書は部分ステージングで区分し、各段階の単独ビルドを確認します。分割用B001 patchは一時資料として保持し、公開対象には含めません。注釈付きタグ案`jp-v1.2.0`、承認後の送信先はorigin/mainとoriginのタグのみ。Phase 5-B-5Cでは承認済みのgit add/commit/tag/pushを行います。Release/ストア公開は行いません。

## JP-B006再発防止の検証（v1.1.1）

バージョンの正はpublic/manifest.jsonのままです。package.jsonとの同期は行いません。Chromeが保持する版とファイルの版の不一致を最初に生んだ原因は未特定です。今回の対策は不一致継続時の再読み込み回数を制限するもので、不一致発生の完全防止ではありません。

1. `pnpm build`（末尾で`pnpm check:build`も実行）、`pnpm test`を成功させます。検査単独は`pnpm check:build`です。
2. 同じ読込先のChrome拡張機能を再読み込みします。削除・再登録・設定初期化はしません。
3. ゲームページを再読み込みします。
4. Chrome管理画面・ConsoleのRefined PrUn表示・dist/manifest.jsonの版が一致することを確認します。
5. 正常起動、日本語化、XIT入力補完を確認します。
6. 隔離環境で更新検出・3秒後の再読み込み・不一致継続時の停止・復旧案内を確認します。通常プレイ用の成果物を意図的に壊しません。

再試行記録は同一タブのsessionStorageの`refined-prun-jp:update-retries:v1`のみ。設定領域とは別で、同じ版ペアは1回、不一致が続く間は異なるペアも合計3回までです。版一致を観測するとこのキーだけを解除します。異なるタブやsessionStorageの外部削除をまたぐ保証はありません。読み書き失敗や破損記録では自動再読み込みを停止し、ページの復旧を促します。

成果物検査はpublic/distの版、必須manifest項目、アイコン・content script・popup・service workerの参照、固定の必須生成ファイル、相対静的JS import先、startupのmanifest由来の版取得を確認し、不整合では非0終了します。ASTによる取得経路検査はChrome内部状態、別フォルダーの読み込み、同じ版番号の古い成果物、ワイルドカード公開範囲の妥当性、実行時改変を証明しません。ビルド識別情報は今回は追加しません。

## バージョンの管理元

JP-F001は開発完了・最終GOです。[開発資料](xit-command-autocomplete.md)に検証結果と制約を記録しています。v1.1.0はcommit・注釈付きタグ・originへのpushまで完了しています。一般配布はJP-F002「タイムゾーン設定・JST対応」の完了後とします。

本実装の設定方針は新規データ初期ON・既存disabled一覧保持です。PoCの自動無効化と手動無効化は同じ記録であるため、一括で無効化IDを除去しません。初期OFFのPoC用マイグレーションは未リリースの作業差分から除去していますが、保存済みのPoCマイグレーションIDやユーザーの選択は保持します。保存キー/形式の追加はありません。

JP版1.2.0は`public/manifest.json`の`version`で管理します。Viteがpublicのmanifestを`dist/manifest.json`へコピーし、Chromeはその値を表示します。起動処理も`chrome.runtime.getManifest().version`をconfigへ渡すので、ゲーム内の既存バージョン表示にも反映されます。

package.jsonの`version: "1"`は本家由来のprivateパッケージのメタデータで、拡張機能のバージョン生成元ではありません。name、repository、packageManager等も本家由来の値を維持しています。JP版情報はREADME-JPとこの文書で区別し、package.json・lockfile・Viteへ新たな同期処理を追加しません。

本家基準は26.11.12 / `036072764035aee273e7265ac2ef048e5883a4ce`です。JP版はSemVerを使用し、表示上の修正はpatch、互換性を保つ機能追加はminor、互換性を破る変更はmajorを目安に判断します。

更新時はmanifest、README-JP、CHANGELOG-JPを同じJPバージョンに揃えます。本家更新時は本家基準とSHAも別に記録します。distを直接編集して版を管理しません。

## 公開ワークフローの扱い

### JP専用CI

2026-11-28、ユーザーが管理画面でフォークの「Workflows aren’t being run on this forked repository」を確認し、CI未実行の原因を確定しました。ユーザーによるActions有効化は完了しています。有効化後の実行成功とは区別します。

ユーザー確認済み設定：Actions/reusable workflowsはすべて許可、完全SHA固定の強制OFF、ログ/成果物保存90日、初回外部コントリビューターは承認必須、既定権限はcontents/packages読取、ActionsによるPR作成・承認OFF。追加の設定変更は行いません。

初回JP CIは[実行46024797458](https://github.com/ReineYumiria/refined-prun-jp/actions/runs/46024797458)で成功。対象SHAは`954dd892b1df4cd04dc3a86864b105616edb7da0`。ユーザー提供の実行結果で68ファイル/867件すべて成功、全体77秒/verify 74秒を確認済みです。初回はv4 Actions内部Node 20非推奨の警告1件があり、プロジェクトのNodeとは区別します。初回の詳細ログ全文は未取得です。更新後の結果は次段落を参照してください。

Phase 6-B完了：更新後の[実行46029840464](https://github.com/ReineYumiria/refined-prun-jp/actions/runs/46029840464)はSuccess。ユーザー提供サマリーでNode v22.16.0、pnpm 11.15.0、Linux/X64、ubuntu24 / 20261122.23.1、SHA `0c545ba211a2421796044121b598d7d2a66cb893`、68/68ファイル・867/867件成功を確認しました。全体82秒/verify79秒。公開Annotations 0件でNode 20非推奨警告は解消、Lint eslint jobはskip・runnerなし。本家Lint動作とRelease/公開ガードを維持し、自動公開・ストア送信はありません。JP-CI001は主要目的達成です。詳細ログ全文は未取得、pull_request/workflow_dispatch経路は未検証としてPhase 6-Eへ引き継ぎます。

`.github/workflows/jp-ci.yml`（JP CI）はmainへのpush、main対象PR、検証専用workflow_dispatchに対応し、JPリポジトリだけで実行します。contents: read、checkout認証情報の保持なし、20分timeout、同じイベント/参照の古い実行をキャンセルします。pull_request_target、独自Secrets、公開/配信処理は使いません。

checkout v7.0.1、setup-node v7.1.0、pnpm/action-setup v6.1.1を公式安定リリースの完全commit SHAで固定し、コメントに版を記載します。3つともaction.ymlはnode24です。Nodeは.nvmrcの22.16.0、pnpmはpackage.jsonの11.15.0を読み、固定値の重複管理を避けます。Ubuntu 24.04上でLFS付きcheckout、git lfs fsck、manifest参照アイコンのPNGシグネチャ/IHDR/寸法検査、frozen install、pnpm test、pnpm buildを実行します。testはvitest runでwatchしません。buildにlint・tsc・check:buildが含まれるため別途重複実行しません。成果物検査はdist側の参照ファイル存在も確認します。PNGの検査は画像の見た目を保証するものではありません。

Lint Checkのeslint jobへJPリポジトリのみ除外する条件を追加しました。ワークフロー記録は残り得ますが、JP CIでlint/型検査を行います。本家および他リポジトリの従来動作、Releaseと本家限定ガードは維持します。Phase 6-B-5でユーザー提供の管理画面からClassic branch protection rules未設定・Rulesets未作成を確認済みです。確認した設定上、mainに既存Lint Checkの必須指定はなく、JP限定skipのための追加設定変更は不要です。リポジトリ設定は変更しません。job skipは実検査成功とは区別します。

互換性の根拠：[checkout](https://github.com/actions/checkout/releases/tag/v7.0.1)・[setup-node](https://github.com/actions/setup-node/releases/tag/v7.1.0)・[pnpm/action-setup](https://github.com/pnpm/action-setup/releases/tag/v6.1.1)の公式Release/README/action.ymlを照合。Node 24 Actionはrunner 2.327.1以上が必要です。checkout v6の認証保存方式変更（RUNNER_TEMP）とコンテナー認証時runner 2.329.0要件は、persist-credentials: false・非コンテナの本CIでは利用しません。v7のunsafe PR制限に該当するpull_request_target/workflow_runは使いません。setup-node v7のESM化・仮NODE_AUTH_TOKEN撤廃はregistry-url未指定の本CIへ変更を要求しません。明示cache: pnpm、node-version-file、packageManager参照、run_install: falseを維持します。pnpm/setupへの移行はせず、自動installも追加しません。SHA更新時は公式リリースと入力・runtimeを再照合します。GitHub-hosted Ubuntuを前提とし、self-hosted runnerは対象外です。

環境/テストサマリーは選択したNode/pnpmの--version、runner OS/arch、ImageOS/ImageVersion、対象SHAのみを記録し、環境変数全体・認証情報は出しません。Vitestは既存default reporterを残しJSON reporterを併用、ファイル数・テスト数・結果をジョブサマリーへ追加します。JSON未生成時は未取得と記載し、成功としません。テスト/buildの失敗を覆す処理はありません。更新Action・サマリー・警告解消は上記更新後CIで確認済み。PR・手動実行経路はPhase 6-Eの未検証事項です。

Phase 6-B-4ローカル検証：68ファイル867件成功（default+JSON reporter）、build/lint/tsc/check:build成功。YAML構文/Action入力・node24定義照合、JP除外条件、PNG検査、実テストJSONからのサマリー生成、Prettier/Git差分チェックも成功。actionlintは利用不可で未実施。ローカルNode 24.16.0/pnpm 11.25.0とCI指定環境は区別します。ビルドは既知のフォント参照2件とPLUGIN_TIMINGS性能診断を出力しましたがexit 0でした。

今後の変更時も対象HEADのJP CIと各検査結果を確認します。PRイベント・外部PRの承認・手動実行はPhase 6-Eで承認後に検証します。実行記録なし・待機・失敗は成功と扱いません。

Phase 6-B-2のローカル検証：68ファイル867テスト、pnpm build（lint/tsc/check:build含む）、YAML構文/構造検査、Prettier、実アイコンのPNG/寸法検査、Git差分チェックに成功。actionlintは環境にないため未実施です。WindowsのNode 24.16.0/pnpm 11.25.0での結果であり、CI指定のNode 22.16.0/pnpm 11.15.0・Ubuntu上の実行は当時未確認でしたが、上記リモートCIで成功を確認済みです。

`.github/workflows/release.yml`は本家向けの手動実行ワークフローです。本家のdaily-version生成、CHANGELOG書換え、commit・タグ・push、GitHub Release作成、Chrome/Firefoxへの送信処理が含まれます。

JP版ではbuild jobに`github.repository == 'refined-prun/refined-prun'`のガードを追加しています。フォークで手動起動してもbuildはスキップされ、依存するストア送信jobも実行されません。通常のpushやタグ作成では、このワークフロー自体が起動する構成ではありません。

Lint Checkのmainへのpush/pull_requestトリガーは維持し、JPリポジトリのeslint jobだけをskipします。抑制後も上記リモート実行でjob skip・runner割当なしを確認済みです。公開処理は含みません。

本家のReleaseには「draft」と書いたコメントがありますが、実コマンドに`--draft`はありません。コメントだけを信頼して起動しないでください。JP版向けの公開自動化は追加していません。

upstream取り込み時に新規jobや条件変更がないか確認し、フォーク側の実行防止を維持します。リポジトリ設定・認証情報・公開環境の変更はこの作業に含みません。

## 初回commit構成案（v1.0.0準備時の記録）

以下は初版準備時の構成案です。初版はすでに`f3ed9867be1a081238c2150afb416efab5bb49b7`と`jp-v1.0.0`で確定しています。現在の未リリース変更の収録一覧や次版タグ案として、そのまま再利用しないでください。

実行前にレーネの承認を受けます。`git add`、commit、push、タグ、GitHub Releaseは別途許可されるまで行いません。

既存の129ファイルには未追跡36ファイルが含まれます。翻訳基盤、ja辞書、表示アダプター、テストはすべて収録対象です。`git diff`だけでなく`git ls-files --others --exclude-standard`でも確認してください。

推奨は以下の3commitです。

1. `fix(act): handle empty CX warehouse options in Quickstart`
   - Quickstartの候補0件/遅延読み込み対応だけを本家由来の不具合修正として分離します。
   - 同じVueファイルの翻訳差分と混在するため、承認後にhunk単位で慎重に分けます。現在のローカライズ用モックに依存する最終テストを、基盤なしで先行commitしてはいけません。単独動作する回帰テストをこのcommitに含めるか、分離できるまで保留します。
2. `feat(i18n): add Japanese localization for Refined PrUn JP`
   - 表示名、ローカライズ基盤、対象画面、Sidebar、検索、関連テストを収録します。
3. `chore(release): prepare Refined PrUn JP v1.0.0`
   - manifestの1.0.0、README案内/README-JP、CHANGELOG-JP、docs/jp、公開ガードを収録します。

各commitを単独でビルド/テスト可能に切り分けるのが難しい場合は、無理なファイル書換えをせず、初版を1commitにまとめる案もあります。

```text
feat: release Refined PrUn JP v1.0.0

Based on upstream 26.11.12 (036072764035aee273e7265ac2ef048e5883a4ce).
Add Japanese UI localization, sidebar tooltips, and bilingual feature search.
Fix the inherited Quickstart crash with empty CX warehouse options.
Document local installation, backups, upstream updates, and release safeguards.
```

どちらの案でもQuickstartを独立した既存不具合修正として履歴/本文に明示します。最終構成は承認時に確定します。

## 収録と最終確認

- 必須実装、辞書、テスト、public manifest、JP版ドキュメント、公開ガードを対象にします。
- `.tmp`、`dist`、`node_modules`、環境ファイル、秘密情報、個人/ゲーム実データは収録しません。バックアップJSONも含めません。
- LICENSE、本家CHANGELOG、既存著作権、第三者通知を保持します。
- `pnpm install --frozen-lockfile`、`pnpm build`、`pnpm test`と差分確認を行います。インデックスに収録する段階では`git diff --cached`も全体確認します。
- distの名称/1.2.0、同じ拡張IDと設定へのアクセスをChromeで確認します。表示名/版のみの変更ではID生成元や保存キーを変更しません。
- XIT WHATSNEWは本家の履歴との比較を維持します。JP版の正しい変更履歴はCHANGELOG-JPを参照します。

承認後のpush先は`origin`の`main`、すなわち`https://github.com/ReineYumiria/refined-prun-jp.git`を提案します。HEADと差分を再確認し、upstreamへpushしません。強制pushは提案しません。

## v1.1.0のcommit・タグ案

1. `feat: add XIT command autocomplete`
   - 入力補完8ファイル、説明解決2ファイル、既存登録・翻訳・CMDS・Sidebar・関連テストと開発資料を収録します。
2. `chore: prepare Refined PrUn JP v1.1.0`
   - public/manifest.jsonの版更新、JP版ドキュメントの版・検証結果・完了状態の確定を収録します。

同じドキュメント内の機能説明と版確定部分は、承認後にhunk単位で区分します。各commitの単独ビルド・テストを確認し、分割のために既存実装を捨てません。今回はステージ操作も行いません。
最終commitへ注釈付きタグ`jp-v1.1.0`（メッセージ`Refined PrUn JP v1.1.0`）を作成する案です。承認後にorigin/mainと当該タグをoriginへ送信し、upstreamには送信しません。force push、GitHub Release、ストア公開は行いません。既存のjp-v1.0.0は維持します。

## ビルド警告

Font Awesomeの2つのwoff2はpublic/assetsからdist/assetsへコピーされ、CSS中の相対URLは実行時解決されます。Viteの参照解決警告だけではフォント欠落を意味しません。更新時はファイルと実際の読み込み先を確認します。
ESLintPoorConcurrencyWarningは`eslint --concurrency auto`の並列処理オーバーヘッドに関する性能通知です。lint失敗や検査省略を示すものではありません。依存関係や並列設定をこの版で変更しません。

最終ビルドではRolldownの`PLUGIN_TIMINGS`も出力されました。プラグインフックの処理時間を示す性能診断で、ビルドはexit 0でした。フォント2件・ESLint性能通知と区別して記録し、この版では最適化のための設定変更を行いません。

## v1.1.1の検証結果と収録案

2026-11-27、ユーザーによる通常環境の実機回帰検証は問題なし。隔離した一時プロファイルのヘッドレスChromeでローカルハーネス8シナリオ成功。実装ソースの更新監視・通知・翻訳を使い、location.reload()による実ナビゲーションとsessionStorageの維持を確認しました。
正常更新は再読み込み1回後に一致・記録解除。同一ペアは1回、異なるペアは3回、交互ペアも履歴で停止。公式CSSなしで日英通知・閉じる・通知外要素のヒット判定を確認しました。ストレージ不可/保存失敗はストレージ取得口への失敗注入、破損はハーネス専用記録で確認しました。
これはChrome拡張の実更新配信・通常ゲームDOM・手動のポインター操作・ブラウザ設定による実ストレージ拒否の検証ではありません。通常環境を意図的に不整合にしていません。

推奨commitは`fix: prevent repeated reloads on extension version mismatch`（実装・辞書・テスト・成果物検査・package scripts・保守資料）と`chore: prepare Refined PrUn JP v1.1.1`（manifest・版と検証結果の確定）。共通文書は承認後にhunkで区分し、各段階のビルドとテストを確認します。最終commitへの注釈付きタグ案は`jp-v1.1.1`。承認後に指定の2commitと注釈付きタグを作成し、originへ送信する手順です。

最終自動検証：57ファイル632テスト成功。pnpm build（ESLint・TypeScript・Vite・成果物検査を含む）とpnpm check:build単独が成功。public/distはともにRefined PrUn JP / 1.1.1。警告は既存のフォント参照2件。1.1.1成果物での通常Chrome最終確認も問題なく完了し、commit・タグ・pushはユーザー承認済みです。
