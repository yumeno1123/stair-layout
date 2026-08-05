/**
 * 階段墨出しサポート - 割振りシミュレーターUI (js/ui-allocator.js)
 * 概要: 全体寸法からの逆算試算候補テーブルの生成・描画および「採用」イベント処理
 */

/**
 * 割振り試算テーブルを生成して描画
 * @param {HTMLElement} tableBodyEl - テーブルの <tbody> 要素
 * @param {Array<Object>} candidates - 試算結果候補配列
 * @param {Function} onSelectCandidate - 候補選択時のコールバック関数 ({ riser, tread, steps }) => void
 */
export function renderAllocationTable(tableBodyEl, candidates, onSelectCandidate) {
    if (!tableBodyEl) return;

    if (!candidates || candidates.length === 0) {
        tableBodyEl.innerHTML = `
            <tr>
                <td colspan="5" class="empty-msg">全体高さと全体奥行きを入力してください</td>
            </tr>
        `;
        return;
    }

    const fragment = document.createDocumentFragment();

    candidates.forEach(item => {
        const tr = document.createElement('tr');
        if (item.isOptimal) {
            tr.classList.add('optimal-row');
        }

        tr.innerHTML = `
            <td class="col-alloc-steps"><strong>${item.steps}</strong><small>段</small></td>
            <td class="col-alloc-riser">${item.riser.toFixed(1)}<small>mm</small></td>
            <td class="col-alloc-tread">${item.tread.toFixed(1)}<small>mm</small></td>
            <td class="col-alloc-rating">
                <span class="badge badge-${item.statusClass}">${item.ratingLabel}</span>
            </td>
            <td class="col-alloc-action">
                <button type="button" class="apply-btn" data-steps="${item.steps}" data-riser="${item.riser}" data-tread="${item.tread}">
                    採用
                </button>
            </td>
        `;

        // 採用ボタンのクリックハンドラー
        const applyBtn = tr.querySelector('.apply-btn');
        applyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof onSelectCandidate === 'function') {
                onSelectCandidate({
                    steps: item.steps,
                    riser: item.riser,
                    tread: item.tread
                });
            }
        });

        fragment.appendChild(tr);
    });

    tableBodyEl.innerHTML = '';
    tableBodyEl.appendChild(fragment);
}
