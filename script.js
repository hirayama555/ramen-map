// ラーメン屋MAP メインスクリプト
class RamenMap {
  constructor() {
    this.currentPosition = null;
    this.ramenShops = [];
    this.map = null;
    this.markers = [];
    this.isInitialized = false;
    this.searchTimeout = null;
    this.init();
  }

  init() {
    this.bindEvents();
    this.loadSampleData();

    // 初期化時にマップを表示（現在位置がなくても）
    setTimeout(() => {
      this.updateMap();
    }, 500);
  }

  bindEvents() {
    // 位置情報取得ボタン
    document.getElementById("getLocationBtn").addEventListener("click", () => {
      this.getCurrentLocation();
    });

    // フィルターリセットボタン
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      this.resetFilters();
    });

    // タブ切り替え
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.switchTab(e.target.dataset.tab);
      });
    });

    // フィルター変更時の自動検索
    document.getElementById("distanceFilter").addEventListener("change", () => {
      if (this.currentPosition && this.isInitialized) {
        this.searchRamenShops();
      }
    });

    document.getElementById("minRatingFilter").addEventListener("change", () => {
      if (this.currentPosition && this.isInitialized) {
        this.searchRamenShops();
      }
    });

    document.getElementById("hoursFilter").addEventListener("change", () => {
      if (this.currentPosition && this.isInitialized) {
        this.searchRamenShops();
      }
    });
  }

  // 現在位置を取得
  getCurrentLocation() {
    const locationInfo = document.getElementById("locationInfo");
    const getLocationBtn = document.getElementById("getLocationBtn");

    if (!navigator.geolocation) {
      this.showError("お使いのブラウザは位置情報をサポートしていません。");
      return;
    }

    // ボタンをローディング状態に
    getLocationBtn.innerHTML = '<span class="loading"></span> 位置情報取得中...';
    getLocationBtn.disabled = true;

    // 位置情報のオプションを調整（より高精度で取得）
    const options = {
      enableHighAccuracy: true, // 高精度モード
      timeout: 30000, // タイムアウトを30秒に延長
      maximumAge: 0, // キャッシュされた位置情報は使用しない
    };

    console.log("位置情報取得開始...");
    console.log("オプション:", options);

    // 高精度な位置情報を複数回試行
    this.tryGetHighAccuracyLocation(options, 0);
  }

  // 高精度な位置情報を複数回試行
  tryGetHighAccuracyLocation(options, attemptCount) {
    const maxAttempts = 3;
    const getLocationBtn = document.getElementById("getLocationBtn");

    console.log(`位置情報取得試行 ${attemptCount + 1}/${maxAttempts}`);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log("位置情報取得成功:", position);
        console.log("座標:", {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy + "m",
          altitude: position.coords.altitude,
          heading: position.coords.heading,
          speed: position.coords.speed,
        });

        this.currentPosition = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        // 精度情報を保存
        this.lastAccuracy = position.coords.accuracy;

        // 精度チェックと改善提案
        this.handlePositionAccuracy(position);

        this.updateLocationInfo();
        this.updateMap();

        // ボタンを元に戻す
        getLocationBtn.innerHTML = "現在位置を取得";
        getLocationBtn.disabled = false;
      },
      (error) => {
        console.error("位置情報取得エラー:", error);
        console.error("エラーコード:", error.code);
        console.error("エラーメッセージ:", error.message);

        // 再試行の判定
        if (attemptCount < maxAttempts - 1 && error.code !== error.PERMISSION_DENIED) {
          console.log(`${error.code === error.TIMEOUT ? "タイムアウト" : "エラー"}のため再試行します...`);
          setTimeout(() => {
            this.tryGetHighAccuracyLocation(options, attemptCount + 1);
          }, 2000); // 2秒後に再試行
          return;
        }

        // 最終的なエラーハンドリング
        this.handleLocationError(error);

        // ボタンを元に戻す
        getLocationBtn.innerHTML = "現在位置を取得";
        getLocationBtn.disabled = false;
      },
      options
    );
  }

  // 位置情報の精度をチェックして改善提案
  handlePositionAccuracy(position) {
    const accuracy = position.coords.accuracy;

    if (accuracy > 1000) {
      this.showError(`位置情報の精度が非常に低いです（${(accuracy / 1000).toFixed(1)}km）。屋外でGPSを有効にしてください。`);
    } else if (accuracy > 500) {
      this.showError(`位置情報の精度が低いです（${accuracy.toFixed(1)}m）。屋外でGPSを有効にしてください。`);
    } else if (accuracy > 100) {
      this.showMessage(`位置情報の精度が中程度です（${accuracy.toFixed(1)}m）。より正確な位置を取得するには屋外でGPSを有効にしてください。`, "warning");
    } else if (accuracy > 50) {
      this.showMessage(`位置情報を取得しました！精度: ${accuracy.toFixed(1)}m（良好）`, "success");
    } else {
      this.showSuccess(`位置情報を取得しました！精度: ${accuracy.toFixed(1)}m（優秀）`);
    }
  }

  // 位置情報エラーの処理
  handleLocationError(error) {
    let errorMessage = "位置情報の取得に失敗しました。";

    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMessage = "位置情報の使用が許可されていません。ブラウザの設定で位置情報を許可してください。";
        break;
      case error.POSITION_UNAVAILABLE:
        errorMessage = "位置情報が利用できません。GPSやネットワーク接続を確認してください。";
        break;
      case error.TIMEOUT:
        errorMessage = "位置情報の取得がタイムアウトしました。時間をかけて再試行してください。";
        break;
      default:
        errorMessage = `位置情報の取得に失敗しました。エラーコード: ${error.code}`;
    }

    this.showError(errorMessage);
  }

  // 位置情報を表示
  updateLocationInfo() {
    const locationInfo = document.getElementById("locationInfo");
    if (this.currentPosition) {
      // 大宮区宮町4丁目周辺の座標（参考）
      const omiyaReference = {
        lat: 35.9064,
        lng: 139.6289,
        name: "大宮区宮町4丁目周辺",
      };

      // 現在位置と大宮区宮町4丁目の距離を計算
      const distanceToOmiya = this.calculateDistance(this.currentPosition.lat, this.currentPosition.lng, omiyaReference.lat, omiyaReference.lng);

      // 精度向上のためのヒント
      let accuracyHint = "";
      if (this.lastAccuracy && this.lastAccuracy > 1000) {
        accuracyHint = `
          <hr style="margin: 8px 0; border: none; border-top: 1px solid #ddd;">
          <div style="color: #e74c3c; font-size: 12px;">
            <strong>💡 精度向上のヒント:</strong><br>
            • 屋外でGPSを有効にする<br>
            • Wi-Fiを有効にする<br>
            • 建物の窓際で試す<br>
            • 数分待ってから再試行
          </div>
        `;
      }

      locationInfo.innerHTML = `
        <strong>📍 現在位置</strong><br>
        <strong>緯度:</strong> ${this.currentPosition.lat.toFixed(6)}<br>
        <strong>経度:</strong> ${this.currentPosition.lng.toFixed(6)}<br>
        <hr style="margin: 8px 0; border: none; border-top: 1px solid #ddd;">
        <strong>参考:</strong> ${omiyaReference.name}<br>
        <strong>距離:</strong> ${distanceToOmiya.toFixed(1)}km
        ${accuracyHint}
      `;
    }
  }

  // Google Mapsを初期化・更新
  updateMap() {
    console.log("updateMap 開始");

    // マップ要素の詳細な確認
    console.log("document.getElementById('map'):", document.getElementById("map"));
    console.log("document.querySelector('#map'):", document.querySelector("#map"));
    console.log("document.querySelector('.map-container'):", document.querySelector(".map-container"));

    // すべての要素を確認
    const allElements = document.querySelectorAll("*");
    const mapElements = Array.from(allElements).filter((el) => el.id === "map" || el.className.includes("map"));
    console.log("map関連の要素:", mapElements);

    const mapElement = document.getElementById("map");
    console.log("mapElement:", mapElement);

    if (!mapElement) {
      console.error("マップ要素が見つかりません");
      return;
    }

    // マップ要素のスタイルを確認
    const computedStyle = window.getComputedStyle(mapElement);
    console.log("マップ要素のスタイル:", {
      display: computedStyle.display,
      visibility: computedStyle.visibility,
      height: computedStyle.height,
      width: computedStyle.width,
      position: computedStyle.position,
      zIndex: computedStyle.zIndex,
    });

    // マップ要素のサイズを明示的に設定
    mapElement.style.width = "100%";
    mapElement.style.height = "400px";
    mapElement.style.minHeight = "400px";
    console.log("マップ要素のサイズを設定完了");

    // 地図の中心座標（現在位置がない場合はデフォルト位置を使用）
    let center;
    if (this.currentPosition) {
      center = {
        lat: this.currentPosition.lat,
        lng: this.currentPosition.lng,
      };
      console.log("現在位置を中心に設定:", center);
    } else {
      // デフォルト位置（東京駅周辺）
      center = {
        lat: 35.6812,
        lng: 139.7671,
      };
      console.log("デフォルト位置を中心に設定:", center);
    }

    // 地図のオプション
    const mapOptions = {
      zoom: 15,
      center: center,
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      styles: this.getMapStyles(),
    };
    console.log("マップオプション:", mapOptions);

    try {
      // 地図を作成
      console.log("Google Maps インスタンスを作成中...");

      // Google Maps APIが利用可能か再確認
      if (typeof google === "undefined" || !google.maps || !google.maps.Map) {
        throw new Error("Google Maps API が利用できません");
      }

      this.map = new google.maps.Map(mapElement, mapOptions);
      console.log("Google Maps インスタンス作成完了:", this.map);

      // マップの読み込み完了を待つ（複数のイベントで確実に実行）
      let initializationComplete = false;

      const completeInitialization = () => {
        if (initializationComplete) return;
        initializationComplete = true;

        console.log("マップの読み込み完了");

        // マップ要素の子要素を強制的に表示
        const mapElement = document.getElementById("map");
        if (mapElement && mapElement.children.length > 0) {
          Array.from(mapElement.children).forEach((child) => {
            child.style.width = "100%";
            child.style.height = "100%";
            child.style.position = "absolute";
            child.style.top = "0";
            child.style.left = "0";
            child.style.zIndex = "1";

            // さらに強制的にスタイルを設定
            child.style.display = "block";
            child.style.visibility = "visible";
            child.style.opacity = "1";
          });
          console.log("マップ子要素のスタイルを強制設定完了");

          // マップ要素自体のスタイルも確認
          mapElement.style.overflow = "visible";
          mapElement.style.zIndex = "1";
        }

        // 現在位置がある場合のみ現在位置のマーカーを追加
        if (this.currentPosition) {
          this.addCurrentLocationMarker(center);
        }

        // 既存のラーメン屋マーカーをクリア
        this.clearMarkers();

        // ラーメン屋のマーカーを追加
        this.addRamenShopMarkers();

        // 地図の移動・ズーム変更時の自動検索を追加
        this.map.addListener("bounds_changed", () => {
          if (this.currentPosition && this.isInitialized) {
            this.debounceSearch();
          }
        });

        // 初期化完了フラグを設定
        this.isInitialized = true;
        console.log("マップ初期化完了");

        // マップの強制リサイズ
        setTimeout(() => {
          if (this.map) {
            google.maps.event.trigger(this.map, "resize");
            console.log("マップリサイズ完了");
          }
        }, 100);

        // 初回の自動検索
        this.searchRamenShops();
      };

      // 複数のイベントで初期化を実行
      google.maps.event.addListenerOnce(this.map, "idle", completeInitialization);
      google.maps.event.addListenerOnce(this.map, "tilesloaded", completeInitialization);

      // フォールバック：一定時間後に強制実行
      setTimeout(completeInitialization, 2000);

      // 追加のフォールバック：マップの強制再描画
      setTimeout(() => {
        if (this.map && !initializationComplete) {
          console.log("フォールバック：マップの強制再描画を実行");
          try {
            // マップを強制的に再描画
            google.maps.event.trigger(this.map, "resize");

            // マップの中心を再設定
            this.map.setCenter(center);
            this.map.setZoom(15);

            // 再度初期化を実行
            completeInitialization();
          } catch (error) {
            console.error("フォールバック実行エラー:", error);
          }
        }
      }, 3000);
    } catch (error) {
      console.error("マップ初期化エラー:", error);
    }
  }

  // 地図のスタイルを設定
  getMapStyles() {
    return [
      {
        featureType: "poi.business",
        elementType: "labels",
        stylers: [{ visibility: "off" }],
      },
    ];
  }

  // 現在位置のマーカーを追加
  addCurrentLocationMarker(position) {
    const currentLocationMarker = new google.maps.Marker({
      position: position,
      map: this.map,
      title: "現在位置",
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: "#4285F4",
        fillOpacity: 1,
        strokeColor: "#FFFFFF",
        strokeWeight: 2,
      },
    });

    // 情報ウィンドウを追加
    const infoWindow = new google.maps.InfoWindow({
      content: `
        <div style="padding: 10px;">
          <h3 style="margin: 0 0 10px 0; color: #4285F4;">📍 現在位置</h3>
          <p style="margin: 0;">緯度: ${position.lat.toFixed(6)}</p>
          <p style="margin: 0;">経度: ${position.lng.toFixed(6)}</p>
        </div>
      `,
    });

    currentLocationMarker.addListener("click", () => {
      infoWindow.open(this.map, currentLocationMarker);
    });
  }

  // ラーメン屋のマーカーを追加
  addRamenShopMarkers() {
    if (!this.map) return;

    // 初回はサンプルデータを使用
    const shopsToShow = this.ramenShops.length > 0 ? this.ramenShops : this.sampleRamenData;

    shopsToShow.forEach((shop) => {
      const marker = new google.maps.Marker({
        position: { lat: shop.lat, lng: shop.lng },
        map: this.map,
        title: shop.name,
        icon: this.getMarkerIcon(shop.rating),
      });

      // 情報ウィンドウを作成
      const infoWindow = new google.maps.InfoWindow({
        content: this.createInfoWindowContent(shop),
      });

      // クリックイベントを追加
      marker.addListener("click", () => {
        infoWindow.open(this.map, marker);
      });

      this.markers.push(marker);
    });
  }

  // 評価に応じてマーカーの色を決定
  getMarkerIcon(rating) {
    let color;
    if (rating >= 4.5) {
      color = "#FFD700"; // 金色（5星）
    } else if (rating >= 4.0) {
      color = "#FF6B6B"; // 赤色（4星）
    } else if (rating >= 3.5) {
      color = "#4ECDC4"; // 青色（3.5星）
    } else if (rating >= 3.0) {
      color = "#45B7D1"; // 水色（3星）
    } else {
      color = "#96CEB4"; // 緑色（3星未満）
    }

    return {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 12,
      fillColor: color,
      fillOpacity: 0.8,
      strokeColor: "#FFFFFF",
      strokeWeight: 2,
    };
  }

  // 情報ウィンドウの内容を作成
  createInfoWindowContent(shop) {
    let distance = 0;
    if (this.currentPosition) {
      distance = this.calculateDistance(this.currentPosition.lat, this.currentPosition.lng, shop.lat, shop.lng);
    }

    return this.createTabbedInfoWindow(shop, distance);
  }

  // タブ付き情報ウィンドウを作成
  createTabbedInfoWindow(shop, distance) {
    const hasReviews = shop.reviews && shop.reviews.length > 0;
    const hasPhotos = shop.photos && shop.photos.length > 0;

    return `
      <div class="info-window" style="width: 350px; max-height: 500px; overflow-y: auto;">
        <!-- タブヘッダー -->
        <div class="tab-header" style="position: sticky; top: 0; background: white; z-index: 10; display: flex; border-bottom: 2px solid #e9ecef; margin-bottom: 15px; padding: 5px 0;">
          <button class="tab-btn active" onclick="window.switchTab(this, 'basic-${shop.lat}-${shop.lng}')" style="flex: 1; padding: 8px; border: none; background: #007bff; color: white; cursor: pointer;">基本</button>
          ${hasReviews ? `<button class="tab-btn" onclick="window.switchTab(this, 'reviews-${shop.lat}-${shop.lng}')" style="flex: 1; padding: 8px; border: none; background: #6c757d; color: white; cursor: pointer;">口コミ</button>` : ""}
          ${hasPhotos ? `<button class="tab-btn" onclick="window.switchTab(this, 'photos-${shop.lat}-${shop.lng}')" style="flex: 1; padding: 8px; border: none; background: #6c757d; color: white; cursor: pointer;">写真</button>` : ""}
        </div>
        
        <!-- 基本情報タブ -->
        <div id="basic-${shop.lat}-${shop.lng}" class="tab-content active" style="display: block;">
          <h3 style="margin: 0 0 10px 0; color: #e74c3c; font-size: 16px;">${shop.name}</h3>
          <p style="margin: 5px 0; font-size: 14px;"><strong>📍 住所:</strong> ${shop.address}</p>
          <p style="margin: 5px 0; font-size: 14px;"><strong>🕒 営業時間:</strong> ${shop.hours}</p>
          <p style="margin: 5px 0; font-size: 14px;">
            <strong>⭐ 評価:</strong> <span style="color: #f39c12; font-weight: bold;">${"⭐".repeat(Math.floor(shop.rating))}${shop.rating % 1 >= 0.5 ? "⭐" : ""}</span> (${shop.rating}/5)
          </p>
          <p style="margin: 5px 0; font-size: 14px;"><strong>📏 距離:</strong> ${distance.toFixed(1)}km</p>
        </div>
        
        <!-- 口コミタブ -->
        ${
          hasReviews
            ? `
        <div id="reviews-${shop.lat}-${shop.lng}" class="tab-content" style="display: none;">
          <h4 style="margin: 0 0 10px 0; color: #495057;">口コミ (${shop.reviews.length}件)</h4>
          ${shop.reviews
            .map((review, reviewIndex) => {
              const isLongComment = review.comment.split("\n").length > 5;
              const shortComment = review.comment.split("\n").slice(0, 5).join("\n");
              const hasMoreContent = review.comment.length > shortComment.length;

              return `
            <div style="border-bottom: 1px solid #e9ecef; padding: 12px 0; margin-bottom: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-weight: bold; color: #495057;">${review.user}</span>
                <span style="color: #f39c12;">${"⭐".repeat(review.rating)}</span>
              </div>
              ${
                review.photo
                  ? `
                <div style="margin-bottom: 8px; text-align: center;">
                  <img src="${review.photo}" alt="口コミ写真" style="width: 100%; height: 120px; object-fit: cover; border-radius: 6px; cursor: pointer;" onclick="window.showPhotoModal('${review.photo}', '${review.user}の投稿')">
                </div>
              `
                  : ""
              }
              <div style="margin-bottom: 8px;">
                <div id="short-comment-${shop.lat}-${shop.lng}-${reviewIndex}" style="white-space: pre-line; font-size: 13px; color: #666; line-height: 1.4;">${shortComment}${hasMoreContent ? "..." : ""}</div>
                ${
                  hasMoreContent
                    ? `
                  <div id="full-comment-${shop.lat}-${shop.lng}-${reviewIndex}" style="display: none; white-space: pre-line; font-size: 13px; color: #666; line-height: 1.4;">${review.comment}</div>
                  <button onclick="window.toggleComment('${shop.lat}-${shop.lng}-${reviewIndex}')" style="background: #007bff; color: white; border: none; padding: 4px 8px; border-radius: 4px; font-size: 11px; cursor: pointer; margin-top: 5px;">全文を読む</button>
                `
                    : ""
                }
              </div>
              <small style="color: #999; font-size: 11px;">${review.date}</small>
            </div>
          `;
            })
            .join("")}
        </div>
        `
            : ""
        }
        
        <!-- 写真タブ -->
        ${
          hasPhotos
            ? `
        <div id="photos-${shop.lat}-${shop.lng}" class="tab-content" style="display: none;">
          <h4 style="margin: 0 0 15px 0; color: #495057;">写真ギャラリー (${shop.photos.length}枚)</h4>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            ${shop.photos
              .map(
                (photo) => `
              <div style="text-align: center;">
                <img src="${photo.url}" alt="${photo.caption}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px; cursor: pointer; border: 2px solid #e9ecef;" onclick="window.showPhotoModal('${photo.url}', '${photo.caption}')">
                <p style="margin: 5px 0; font-size: 11px; color: #666; font-weight: bold;">${photo.caption}</p>
                <small style="color: #999; font-size: 10px;">${photo.type === "food" ? "🍜 料理" : photo.type === "interior" ? "🏠 店内" : "🏢 外観"}</small>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
        `
            : ""
        }
      </div>
    `;
  }

  // マーカーをクリア
  clearMarkers() {
    this.markers.forEach((marker) => {
      marker.setMap(null);
    });
    this.markers = [];
  }

  // ラーメン屋を検索
  searchRamenShops() {
    console.log("検索開始");

    if (!this.currentPosition) {
      this.showError("まず現在位置を取得してください。");
      return;
    }

    console.log("現在位置:", this.currentPosition);
    console.log("サンプルデータ:", this.sampleRamenData);

    // 検索処理を即座に実行（ボタンがないため）
    console.log("検索処理開始");
    this.findNearbyShops();
  }

  // 近隣のラーメン屋を検索
  findNearbyShops() {
    console.log("findNearbyShops 開始");

    // 検索条件を取得
    const filters = this.getSearchFilters();
    console.log("検索条件:", filters);

    // 現在位置から指定された距離以内のラーメン屋をフィルタリング
    let filteredShops = this.sampleRamenData.filter((shop) => {
      const distance = this.calculateDistance(this.currentPosition.lat, this.currentPosition.lng, shop.lat, shop.lng);
      console.log(`${shop.name}: 距離 ${distance.toFixed(2)}km`);

      // 距離フィルター
      if (distance > filters.distance) return false;

      // 評価フィルター
      if (filters.minRating > 0 && shop.rating < filters.minRating) return false;

      // 営業時間フィルター
      if (filters.hours === "open" && !this.isShopOpen(shop)) return false;

      return true;
    });

    // 並び順を適用
    filteredShops = this.sortShops(filteredShops, filters.sortBy);

    this.ramenShops = filteredShops;
    console.log("フィルタリング結果:", this.ramenShops);

    this.displayRamenShops();
    this.showSuccess(`${this.ramenShops.length}件のラーメン屋が見つかりました！`);

    // 地図上にラーメン屋のマーカーを更新
    this.updateMapWithShops();
  }

  // 検索条件を取得
  getSearchFilters() {
    return {
      distance: parseFloat(document.getElementById("distanceFilter").value),
      minRating: parseFloat(document.getElementById("minRatingFilter").value),
      sortBy: document.getElementById("sortByFilter").value,
      hours: document.getElementById("hoursFilter").value,
    };
  }

  // 店舗を並び替え
  sortShops(shops, sortBy) {
    const sortedShops = [...shops];

    switch (sortBy) {
      case "distance":
        sortedShops.sort((a, b) => {
          const distanceA = this.calculateDistance(this.currentPosition.lat, this.currentPosition.lng, a.lat, a.lng);
          const distanceB = this.calculateDistance(this.currentPosition.lat, this.currentPosition.lng, b.lat, b.lng);
          return distanceA - distanceB;
        });
        break;
      case "rating":
        sortedShops.sort((a, b) => b.rating - a.rating);
        break;
      case "name":
        sortedShops.sort((a, b) => a.name.localeCompare(b.name, "ja"));
        break;
    }

    return sortedShops;
  }

  // フィルターをリセット
  resetFilters() {
    document.getElementById("distanceFilter").value = "20";
    document.getElementById("minRatingFilter").value = "4.0";
    document.getElementById("sortByFilter").value = "distance";
    document.getElementById("hoursFilter").value = "all";

    this.showMessage("検索条件をリセットしました", "success");
  }

  // デバウンス機能で検索の頻度を制限
  debounceSearch() {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
    this.searchTimeout = setTimeout(() => {
      this.searchRamenShops();
    }, 1000); // 1秒後に検索実行
  }

  // 営業時間・営業日の判定
  isShopOpen(shop) {
    const now = new Date();
    const currentDay = now.getDay(); // 0: 日曜日, 1: 月曜日, ...
    const currentTime = now.getHours() * 100 + now.getMinutes(); // HHMM形式

    // 営業日チェック
    if (shop.businessDays) {
      const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
      const currentDayName = dayNames[currentDay];

      if (!shop.businessDays[currentDayName]) {
        return false; // 定休日
      }
    }

    // 営業時間チェック
    if (shop.businessHours) {
      const openTime = this.parseTime(shop.businessHours.open);
      const closeTime = this.parseTime(shop.businessHours.close);

      if (openTime && closeTime) {
        if (closeTime > openTime) {
          // 通常の営業時間（例：11:00-22:00）
          return currentTime >= openTime && currentTime <= closeTime;
        } else {
          // 深夜営業（例：22:00-翌日5:00）
          return currentTime >= openTime || currentTime <= closeTime;
        }
      }
    }

    return true; // 営業時間情報がない場合は営業中とみなす
  }

  // 時間文字列をパース（HH:MM形式をHHMM形式に変換）
  parseTime(timeString) {
    if (!timeString) return null;

    const match = timeString.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      const hours = parseInt(match[1]);
      const minutes = parseInt(match[2]);
      return hours * 100 + minutes;
    }
    return null;
  }

  // タブ切り替え
  switchTab(tabName) {
    // すべてのタブボタンからactiveクラスを削除
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    // すべてのタブペインを非表示
    document.querySelectorAll(".tab-pane").forEach((pane) => {
      pane.classList.remove("active");
    });

    // 選択されたタブをアクティブに
    document.querySelector(`[data-tab="${tabName}"]`).classList.add("active");
    document.getElementById(`${tabName}-tab`).classList.add("active");
  }

  // 2点間の距離を計算（簡易版）
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // 地球の半径（km）
    const dLat = this.deg2rad(lat2 - lat1);
    const dLng = this.deg2rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  deg2rad(deg) {
    return deg * (Math.PI / 180);
  }

  // ラーメン屋のリストを表示（現在のUIでは使用しない）
  displayRamenShops() {
    // 現在のUIではラーメン屋のリストは表示しない
    // 地図上にピンで表示するのみ
    console.log(`${this.ramenShops.length}件のラーメン屋が見つかりました`);
  }

  // 地図上で店舗を表示
  showShopOnMap(lat, lng) {
    if (!this.map) return;

    // 地図の中心を店舗の位置に移動
    this.map.setCenter({ lat, lng });
    this.map.setZoom(17);

    // 該当店舗のマーカーを一時的に強調表示
    this.highlightShopMarker(lat, lng);

    this.showMessage("地図上で店舗の位置を確認できます", "success");
  }

  // 指定された店舗のマーカーを強調表示
  highlightShopMarker(lat, lng) {
    // 既存の強調表示をクリア
    this.clearHighlight();

    // 該当するマーカーを見つけて強調表示
    this.markers.forEach((marker) => {
      const markerPos = marker.getPosition();
      if (markerPos.lat() === lat && markerPos.lng() === lng) {
        // マーカーを一時的に大きくする
        marker.setIcon({
          ...this.getMarkerIcon(this.getShopRating(lat, lng)),
          scale: 18, // 通常より大きく
          strokeWeight: 4, // 枠線を太く
        });

        // 3秒後に元のサイズに戻す
        setTimeout(() => {
          marker.setIcon(this.getMarkerIcon(this.getShopRating(lat, lng)));
        }, 3000);

        // 情報ウィンドウを自動で開く
        const infoWindow = new google.maps.InfoWindow({
          content: this.createInfoWindowContent(this.getShopByPosition(lat, lng)),
        });
        infoWindow.open(this.map, marker);

        // 5秒後に情報ウィンドウを閉じる
        setTimeout(() => {
          infoWindow.close();
        }, 5000);
      }
    });
  }

  // 店舗の評価を取得
  getShopRating(lat, lng) {
    const shop = this.getShopByPosition(lat, lng);
    return shop ? shop.rating : 3.0;
  }

  // 座標から店舗情報を取得
  getShopByPosition(lat, lng) {
    return this.ramenShops.find((shop) => Math.abs(shop.lat - lat) < 0.0001 && Math.abs(shop.lng - lng) < 0.0001);
  }

  // 強調表示をクリア
  clearHighlight() {
    this.markers.forEach((marker) => {
      const shop = this.getShopByPosition(marker.getPosition().lat(), marker.getPosition().lng());
      if (shop) {
        marker.setIcon(this.getMarkerIcon(shop.rating));
      }
    });
  }

  // 店舗の地図表示ボタンのイベントリスナーを追加
  addShopMapButtons() {
    const mapButtons = document.querySelectorAll(".shop-actions .btn");
    mapButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        const lat = parseFloat(button.getAttribute("data-lat"));
        const lng = parseFloat(button.getAttribute("data-lng"));
        this.showShopOnMap(lat, lng);
      });
    });
  }

  // 検索結果の店舗を地図上に表示
  updateMapWithShops() {
    if (!this.map || !this.ramenShops.length) return;

    // 既存のラーメン屋マーカーをクリア
    this.clearMarkers();

    // 検索結果の店舗にマーカーを追加
    this.ramenShops.forEach((shop) => {
      const marker = new google.maps.Marker({
        position: { lat: shop.lat, lng: shop.lng },
        map: this.map,
        title: shop.name,
        icon: this.getMarkerIcon(shop.rating),
      });

      // 情報ウィンドウを作成
      const infoWindow = new google.maps.InfoWindow({
        content: this.createInfoWindowContent(shop),
      });

      // クリックイベントを追加
      marker.addListener("click", () => {
        infoWindow.open(this.map, marker);
      });

      this.markers.push(marker);
    });
  }

  // サンプルデータを読み込み
  loadSampleData() {
    this.sampleRamenData = [
      // 新宿エリア
      {
        name: "一蘭 新宿店",
        address: "東京都新宿区新宿3-34-11",
        hours: "24時間営業",
        rating: 4.2,
        lat: 35.6895,
        lng: 139.7017,
        reviews: [
          {
            user: "ラーメン通",
            rating: 5,
            comment:
              "24時間営業でいつでも食べられるのが最高！\n\nスープの濃厚さと麺のコシが抜群です。\n\n特に夜中に食べるラーメンは格別で、\n\n仕事帰りや深夜の小腹が空いた時に\n\nいつでも立ち寄れるのが嬉しいです。\n\n店内も清潔で、カウンター席が多く\n\n一人でも気軽に入れます。\n\n麺の硬さも調整できるので、\n\n好みに合わせて注文できます。\n\nチャーシューも柔らかくて美味しく、\n\nスープと麺とチャーシューの\n\nバランスが完璧です。",
            date: "2024-01-20",
            photo: "https://picsum.photos/300/200?random=1",
          },
          {
            user: "夜食好き",
            rating: 4,
            comment: "深夜でも美味しいラーメンが食べられて満足。でも少し並ぶことがあります。",
            date: "2024-01-18",
            photo: "https://picsum.photos/300/200?random=2",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=3",
            caption: "特製ラーメン",
            type: "food",
          },
          {
            url: "https://picsum.photos/300/200?random=4",
            caption: "カウンター席",
            type: "interior",
          },
        ],
      },
      {
        name: "一風堂 新宿店",
        address: "東京都新宿区新宿3-1-1",
        hours: "11:00-23:00",
        rating: 4.0,
        lat: 35.69,
        lng: 139.7,
        reviews: [
          {
            user: "麺好き",
            rating: 4,
            comment: "白丸元味が定番で美味しい。麺の太さとスープのバランスが良いです。",
            date: "2024-01-19",
            photo: "https://picsum.photos/300/200?random=5",
          },
          {
            user: "ラーメン初心者",
            rating: 4,
            comment: "初めてでも食べやすい味。チャーシューも柔らかくて美味しい。",
            date: "2024-01-15",
            photo: "https://picsum.photos/300/200?random=6",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=7",
            caption: "白丸元味",
            type: "food",
          },
        ],
      },
      {
        name: "ラーメン二郎 新宿店",
        address: "東京都新宿区新宿3-18-4",
        hours: "11:00-22:00",
        rating: 4.8,
        lat: 35.688,
        lng: 139.702,
        reviews: [
          {
            user: "二郎ファン",
            rating: 5,
            comment:
              "二郎系の王道！野菜マシマシで注文すると量がすごい。\n\n麺の太さとスープの濃厚さが最高。\n\n二郎の特徴である太麺と濃厚スープの\n\n組み合わせが絶妙で、\n\n野菜マシマシにすると\n\nさらにボリュームアップして\n\n大満足できます。\n\n店内の雰囲気も二郎らしく\n\nカジュアルで親しみやすいです。\n\n麺の硬さも調整可能で、\n\n好みに合わせて注文できます。\n\nスープの濃厚さは\n\n二郎ファンなら納得の一品です。",
            date: "2024-01-21",
            photo: "https://picsum.photos/300/200?random=8",
          },
          {
            user: "大食い",
            rating: 5,
            comment: "量が多くて満足。ニンニクとコショウを多めにするとさらに美味しい。",
            date: "2024-01-17",
            photo: "https://picsum.photos/300/200?random=9",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=10",
            caption: "特製ラーメン",
            type: "food",
          },
          {
            url: "https://picsum.photos/300/200?random=11",
            caption: "カウンター席",
            type: "interior",
          },
        ],
      },
      {
        name: "つけ麺TETSU 新宿店",
        address: "東京都新宿区新宿3-17-3",
        hours: "11:00-21:00",
        rating: 3.7,
        lat: 35.6875,
        lng: 139.7015,
        reviews: [
          {
            user: "つけ麺好き",
            rating: 4,
            comment: "つけ麺専門店だけあって麺とスープの相性が良い。でも少し塩辛いかも。",
            date: "2024-01-16",
            photo: "https://picsum.photos/300/200?random=12",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=13",
            caption: "特製つけ麺",
            type: "food",
          },
        ],
      },
      {
        name: "麺屋武蔵 新宿店",
        address: "東京都新宿区新宿3-15-12",
        hours: "11:00-22:00",
        rating: 3.5,
        lat: 35.686,
        lng: 139.703,
        reviews: [
          {
            user: "武蔵ファン",
            rating: 3,
            comment: "昔と比べると少し味が変わった気がする。でも麺のコシは良い。",
            date: "2024-01-14",
            photo: "https://picsum.photos/300/200?random=14",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=15",
            caption: "武蔵ラーメン",
            type: "food",
          },
        ],
      },
      // 川越・埼玉エリア
      {
        name: "ラーメン屋 川越店",
        address: "埼玉県川越市元町1-1-1",
        hours: "11:00-22:00",
        rating: 4.1,
        lat: 35.9251,
        lng: 139.4858,
        reviews: [
          {
            user: "川越市民",
            rating: 4,
            comment: "地元で人気の店。スープが濃厚で麺も美味しい。観光の合間に立ち寄るのに良い。",
            date: "2024-01-20",
            photo: "https://picsum.photos/300/200?random=16",
          },
          {
            user: "観光客",
            rating: 4,
            comment: "川越観光の際に食べた。昔ながらの味で懐かしい感じがする。",
            date: "2024-01-18",
            photo: "https://picsum.photos/300/200?random=17",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=18",
            caption: "特製ラーメン",
            type: "food",
          },
        ],
      },
      {
        name: "つけ麺 埼玉店",
        address: "埼玉県さいたま市大宮区宮町1-1-1",
        hours: "11:00-21:00",
        rating: 3.8,
        lat: 35.9064,
        lng: 139.6289,
        reviews: [
          {
            user: "大宮在住",
            rating: 4,
            comment: "大宮駅から近くて便利。つけ麺のスープが濃厚で美味しい。",
            date: "2024-01-19",
            photo: "https://picsum.photos/300/200?random=19",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=20",
            caption: "特製つけ麺",
            type: "food",
          },
        ],
      },
      {
        name: "ラーメン二郎 川越店",
        address: "埼玉県川越市新宿町1-1-1",
        hours: "11:00-22:00",
        rating: 4.3,
        lat: 35.9245,
        lng: 139.4865,
        reviews: [
          {
            user: "二郎マニア",
            rating: 5,
            comment: "新宿の二郎とほぼ同じ味！埼玉にいても二郎が食べられるのが嬉しい。",
            date: "2024-01-21",
            photo: "https://picsum.photos/300/200?random=21",
          },
          {
            user: "埼玉県民",
            rating: 4,
            comment: "埼玉で二郎が食べられるとは！麺の太さとスープの濃厚さが最高。",
            date: "2024-01-17",
            photo: "https://picsum.photos/300/200?random=22",
          },
        ],
        photos: [
          {
            url: "https://picsum.photos/300/200?random=23",
            caption: "特製ラーメン",
            type: "food",
          },
          {
            url: "https://picsum.photos/300/200?random=24",
            caption: "店舗外観",
            type: "exterior",
          },
        ],
      },
    ];
  }

  // 成功メッセージを表示
  showSuccess(message) {
    this.showMessage(message, "success");
  }

  // エラーメッセージを表示
  showError(message) {
    this.showMessage(message, "error");
  }

  // メッセージを表示
  showMessage(message, type) {
    // 既存のメッセージを削除
    const existingMessage = document.querySelector(".message");
    if (existingMessage) {
      existingMessage.remove();
    }

    let backgroundColor;
    switch (type) {
      case "success":
        backgroundColor = "#27ae60"; // 緑色
        break;
      case "error":
        backgroundColor = "#e74c3c"; // 赤色
        break;
      case "warning":
        backgroundColor = "#f39c12"; // オレンジ色
        break;
      default:
        backgroundColor = "#3498db"; // 青色
    }

    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            color: white;
            font-weight: bold;
            z-index: 1000;
            animation: slideIn 0.3s ease;
            background: ${backgroundColor};
        `;

    document.body.appendChild(messageDiv);

    // 3秒後に自動削除
    setTimeout(() => {
      messageDiv.style.animation = "slideOut 0.3s ease";
      setTimeout(() => messageDiv.remove(), 300);
    }, 3000);
  }
}

