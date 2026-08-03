/**
 * 階段墨出しサポート - メインJavaScript (app.js)
 * 概要: 蹴上がり・踏み面からの斜長累計計算、累計高さ・累計奥行計算、10cm基準加算、行タップハイライト、動的SVG図解描画
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- 1. DOM要素の取得 ---
    const riserInput = document.getElementById('riser');
    const treadInput = document.getElementById('tread');
    const stepsInput = document.getElementById('steps');
    const btnMinusStep = document.getElementById('btn-minus-step');
    const btnPlusStep = document.getElementById('btn-plus-step');

    const toggleSummary = document.getElementById('toggle-summary');
    const summaryContainer = document.getElementById('summary-container');

    const toggleOffset = document.getElementById('toggle-offset');
    const toggleDiagram = document.getElementById('toggle-diagram');
    const diagramContainer = document.getElementById('diagram-container');
    const stairSvg = document.getElementById('stair-svg');
    const btnDiagramMinus = document.getElementById('btn-diagram-minus');
    const btnDiagramPlus = document.getElementById('btn-diagram-plus');
    const diagramStepDisplay = document.getElementById('diagram-step-display');

    const resSingleHypot = document.getElementById('res-single-hypot');
    const resAngle = document.getElementById('res-angle');
    const resTotalHeight = document.getElementById('res-total-height');
    const resTotalDepth = document.getElementById('res-total-depth');

    const thAccum = document.getElementById('th-accum');
    const tableBody = document.getElementById('table-body');
    const btnResetCheck = document.getElementById('btn-reset-check');

    // 完了チェック状態を保持するSet (1-indexed 段数)
    let checkedSteps = new Set();

    // --- 2. LocalStorage からのデータ復元 ---
    function loadSavedState() {
        const savedRiser = localStorage.getItem('stair_riser');
        const savedTread = localStorage.getItem('stair_tread');
        const savedSteps = localStorage.getItem('stair_steps');
        const savedOffset = localStorage.getItem('stair_offset');
        const savedSummary = localStorage.getItem('stair_summary');
        const savedDiagram = localStorage.getItem('stair_diagram');
        const savedChecked = localStorage.getItem('stair_checked_steps');

        if (savedRiser) riserInput.value = savedRiser;
        if (savedTread) treadInput.value = savedTread;
        if (savedSteps) stepsInput.value = savedSteps;
        if (savedOffset !== null) toggleOffset.checked = (savedOffset === 'true');

        // デフォルトOFFに設定 (初回起動時)
        if (savedSummary !== null) {
            toggleSummary.checked = (savedSummary === 'true');
        } else {
            toggleSummary.checked = false;
        }

        // 階段イメージ図解はデフォルト非表示 (OFF)
        toggleDiagram.checked = false;

        if (savedChecked) {
            try {
                const arr = JSON.parse(savedChecked);
                checkedSteps = new Set(arr);
            } catch (e) {
                checkedSteps = new Set();
            }
        }
    }

    // 状態の保存
    function saveState() {
        localStorage.setItem('stair_riser', riserInput.value);
        localStorage.setItem('stair_tread', treadInput.value);
        localStorage.setItem('stair_steps', stepsInput.value);
        localStorage.setItem('stair_offset', toggleOffset.checked);
        localStorage.setItem('stair_summary', toggleSummary.checked);
        localStorage.setItem('stair_diagram', toggleDiagram.checked);
        localStorage.setItem('stair_checked_steps', JSON.stringify(Array.from(checkedSteps)));
    }

    // --- 3. 主要計算 & UI再描画エンジン ---
    function updateAll() {
        const H = parseFloat(riserInput.value) || 0;
        const W = parseFloat(treadInput.value) || 0;
        const n = parseInt(stepsInput.value) || 0;
        const is10cmOffset = toggleOffset.checked;
        const offsetVal = is10cmOffset ? 100 : 0; // 10cm = 100mm加算

        // 基本計算結果カードの表示・非表示トグル
        if (toggleSummary.checked) {
            summaryContainer.classList.remove('hidden');
        } else {
            summaryContainer.classList.add('hidden');
            // 計算結果表示がOFFになった場合、連動して図解表示スイッチもOFFにする
            toggleDiagram.checked = false;
        }

        // 1段の斜長 L = sqrt(H^2 + W^2)
        const singleHypot = (H > 0 && W > 0) ? Math.sqrt(H * H + W * W) : 0;
        
        // 勾配角度 (度)
        const angleRad = (H > 0 && W > 0) ? Math.atan2(H, W) : 0;
        const angleDeg = angleRad * (180 / Math.PI);

        // 基本数値の表示更新 (1段あたりの斜長のみ小数点以下2桁表示)
        resSingleHypot.innerHTML = singleHypot ? `${singleHypot.toFixed(2)} <small>mm</small>` : '---';
        resAngle.innerHTML = angleDeg ? `${angleDeg.toFixed(1)} <small>°</small>` : '---';
        resTotalHeight.innerHTML = (H && n) ? `${(H * n).toLocaleString()} <small>mm</small>` : '---';
        resTotalDepth.innerHTML = (W && n) ? `${(W * n).toLocaleString()} <small>mm</small>` : '---';

        // テーブルヘッダーの表示切り替え
        if (is10cmOffset) {
            thAccum.innerHTML = 'スケール目盛り <br><span class="offset-badge">+100mm(10cm)</span>';
            tableBody.classList.add('offset-active');
        } else {
            thAccum.textContent = '累計斜長 (mm)';
            tableBody.classList.remove('offset-active');
        }

        // テーブルの再構築
        renderTable(n, singleHypot, offsetVal, H, W);

        // 図解の表示・非表示制御 (段数 n を直接渡します)
        if (toggleDiagram.checked) {
            diagramContainer.classList.remove('hidden');
            if (diagramStepDisplay) diagramStepDisplay.textContent = `${n}段`;
            renderDiagram(H, W, singleHypot, n);
        } else {
            diagramContainer.classList.add('hidden');
        }

        // 状態保存
        saveState();
    }

    // --- 4. 墨出し用 累計テーブルのレンダリング ---
    function renderTable(n, singleHypot, offsetVal, H, W) {
        tableBody.innerHTML = '';

        if (n <= 0 || singleHypot <= 0) {
            tableBody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#888;">正しく寸法を入力してください</td></tr>';
            return;
        }

        for (let i = 1; i <= n; i++) {
            const tr = document.createElement('tr');
            const isChecked = checkedSteps.has(i);

            if (isChecked) {
                tr.classList.add('checked-row');
            }

            // 実斜長
            const exactAccum = singleHypot * i;
            // 10cm基準切り替え時の表示数値 (+100mm)
            const displayAccum = exactAccum + offsetVal;
            // 累計高さ・累計奥行
            const accumHeight = H * i;
            const accumDepth = W * i;

            tr.innerHTML = `
                <td class="col-step">${i}</td>
                <td class="col-accum">${Math.round(displayAccum).toLocaleString()}</td>
                <td class="col-height">${accumHeight.toLocaleString()}</td>
                <td class="col-depth">${accumDepth.toLocaleString()}</td>
            `;

            // 行タップによるハイライトトグル (ON/OFF)
            tr.addEventListener('click', () => {
                if (checkedSteps.has(i)) {
                    checkedSteps.delete(i);
                } else {
                    checkedSteps.add(i);
                }
                updateAll();
            });

            tableBody.appendChild(tr);
        }
    }

    // --- 5. 階段断面イメージ図の動的SVG描画 (1段あたりの高さ・奥行の寸法を削除) ---
    function renderDiagram(H, W, L, n) {
        if (H <= 0 || W <= 0 || n <= 0) {
            stairSvg.innerHTML = '<text x="200" y="130" text-anchor="middle" fill="#888">寸法を入力すると図解が表示されます</text>';
            return;
        }

        stairSvg.setAttribute('viewBox', '0 0 440 260');

        const svgWidth = 440;
        const svgHeight = 260;

        const marginLeft = 65;
        const marginRight = 85;
        const marginTop = 45;
        const marginBottom = 45;

        const displaySteps = Math.max(n, 1);

        const totalW = W * displaySteps;
        const totalH = H * displaySteps;

        const scaleX = (svgWidth - marginLeft - marginRight) / totalW;
        const scaleY = (svgHeight - marginTop - marginBottom) / totalH;
        const scale = Math.min(scaleX, scaleY);

        const startX = marginLeft;
        const startY = svgHeight - marginBottom;

        let pathD = `M ${startX} ${startY}`;
        let stepBadgesSvg = '';

        for (let i = 1; i <= displaySteps; i++) {
            const curX = startX + W * i * scale;
            const prevX = startX + W * (i - 1) * scale;
            const curY = startY - H * i * scale;
            
            pathD += ` L ${prevX} ${curY} L ${curX} ${curY}`;

            // 1段目および5の倍数段（1, 5, 10...）の場合に数字バッジを描画
            if (i === 1 || i % 5 === 0) {
                const badgeX = prevX + (W * scale) / 2;
                const badgeY = curY - 7;
                stepBadgesSvg += `
                    <g transform="translate(${badgeX}, ${badgeY})">
                        <circle cx="0" cy="0" r="7.5" fill="#1a237e" />
                        <text x="0" y="1" font-size="9.5" font-weight="bold" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${i}</text>
                    </g>
                `;
            }
        }

        const step1CornerX = startX + W * scale;

        const endX = startX + totalW * scale;
        const endY = startY - totalH * scale;

        const hypotLineStep1 = `M ${startX} ${startY} L ${step1CornerX} ${startY - H * scale}`;
        const hypotLineTotal = `M ${startX} ${startY} L ${endX} ${endY}`;

        const strL = `${Math.round(L).toLocaleString()}mm`;
        const strTotalH = `${(H * n).toLocaleString()}mm`;
        const strTotalW = `${(W * n).toLocaleString()}mm`;

        stairSvg.innerHTML = `
            <style>
                .svg-txt { font-family: sans-serif; font-size: 12px; font-weight: bold; paint-order: stroke fill; stroke: #ffffff; stroke-width: 4px; stroke-linejoin: round; }
                .svg-txt-title { font-size: 13px; fill: #1a237e; }
                .svg-txt-hypot { fill: #d81b60; font-size: 13px; }
                .svg-txt-total { fill: #37474f; font-size: 11.5px; }
            </style>

            <!-- 外枠背景グリッドガイド -->
            <line x1="${startX}" y1="${startY}" x2="${endX}" y2="${startY}" stroke="#cfd8dc" stroke-dasharray="4,4" stroke-width="1.5" />
            <line x1="${endX}" y1="${startY}" x2="${endX}" y2="${endY}" stroke="#cfd8dc" stroke-dasharray="4,4" stroke-width="1.5" />

            <!-- 全体の斜長ガイドライン (うすい灰色点線) -->
            <path d="${hypotLineTotal}" fill="none" stroke="#b0bec5" stroke-width="2" stroke-dasharray="4,4" />

            <!-- 階段のステップ構造 (全段数分描画、青色太線) -->
            <path d="${pathD}" fill="none" stroke="#1a237e" stroke-width="3.5" stroke-linejoin="round" />

            <!-- 1段目の斜長を表す赤色の斜線 (強調) -->
            <path d="${hypotLineStep1}" fill="none" stroke="#d81b60" stroke-width="4" />

            <!-- 1段目の直角三角形を示す底面の補助点線 -->
            <line x1="${startX}" y1="${startY}" x2="${step1CornerX}" y2="${startY}" stroke="#d81b60" stroke-width="1.5" stroke-dasharray="3,3" />

            <!-- 1段目および5の倍数段の数字バッジ -->
            ${stepBadgesSvg}

            <!-- 図解タイトル -->
            <text x="15" y="22" class="svg-txt svg-txt-title">【${n}段の断面図解】</text>

            <!-- 1段あたりの斜長 L -->
            <text x="${startX + (W * scale) / 2 + 10}" y="${startY - (H * scale) / 2 + 20}" class="svg-txt svg-txt-hypot" transform="rotate(${-Math.atan2(H, W) * 180 / Math.PI}, ${startX + (W * scale) / 2}, ${startY - (H * scale) / 2})">1段斜長: ${strL}</text>

            <!-- 累計高さ (全高) -->
            <text x="${endX + 8}" y="${(startY + endY) / 2 + 4}" class="svg-txt svg-txt-total" text-anchor="start">累計高: ${strTotalH}</text>

            <!-- 累計奥行 (全奥行) -->
            <text x="${(startX + endX) / 2}" y="${startY + 24}" class="svg-txt svg-txt-total" text-anchor="middle">累計奥行: ${strTotalW}</text>
        `;
    }

    // --- 6. イベントリスナーの設定 ---
    [riserInput, treadInput, stepsInput].forEach(input => {
        input.addEventListener('input', updateAll);
    });

    btnMinusStep.addEventListener('click', () => {
        let val = parseInt(stepsInput.value) || 1;
        if (val > 1) {
            stepsInput.value = val - 1;
            updateAll();
        }
    });

    btnPlusStep.addEventListener('click', () => {
        let val = parseInt(stepsInput.value) || 0;
        stepsInput.value = val + 1;
        updateAll();
    });

    // 図解カード側の段数変更ボタン（ー / ＋）
    if (btnDiagramMinus) {
        btnDiagramMinus.addEventListener('click', () => {
            let val = parseInt(stepsInput.value) || 1;
            if (val > 1) {
                stepsInput.value = val - 1;
                updateAll();
            }
        });
    }

    if (btnDiagramPlus) {
        btnDiagramPlus.addEventListener('click', () => {
            let val = parseInt(stepsInput.value) || 0;
            stepsInput.value = val + 1;
            updateAll();
        });
    }

    toggleSummary.addEventListener('change', updateAll);
    toggleOffset.addEventListener('change', updateAll);
    toggleDiagram.addEventListener('change', updateAll);

    btnResetCheck.addEventListener('click', () => {
        if (checkedSteps.size === 0) return;
        if (confirm('作業中のハイライト選択をすべて解除しますか？')) {
            checkedSteps.clear();
            updateAll();
        }
    });

    // --- 7. 初期化処理 ---
    loadSavedState();
    updateAll();

    // --- 8. PWA (サービスワーカー/オフライン対応) の登録 ---
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(reg => console.log('[PWA] Service Worker 登録成功:', reg.scope))
                .catch(err => console.error('[PWA] Service Worker 登録失敗:', err));
        });
    }
});

