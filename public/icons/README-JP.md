# JP版アイコン

`icon-jp16.png`、`icon-jp32.png`、`icon-jp48.png`、`icon-jp128.png`は、同じフォルダーの本家アイコンに白い太字の「JP」を重ねた派生画像です。元の`icon16.png`、`icon32.png`、`icon48.png`、`icon128.png`は変更せず保持しています。

元画像は本家[Refined PrUn](https://github.com/refined-prun/refined-prun)の素材です。このリポジトリ内でアイコン個別の別ライセンス表示は確認されていません。リポジトリの[MIT License](../../LICENSE)と既存著作権表示を維持します。

JP文字の作成には組み込みimage_genを使用しました。生成結果から白い文字部分を取り出し、各サイズの元画像へ重ねています。文字以外の配色と元画像のalphaを保持し、各サイズの透明領域・輪郭を変えないようにしています。

生成指示: 元の青い多面体の形状・配色・透明背景を維持し、中央の明るい面に大きな白い太字ゴシック体の「JP」を配置。16pxでも読みやすく、縁取り・影・装飾・追加記号は付けない。

manifestの`icons`と`action.default_icon`はJP版画像を参照します。画像の差し替えによる内部識別子・保存キーの変更はありません。

PNGは既存の`.gitattributes`に従ってGit LFSの対象になります。将来commit/pushする際は新規4画像のLFSオブジェクトも収録・送信し、別環境ではGit LFSで実画像を取得してください。LFSポインターのテキストを画像としてビルドしないよう注意してください。