// タブ切り替え機能
window.switchTab = function (button, tabId) {
  // すべてのタブボタンからactiveクラスを削除
  const tabButtons = button.parentElement.querySelectorAll(".tab-btn");
  tabButtons.forEach((btn) => {
    btn.classList.remove("active");
    btn.style.background = "#6c757d";
  });

  // クリックされたボタンをアクティブに
  button.classList.add("active");
  button.style.background = "#007bff";

  // すべてのタブコンテンツを非表示
  const tabContents = button.parentElement.parentElement.querySelectorAll(".tab-content");
  tabContents.forEach((content) => {
    content.style.display = "none";
  });

  // 選択されたタブを表示
  const selectedTab = document.getElementById(tabId);
  if (selectedTab) {
    selectedTab.style.display = "block";
  }
};

// 口コミの切り替え機能
window.toggleComment = function (commentId) {
  const shortComment = document.getElementById(`short-comment-${commentId}`);
  const fullComment = document.getElementById(`full-comment-${commentId}`);
  const button = shortComment.nextElementSibling.nextElementSibling;

  if (shortComment.style.display !== "none") {
    // 全文を表示
    shortComment.style.display = "none";
    fullComment.style.display = "block";
    button.textContent = "一部を表示";
  } else {
    // 一部を表示
    shortComment.style.display = "block";
    fullComment.style.display = "none";
    button.textContent = "全文を読む";
  }
};

