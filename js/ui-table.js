/**
 * 階段墨出しサポート - テーブルUI制御 (js/ui-table.js)
 * 概要: 墨出し用累計テーブルの生成・描画更新・行タップ・アクセシビリティ（キーボード操作）の制御
 */

import { calculateStepRow } from './calculator.js';

/**
 * 墨出し用累計テーブルをレンダリングする
 * @param {HTMLElement} tableBody - テーブルの <tbody> 要素
 * @param {HTMLElement} thAccum - 累計斜長ヘッダー <th> 要素
 * @param {Object} state - アプリケーション状態 (state)
 * @param {number} singleHypot - 1段あたりの斜長 (mm)
 * @param {Function} onRowClick - 行クリック/タップ時のコールバック関数 (stepIndex) => void
 */
export function renderStairTable(tableBody, thAccum, state, singleHypot, onRowClick) {
    const { steps, isOffset, checkedSteps, riser, tread } = state;

    // ヘッダー表示の切替
    if (isOffset) {
        thAccum.innerHTML = 'スケール目盛り <br><span class="offset-badge">+100mm(10cm)</span>';
        tableBody.classList.add('offset-active');
    } else {
        thAccum.textContent = '累計斜長 (mm)';
        tableBody.classList.remove('offset-active');
    }

    tableBody.innerHTML = '';

    if (steps <= 0 || singleHypot <= 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align:center; padding:20px; color:#888;">
                    正しく寸法を入力してください
                </td>
            </tr>`;
        return;
    }

    // DocumentFragmentでDOM構築の負荷を軽減
    const fragment = document.createDocumentFragment();

    for (let i = 1; i <= steps; i++) {
        const rowData = calculateStepRow(i, singleHypot, riser, tread, isOffset);
        const tr = document.createElement('tr');
        const isChecked = checkedSteps.has(i);

        if (isChecked) {
            tr.classList.add('checked-row');
        }

        // アクセシビリティの向上 (キーボードフォーカス・読み上げ対応)
        tr.setAttribute('role', 'button');
        tr.setAttribute('tabindex', '0');
        tr.setAttribute('aria-label', `${i}段目 累計斜長 ${rowData.displayAccum}ミリ ${isChecked ? '選択済み' : '未選択'}`);

        tr.innerHTML = `
            <td class="col-step">${rowData.stepIndex}</td>
            <td class="col-accum">${rowData.displayAccum.toLocaleString()}</td>
            <td class="col-height">${rowData.accumHeight.toLocaleString()}</td>
            <td class="col-depth">${rowData.accumDepth.toLocaleString()}</td>
        `;

        // クリック / タップイベント
        tr.addEventListener('click', () => {
            onRowClick(i);
        });

        // キーボード操作対応 (Enter / Space でトグル)
        tr.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onRowClick(i);
            }
        });

        fragment.appendChild(tr);
    }

    tableBody.appendChild(fragment);
}
