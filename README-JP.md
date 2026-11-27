# Refined PrUn JP

[Refined PrUn](https://github.com/refined-prun/refined-prun) の日本語対応フォークです。Prosperous Universeの公式日本語UIと共存し、拡張機能の操作・設定を日本語で理解しやすくすることを目的としています。

本家の既存機能・設計を尊重し、日本語対応に必要な差分を中心に管理します。便利な拡張機能を開発・保守している本家の開発者・貢献者の皆さまに感謝します。

本フォークはProsperous Universeの公式プロジェクトではありません。本家Refined PrUnの公式配布版とも別のプロジェクトです。

## 初版情報

| 項目 | 内容 |
| --- | --- |
| JP版バージョン | 1.0.0 |
| 本家ベースバージョン | 26.11.12 |
| ベースコミット | `036072764035aee273e7265ac2ef048e5883a4ce` |
| 開発開始日 | 2026年11月27日 |
| 開発担当 | レーネ・リーゼ（ChatGPT / Codex） |
| リポジトリ | [ReineYumiria/refined-prun-jp](https://github.com/ReineYumiria/refined-prun-jp) |
| 対象ブラウザ | Google Chrome |
| ライセンス | MIT License |

JP版の`1.0.0`と、本家の`26.11.12`は別のバージョン体系です。本家の更新番号からJP版の更新番号を生成しません。

## 日本語対応範囲

- 左サイドバーのツールチップ
- XIT BURN
- PROD / XIT PRODの拡張表示
- XIT CONTS / CONTC
- XIT FIN / FINBS / FINPR / FINCH
- XIT ACTと関連するフォーム・実行ログ
- XIT REP / PLS
- XIT SET / HELP関連UI
- 機能一覧の151機能の日本語名・説明、機能ID併記
- 日本語・英語・機能ID・コマンドによる機能検索
- BS / XIT BSの拡張表示

完全日本語化を保証するものではありません。プレイ時の理解しやすさを優先し、一部のコマンド・専門用語・CONTSの契約条件詳細などは意図的に英語表示を維持しています。公式UI全体や外部サイト・本家ドキュメントの全面翻訳は対象にしていません。

ゲームの日本語設定に連動します。日本語以外では英語表示を基本とし、独自辞書に未登録の文言は英語原文へフォールバックします。言語を切り替えた場合はゲームページを再読み込みしてください。

## Chromeへの導入

1. 下記の手順でビルドします。
2. 本家Web Store版など、別のRefined PrUnを無効にします。同時に有効にすると、スクリプト注入やUIの変更が競合する可能性があります。
3. Chromeで`chrome://extensions`を開き、デベロッパーモードを有効にします。
4. 「パッケージ化されていない拡張機能を読み込む」から、このリポジトリの`dist`フォルダーを選びます。
5. 拡張機能名が「Refined PrUn JP」、バージョンが「1.0.0」であることを確認します。
6. Prosperous Universeのゲームページを再読み込みします。

現在の開発環境では読み込み先は`F:\00_AI\40_GameDevelopment\refined-prun-jp\dist`です。別の場所へ配置した場合は、その場所の`dist`を選んでください。

更新時は同じ読み込み先で再ビルドし、Chromeの拡張機能カードで再読み込み後、ゲームページも再読み込みします。`dist`内を直接編集しても再ビルドで上書きされます。

## 開発環境・ビルド・テスト

動作確認済み環境はWindows、Node.js **24.16.0**、pnpm **11.25.0**、Git **2.53.0.windows.2**です。

本家由来の`.nvmrc`は22.16.0、package.jsonのNode要件は`>=22.16.0`、packageManagerは`pnpm@11.15.0`です。ただし実際の依存関係にもNode要件があります（Viteは`^20.19.0 || >=22.12.0`など）。本フォークでは上記の確認済み環境を使用しました。packageManagerに従うツールは11.15.0を選択する場合があります。指定と確認済みバージョンは区別してください。

既存の他プロジェクトへ影響するグローバル環境の変更は避け、使用するNode/pnpmを事前に確認してください。依存関係やlockfileを更新する必要はありません。

リポジトリのルートで実行します。

```powershell
node --version
pnpm --version
git --version
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

`pnpm build`は`dist`を再生成し、ESLint・TypeScript検査・Viteビルドを実行します。`pnpm test`は自動テストを実行します。初版準備時点では49ファイル・491テストが成功しています。

`--frozen-lockfile`で失敗した場合は環境・エラーを調査し、lockfileを安易に再生成しないでください。ビルドにはFont Awesomeのフォント参照について実行時解決の警告が出る場合があります。

## 設定データのバックアップ

更新・切り替え・再導入前に、XIT SETのユーザーデータのエクスポート機能でバックアップしてください。バックアップには設定やゲームに関連する情報が含まれるため、公開リポジトリへ追加しないでください。

主な保存先は拡張機能ごとの`chrome.storage.local`で、保存キーは既存の`rp-user-data`を維持しています。ゲーム側のWeb Storageを使用するバックアップ処理もあります。これらを移行保証やバックアップの代用として扱わないでください。

本家Web Store版とローカル版では拡張機能IDが異なるため、設定が自動共有されるとは限りません。ローカル拡張の読み込み先変更や再インストールでも保存領域へのアクセスが変わる可能性があります。同じフォルダーの拡張を再読み込みする運用を基本にし、削除・ストレージ消去を避けてください。

表示名・バージョン変更では内部識別子や保存形式を変更していません。インポートは現在の設定を書き換える操作なので、対象とバックアップを確認してから行ってください。

## 既知の制約

- 本家由来のPRODCOのETA計算に、空きスロットがある場合に所要時間を絶対時刻として扱う不具合があります。初版では修正していません（JP-B001）。
- ACT QuickstartのCX倉庫候補0件時の描画不具合は、本家由来の独立した不具合として修正しています。
- XIT WHATSNEWは本家の変更履歴・更新比較を引き続き使用します。JP版1.0.0と本家の番号が異なるため、更新案内や現在版の強調表示が一致しない場合があります。JP版の履歴は[CHANGELOG-JP.md](CHANGELOG-JP.md)を参照してください。
- ゲーム内の一部の不具合報告リンクは本家を指します。JP版固有の問題は[本フォークのIssues](https://github.com/ReineYumiria/refined-prun-jp/issues)へ報告してください。
- FirefoxやChrome Web StoreでのJP版配布は、この初版の対象外です。
- 通常プレイで必要と感じた訳語や翻訳漏れを随時改善する方針で、完全翻訳を目的とした一括追加は行いません。

主要画面の表示確認・最終実機検証はユーザーにより完了し、問題の報告はありません。すべてのゲーム状態・将来の公式UI変更に対する互換性を保証するものではありません。

## 保守・クレジット

- [JP版変更履歴](CHANGELOG-JP.md)
- [upstream追従手順](docs/jp/upstream.md)
- [開発バックログ](docs/jp/backlog.md)
- [バージョン・リリース準備](docs/jp/release.md)
- [本家README](README.md) / [本家CHANGELOG](CHANGELOG.md) / [開発ドキュメント](docs/README.md)

本家のREADME・CHANGELOG・著作権表示を保持しています。ソースは[MIT License](LICENSE)に従います。既存の著作権者はYarek Tyshchenko、Samuel Burnes、Andrei Andreevです。依存ライブラリや同梱アセットの第三者ライセンス・通知も保持してください。
