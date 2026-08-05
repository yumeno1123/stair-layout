/**
 * 階段墨出しサポート - メインアプリケーション (app.js)
 * 概要: 各モジュール (store, calculator, ui-table, ui-diagram) を結合し、イベントリスナーと状態変化に応じたUI更新を統括するエントリポイント
 */

import { store } from './js/store.js';
import {
    calculateSingleHypot,
    calculateAngleDeg,
    calculateTotalHeight,
    calculateTotalDepth
} from './js/calculator.js';
import { renderStairTable } from './js/ui-table.js';
import { renderDiagram } from './js/ui-diagram.js';
import { generateLineShareText, shareToLine } from './js/share.js';
import { calculateAllocations } from './js/allocator.js';
import { renderAllocationTable } from './js/ui-allocator.js';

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
    const btnShareLine = document.getElementById('btn-share-line');

    const totalHeightInput = document.getElementById('total-height-input');
    const totalDepthInput = document.getElementById('total-depth-input');
    const allocatorTableBody = document.getElementById('allocator-table-body');

    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    // --- タブ切り替え関数 ---
    function switchTab(targetPanelId) {
        tabBtns.forEach(btn => {
            if (btn.dataset.tab === targetPanelId) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        tabPanels.forEach(panel => {
            if (panel.id === targetPanelId) {
                panel.classList.add('active');
                panel.classList.remove('hidden');
            } else {
                panel.classList.remove('active');
                panel.classList.add('hidden');
            }
        });
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
        });
    });

    // --- 割り振りシミュレーターの更新関数 ---
    function updateAllocations() {
        if (!totalHeightInput || !totalDepthInput || !allocatorTableBody) return;
        const totalHeight = parseFloat(totalHeightInput.value) || 0;
        const totalDepth = parseFloat(totalDepthInput.value) || 0;
        const candidates = calculateAllocations(totalHeight, totalDepth);

        renderAllocationTable(allocatorTableBody, candidates, ({ steps, riser, tread }) => {
            store.setState({ steps, riser, tread });
            switchTab('panel-calculator'); // 割振りを採用したら自動的に墨出し計算タブに戻る
        });
    }

    // --- 2. 画面UI更新関数 (ストアの状態変更に伴い発火) ---
    function updateUI(state) {
        // 入力フォームの値と同期 (ユーザー入力中でなければ反映)
        if (document.activeElement !== riserInput) riserInput.value = state.riser;
        if (document.activeElement !== treadInput) treadInput.value = state.tread;
        if (document.activeElement !== stepsInput) stepsInput.value = state.steps;

        toggleOffset.checked = state.isOffset;
        toggleSummary.checked = state.showSummary;
        toggleDiagram.checked = state.showDiagram;

        // サマリーカード表示切り替え
        if (state.showSummary) {
            summaryContainer.classList.remove('hidden');
        } else {
            summaryContainer.classList.add('hidden');
        }

        // 基本数値計算
        const singleHypot = calculateSingleHypot(state.riser, state.tread);
        const angleDeg = calculateAngleDeg(state.riser, state.tread);
        const totalHeight = calculateTotalHeight(state.riser, state.steps);
        const totalDepth = calculateTotalDepth(state.tread, state.steps);

        // 基本計算結果の表示更新
        resSingleHypot.innerHTML = singleHypot ? `${singleHypot.toFixed(2)} <small>mm</small>` : '---';
        resAngle.innerHTML = angleDeg ? `${angleDeg.toFixed(1)} <small>°</small>` : '---';
        resTotalHeight.innerHTML = totalHeight ? `${totalHeight.toLocaleString()} <small>mm</small>` : '---';
        resTotalDepth.innerHTML = totalDepth ? `${totalDepth.toLocaleString()} <small>mm</small>` : '---';

        // 累計テーブルの描画
        renderStairTable(tableBody, thAccum, state, singleHypot, (stepIndex) => {
            store.toggleCheckedStep(stepIndex);
        });

        // 図解カードの表示切替とSVG描画
        if (state.showDiagram) {
            diagramContainer.classList.remove('hidden');
            if (diagramStepDisplay) diagramStepDisplay.textContent = `${state.steps}段`;
            renderDiagram(stairSvg, state.riser, state.tread, singleHypot, state.steps);
        } else {
            diagramContainer.classList.add('hidden');
        }
    }

    // --- 3. ストアのリスナー登録 ＆ 保存状態の復元 ---
    store.subscribe(updateUI);
    store.loadSavedState();

    // --- 4. ユーザー操作イベントハンドラーの設定 ---
    function readInputsAndSetState() {
        const riser = parseFloat(riserInput.value) || 0;
        const tread = parseFloat(treadInput.value) || 0;
        const steps = parseInt(stepsInput.value) || 0;

        store.setState({ riser, tread, steps });
    }

    [riserInput, treadInput, stepsInput].forEach(input => {
        input.addEventListener('input', readInputsAndSetState);
    });

    btnMinusStep.addEventListener('click', () => {
        const currentState = store.getState();
        if (currentState.steps > 1) {
            store.setState({ steps: currentState.steps - 1 });
        }
    });

    btnPlusStep.addEventListener('click', () => {
        const currentState = store.getState();
        store.setState({ steps: currentState.steps + 1 });
    });

    if (btnDiagramMinus) {
        btnDiagramMinus.addEventListener('click', () => {
            const currentState = store.getState();
            if (currentState.steps > 1) {
                store.setState({ steps: currentState.steps - 1 });
            }
        });
    }

    if (btnDiagramPlus) {
        btnDiagramPlus.addEventListener('click', () => {
            const currentState = store.getState();
            store.setState({ steps: currentState.steps + 1 });
        });
    }

    toggleSummary.addEventListener('change', (e) => {
        store.setState({ showSummary: e.target.checked });
    });

    toggleOffset.addEventListener('change', (e) => {
        store.setState({ isOffset: e.target.checked });
    });

    toggleDiagram.addEventListener('change', (e) => {
        store.setState({ showDiagram: e.target.checked });
    });

    btnResetCheck.addEventListener('click', () => {
        const currentState = store.getState();
        if (currentState.checkedSteps.size === 0) return;
        if (confirm('作業中のハイライト選択をすべて解除しますか？')) {
            store.clearCheckedSteps();
        }
    });

    if (btnShareLine) {
        btnShareLine.addEventListener('click', () => {
            const currentState = store.getState();
            const singleHypot = calculateSingleHypot(currentState.riser, currentState.tread);
            const shareText = generateLineShareText(currentState, singleHypot);
            shareToLine(shareText);
        });
    }

    // 全高・全奥行入力時の割り振りテーブル動的更新
    [totalHeightInput, totalDepthInput].forEach(input => {
        if (input) {
            input.addEventListener('input', updateAllocations);
        }
    });

    // 初期表示時に割振テーブルを描画
    updateAllocations();

    // --- 5. PWA (サービスワーカー) の登録 ---
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(reg => {
                    console.log('[PWA] Service Worker 登録成功:', reg.scope);
                    reg.update(); // 最新版があるか毎回サーバーに問い合わせ
                })
                .catch(err => console.error('[PWA] Service Worker 登録失敗:', err));
        });
    }
});
