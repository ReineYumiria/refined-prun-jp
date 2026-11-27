# upstream追従手順

現在の取り込み基準は本家 **26.11.12**、コミット`036072764035aee273e7265ac2ef048e5883a4ce`です。今回の正式確定対象JP版は**1.2.0**、開発基準タグは**jp-v1.1.1**です。以下は将来の作業手順であり、この文書の作成時にはfetch・取り込み・commit・pushを行っていません。

## リモートと開始条件

- `origin`: `https://github.com/ReineYumiria/refined-prun-jp.git`。JP版の共有先。
- `upstream`: `https://github.com/refined-prun/refined-prun.git`。本家の更新取得元。push先にはしません。

取り込みはレーネの承認後に行います。現在の未コミット作業を先に承認済みcommitとして保存するか、別の作業環境へ隔離し、開始状態を記録してください。未追跡ファイルを含む既存変更を破棄してはいけません。

```powershell
git status --short
git branch --show-current
git rev-parse HEAD
git remote -v
git fetch upstream
git log --oneline --decorate -n 20 upstream/main
git tag --list
```

`fetch`はリモート追跡参照を更新しますが、作業ツリーへ本家コードを取り込みません。タグ一覧だけで本家/JPの番号を判断せず、本家CHANGELOGとコミットを照合します。

## 調査と取り込み

PowerShell例です。`$candidate`は調査後に選んだ本家コミットへ置き換えます。未確定のupstream/mainをそのまま採用せず、対象SHAを記録してください。

```powershell
$previousBase = '036072764035aee273e7265ac2ef048e5883a4ce'
$candidate = '<確認した本家コミットSHA>'
git log --oneline "$previousBase..$candidate"
git diff --stat $previousBase $candidate
git diff $previousBase $candidate -- CHANGELOG.md package.json pnpm-lock.yaml .nvmrc vite.config.mts .github
git diff $previousBase HEAD -- src public/manifest.json
```

1. 本家の機能・API・公式UI・依存関係・ライセンスの変更を調査します。依存追加/更新やグローバル環境変更は別途確認します。
2. 日本語化箇所と本家差分を照合し、衝突しやすいVue template、英語原文マップ、機能ID、ACT共通フォーム、Sidebar、PRODのDOM監視を確認します。
3. 作業ツリーがクリーンであることを確認し、`codex/upstream-<本家バージョン>`ブランチを作成します。
4. 承認済みの対象を`git merge --no-commit --no-ff $candidate`で取り込み、commit前に差分をレビューします。競合は日本語化だけを機械的に優先せず、双方の変更内容を確認して解決します。
5. 公式Lに追加された日本語、独自辞書・キー・補間引数・英語フォールバックを確認します。未使用キーは動的参照を調べてから整理します。
6. 本家に同等の修正があればJP独自差分を再評価します。特にQuickstartの候補0件対応を二重実装せず、既存テストで同じ条件を確認します。
7. 保存キー・形式・内部値・コマンド・ticker・計算が意図せず変わらないか確認します。

`merge --no-commit`でも作業ツリー/インデックスは変更されます。この手順は将来の取り込み承認後だけ実行してください。自動的な競合破棄や強制resetは行いません。

## 検証と反映

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm test
git diff --check
git diff --cached --check
git status --short
```

本家がlockfileを変更している場合は内容をレビューしてからそのlockfileでインストールします。失敗を回避するために依存を無断更新しません。

日本語/英語、BASIC/FULL、主要画面、Sidebar、PROD再描画/ETA、ACTフォーム、検索、バックアップ互換性を確認します。未翻訳の英語フォールバックも確認してください。検証目的の実取引・修繕・アクション・初期化は行いません。

公開ガードは取り込み時に必ず再確認します。本家がjob名やトリガーを変えた場合、ガードが外れたままmainへ反映してはいけません。

JP-F001の入力補完は非公開React構造と2つの候補用関数に依存します。公式クライアント更新も検証契機とし、[接続条件と切り分け手順](xit-command-autocomplete.md)を確認してください。候補の出現だけでなく、公式検索・クリック/キー・複数バッファ・無効化後の復帰を確認します。失敗時に新たな内部関数へ接続を広げず、補完をOFFにしてページを再読み込みし、公式UIと手入力の正常性を先に確認します。

検証後、取り込み結果と競合解決を提示し、承認後にcommit・mainへの反映・originへのpushを行います。upstreamへpushしません。JP版をSemVerで更新し、README-JPの本家バージョン/基準SHA、CHANGELOG-JPとこの文書の取り込み基準を同期します。本家番号をJP版のmanifestへ転記しません。

タグ・GitHub Release・ストア公開は別操作として承認を受けます。本家ReleaseワークフローをJP版の配布に転用しないでください。
