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

    const toggleOffset = document.getElementById('toggle-offset');
    const toggleDiagram = document.getElementById('toggle-diagram');
    const diagramContainer = document.getElementById('diagram-container');
    const stairSvg = document.getElementById('stair-svg');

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
        const savedDiagram = localStorage.getItem('stair_diagram');
        const savedChecked = localStorage.getItem('stair_checked_steps');

        if (savedRiser) riserInput.value = savedRiser;
        if (savedTread) treadInput.value = savedTread;
        if (savedSteps) stepsInput.value = savedSteps;
        if (savedOffset !== null) toggleOffset.checked = (savedOffset === 'true');

        // デフォルトOFFに設定 (初回起動時)
        if (savedDiagram !== null) {
            toggleDiagram.checked = (savedDiagram === 'true');
        } else {
            toggleDiagram.checked = false;
        }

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

        // 1段の斜長 L = sqrt(H^2 + W^2)
        const singleHypot = (H > 0 && W > 0) ? Math.sqrt(H * H + W * W) : 0;
        
        // 勾配角度 (度)
        const angleRad = (H > 0 && W > 0) ? Math.atan2(H, W) : 0;
        const angleDeg = angleRad * (180 / Math.PI);

        // 基本数値の表示更新
        resSingleHypot.innerHTML = singleHypot ? `${singleHypot.toFixed(1)} <small>mm</small>` : '---';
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

        // 図解の表示・非表示制御
        if (toggleDiagram.checked) {
            diagramContainer.classList.remove('hidden');
            renderDiagram(H, W, singleHypot);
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
                <td class="col-step">${i} 段目</td>
                <td class="col-accum">${displayAccum.toFixed(1)}</td>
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

    // --- 5. 階段断面イメージ図の動的SVG描画 ---
    function renderDiagram(H, W, L) {
        if (H <= 0 || W <= 0) {
            stairSvg.innerHTML = '<text x="200" y="120" text-anchor="middle" fill="#888">寸法を入力すると図解が表示されます</text>';
            return;
        }

        const svgWidth = 400;
        const svgHeight = 240;
        const margin = 50;

        const displaySteps = 2;
        const totalW = W * displaySteps;
        const totalH = H * displaySteps;

        const scaleX = (svgWidth - margin * 2) / totalW;
        const scaleY = (svgHeight - margin * 2) / totalH;
        const scale = Math.min(scaleX, scaleY);

        const startX = margin;
        const startY = svgHeight - margin;

        let pathD = `M ${startX} ${startY}`;
        let currentX = startX;
        let currentY = startY;

        for (let i = 0; i < displaySteps; i++) {
            currentX += W * scale;
            pathD += ` L ${currentX} ${currentY}`;
            currentY -= H * scale;
            pathD += ` L ${currentX} ${currentY}`;
        }

        const hypotLine = `M ${startX} ${startY} L ${currentX} ${currentY}`;

        const strH = `${H}mm`;
        const strW = `${W}mm`;
        const strL = `${L.toFixed(1)}mm`;

        stairSvg.innerHTML = `
            <!-- 背景グリッドガイド -->
            <line x1="${startX}" y1="${startY}" x2="${currentX}" y2="${startY}" stroke="#e0e0e0" stroke-dasharray="4,4" />
            <line x1="${currentX}" y1="${startY}" x2="${currentX}" y2="${currentY}" stroke="#e0e0e0" stroke-dasharray="4,4" />

            <!-- 階段のステップ構造 (青線) -->
            <path d="${pathD}" fill="none" stroke="#1a237e" stroke-width="4" stroke-linejoin="round" />

            <!-- 斜長を表す赤色の斜線 (破線) -->
            <path d="${hypotLine}" fill="none" stroke="#d81b60" stroke-width="3" stroke-dasharray="6,4" />

            <!-- 寸法ラベル -->
            <text x="${startX + (W * scale) + 8}" y="${startY - (H * scale) / 2}" fill="#1a237e" font-size="12" font-weight="bold">H: ${strH}</text>
            <text x="${startX + (W * scale) / 2}" y="${startY + 18}" fill="#1a237e" font-size="12" font-weight="bold" text-anchor="middle">W: ${strW}</text>
            <text x="${startX + (W * scale) / 2 - 10}" y="${startY - (H * scale) / 2 - 10}" fill="#d81b60" font-size="13" font-weight="bold" transform="rotate(${-Math.atan2(H, W) * 180 / Math.PI}, ${startX + (W * scale) / 2}, ${startY - (H * scale) / 2})">1段斜長: ${strL}</text>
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

    toggleOffset.addEventListener('change', updateAll);
    toggleDiagram.addEventListener('change', updateAll);

    btnResetCheck.addEventListener('click', () => {
        checkedSteps.clear();
        updateAll();
    });

    // --- 7. 初期化処理 ---
    loadSavedState();
    updateAll();
});
