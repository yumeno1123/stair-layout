/**
 * 階段墨出しサポート - 全体寸法からの割振り計算エンジン (js/allocator.js)
 * 概要: 全体高さ(全高)と全体奥行き(全奥行)から段数ごとの蹴上がり・踏み面・歩きやすさ指標(2H+W)を逆算試算
 */

/**
 * 歩きやすさ(快適度)の判定ラベルを取得
 * 公式: 2H + W (蹴上がり×2 + 踏み面)
 * @param {number} comfortVal - 2H + W の計算値 (mm)
 * @param {number} riser - 蹴上がり (mm)
 * @returns {Object} { label, statusClass }
 */
function getComfortRating(comfortVal, riser) {
    // 蹴上がりが極端すぎる場合の判定
    if (riser > 230) {
        return { label: '▲ 蹴上がりが急すぎ', statusClass: 'warning' };
    }
    if (riser < 120) {
        return { label: '▲ 蹴上がりが低すぎ', statusClass: 'warning' };
    }

    // 2H + W の快適度判定
    if (comfortVal >= 600 && comfortVal <= 650) {
        return { label: '⭐ 最適 (標準)', statusClass: 'optimal' };
    } else if (comfortVal >= 550 && comfortVal < 600) {
        return { label: '◎ 緩やか', statusClass: 'good' };
    } else if (comfortVal > 650 && comfortVal <= 700) {
        return { label: '◯ やや急', statusClass: 'good' };
    } else if (comfortVal > 700) {
        return { label: '▲ 急勾配', statusClass: 'warning' };
    } else {
        return { label: '▲ 極端に緩やか', statusClass: 'warning' };
    }
}

/**
 * 全体高さと全体奥行きから割振り候補リストを生成
 * @param {number} totalHeight - 全体高さ (mm)
 * @param {number} totalDepth - 全体奥行き (mm)
 * @returns {Array<Object>} 割り振り候補オブジェクトの配列
 */
export function calculateAllocations(totalHeight, totalDepth) {
    if (totalHeight <= 0 || totalDepth <= 0) return [];

    // 蹴上がり(H) が概ね 100mm 〜 260mm に収まる段数範囲を自動判定
    let minSteps = Math.max(1, Math.floor(totalHeight / 260));
    let maxSteps = Math.min(50, Math.ceil(totalHeight / 100));

    // 候補数が少なすぎる場合は前後を拡張
    if (maxSteps - minSteps < 3) {
        minSteps = Math.max(1, minSteps - 2);
        maxSteps = maxSteps + 2;
    }

    const candidates = [];

    for (let n = minSteps; n <= maxSteps; n++) {
        const riser = totalHeight / n;
        const tread = totalDepth / n;
        const comfortVal = (2 * riser) + tread;
        const rating = getComfortRating(comfortVal, riser);

        candidates.push({
            steps: n,
            riser: parseFloat(riser.toFixed(1)),
            tread: parseFloat(tread.toFixed(1)),
            comfortVal: Math.round(comfortVal),
            ratingLabel: rating.label,
            statusClass: rating.statusClass,
            isOptimal: rating.statusClass === 'optimal'
        });
    }

    return candidates;
}
