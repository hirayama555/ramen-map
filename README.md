# ラーメン屋 MAP

あなたの周辺のラーメン屋を発見するための Web アプリケーションです。

## 機能

- 📍 現在位置の自動取得
- 🗺️ Google Maps 上でのラーメン屋表示
- 🔍 距離・評価・営業時間でのフィルタリング
- 📱 モバイルファーストのレスポンシブデザイン
- 🎯 地図上での店舗詳細情報表示

## セットアップ

### 1. 必要なファイル

- `index.html` - メインの HTML ファイル
- `styles.css` - スタイルシート
- `script.js` - JavaScript ロジック

### 2. Google Maps API キー

Google Maps API キーが必要です。以下の手順で取得してください：

1. [Google Cloud Console](https://console.cloud.google.com/)にアクセス
2. プロジェクトを作成または選択
3. Maps JavaScript API を有効化
4. API キーを作成
5. `index.html`の以下の行で API キーを設定：

```html
<script src="https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&libraries=places,marker"></script>
```

### 3. デプロイ

#### GitHub Pages

1. リポジトリを作成
2. ファイルをアップロード
3. Settings > Pages で GitHub Pages を有効化

#### Netlify

1. [Netlify](https://netlify.com/)にアクセス
2. ファイルをドラッグ&ドロップでアップロード

#### Vercel

1. [Vercel](https://vercel.com/)にアクセス
2. GitHub リポジトリと連携

## 技術仕様

- HTML5
- CSS3
- JavaScript ES6+
- Google Maps JavaScript API
- Geolocation API

## ブラウザ対応

- Chrome (推奨)
- Firefox
- Safari
- Edge

## 注意事項

- HTTPS 環境での動作を推奨
- 位置情報の取得にはユーザーの許可が必要
- Google Maps API の利用制限に注意

## ライセンス

MIT License
