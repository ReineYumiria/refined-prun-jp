# JP版バージョン・リリース準備

## バージョンの管理元

JP版1.0.0は`public/manifest.json`の`version`で管理します。Viteがpublicのmanifestを`dist/manifest.json`へコピーし、Chromeはその値を表示します。起動処理も`chrome.runtime.getManifest().version`をconfigへ渡すので、ゲーム内の既存バージョン表示にも反映されます。

package.jsonの`version: "1"`は本家由来のprivateパッケージのメタデータで、拡張機能のバージョン生成元ではありません。name、repository、packageManager等も本家由来の値を維持しています。JP版情報はREADME-JPとこの文書で区別し、package.json・lockfile・Viteへ新たな同期処理を追加しません。

本家基準は26.11.12 / `036072764035aee273e7265ac2ef048e5883a4ce`です。JP版はSemVerを使用し、表示上の修正はpatch、互換性を保つ機能追加はminor、互換性を破る変更はmajorを目安に判断します。

更新時はmanifest、README-JP、CHANGELOG-JPを同じJPバージョンに揃えます。本家更新時は本家基準とSHAも別に記録します。distを直接編集して版を管理しません。

## 公開ワークフローの扱い

`.github/workflows/release.yml`は本家向けの手動実行ワークフローです。本家のdaily-version生成、CHANGELOG書換え、commit・タグ・push、GitHub Release作成、Chrome/Firefoxへの送信処理が含まれます。

JP版ではbuild jobに`github.repository == 'refined-prun/refined-prun'`のガードを追加しています。フォークで手動起動してもbuildはスキップされ、依存するストア送信jobも実行されません。通常のpushやタグ作成では、このワークフロー自体が起動する構成ではありません。

Lint Checkは従来どおりmainへのpushとpull_requestで実行されます。公開処理は含みません。ワークフローを実際に起動して検証したわけではなく、トリガー・条件・依存関係をコードで確認しています。

本家のReleaseには「draft」と書いたコメントがありますが、実コマンドに`--draft`はありません。コメントだけを信頼して起動しないでください。JP版向けの公開自動化は追加していません。

upstream取り込み時に新規jobや条件変更がないか確認し、フォーク側の実行防止を維持します。リポジトリ設定・認証情報・公開環境の変更はこの作業に含みません。

## 初回commit構成案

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
- distの名称/1.0.0、同じ拡張IDと設定へのアクセスをChromeで確認します。表示名/版のみの変更ではID生成元や保存キーを変更しません。
- XIT WHATSNEWは本家の履歴との比較を維持します。JP版の正しい変更履歴はCHANGELOG-JPを参照します。

承認後のpush先は`origin`の`main`、すなわち`https://github.com/ReineYumiria/refined-prun-jp.git`を提案します。HEADと差分を再確認し、upstreamへpushしません。強制pushは提案しません。

版の対象commitが確定した後、注釈付きタグ`jp-v1.0.0`（メッセージ`Refined PrUn JP v1.0.0`）を提案します。本家タグと区別します。タグ作成/送信は承認後です。GitHub Releaseとストア公開はこの準備作業では実施しません。