// 写真モーダル表示機能
window.showPhotoModal = function (imageUrl, caption) {
  // 既存のモーダルを削除
  const existingModal = document.querySelector(".photo-modal");
  if (existingModal) {
    existingModal.remove();
  }

  // モーダルを作成
  const modal = document.createElement("div");
  modal.className = "photo-modal";
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 10000;
    cursor: pointer;
  `;

  // モーダル内容
  modal.innerHTML = `
    <div style="text-align: center; color: white;">
      <img src="${imageUrl}" alt="${caption}" style="max-width: 90%; max-height: 80%; object-fit: contain; border-radius: 8px;">
      <p style="margin: 15px 0; font-size: 18px; font-weight: bold;">${caption}</p>
      <p style="font-size: 14px; color: #ccc;">クリックして閉じる</p>
    </div>
  `;

  // クリックでモーダルを閉じる
  modal.addEventListener("click", () => {
    modal.remove();
  });

  document.body.appendChild(modal);
};

// アニメーション用CSS
const style = document.createElement("style");
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    /* タブボタンのホバー効果 */
    .tab-btn:hover {
        opacity: 0.8;
        transition: opacity 0.2s;
    }
    
    /* タブコンテンツのアニメーション */
    .tab-content {
        animation: fadeIn 0.3s ease;
    }
    
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }
    
    /* 写真のホバー効果 */
    .tab-content img:hover {
        transform: scale(1.05);
        transition: transform 0.2s;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }
`;
document.head.appendChild(style);

// Google Maps APIの読み込み完了を待つ
function initApp() {
  console.log("initApp 開始");
  console.log("google:", typeof google);
  console.log("google.maps:", typeof google !== "undefined" ? google.maps : "undefined");

  if (typeof google !== "undefined" && google.maps && google.maps.Map) {
    console.log("Google Maps API 読み込み完了");
    window.app = new RamenMap();

    // サイトアクセス時に自動的に現在地を取得
    setTimeout(() => {
      window.app.getCurrentLocation();
    }, 1000);
  } else {
    console.log("Google Maps API 読み込み待機中...");
    setTimeout(initApp, 100);
  }
}

// アプリケーションを初期化
document.addEventListener("DOMContentLoaded", initApp);

// デバッグ用のグローバル関数
window.debugMap = function () {
  console.log("=== マップデバッグ情報 ===");
  console.log("window.app:", window.app);
  console.log("window.app.map:", window.app ? window.app.map : "undefined");
  console.log("Google Maps API:", typeof google !== "undefined" ? "利用可能" : "利用不可");
  console.log("map要素:", document.getElementById("map"));
  console.log("map要素の子要素:", document.getElementById("map") ? document.getElementById("map").children : "要素なし");

  if (window.app && window.app.map) {
    console.log("マップの中心:", window.app.map.getCenter());
    console.log("マップのズーム:", window.app.map.getZoom());
    console.log("マップの範囲:", window.app.map.getBounds());
  }
};
