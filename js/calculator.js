/**
 * 階段墨出しサポート - 計算エンジン (js/calculator.js)
 * 概要: 蹴上がり・踏み面・段数から斜長や角度、累計寸法を算出する純粋な計算処理モジュール
 */

/**
 * 1段あたりの斜長 (mm) を計算
 * 式: √(H² + W²)
 * @param {number} riser - 蹴上がり (H) mm
 * @param {number} tread - 踏み面 (W) mm
 * @returns {number} 1段あたりの斜長 (算出不能時は 0)
 */
export function calculateSingleHypot(riser, tread) {
    if (riser <= 0 || tread <= 0) return 0;
    return Math.sqrt(riser * riser + tread * tread);
}

/**
 * 階段の勾配角度 (度) を計算
 * 式: atan2(H, W) を度数法に変換
 * @param {number} riser - 蹴上がり (H) mm
 * @param {number} tread - 踏み面 (W) mm
 * @returns {number} 勾配角度 (度) (算出不能時は 0)
 */
export function calculateAngleDeg(riser, tread) {
    if (riser <= 0 || tread <= 0) return 0;
    const angleRad = Math.atan2(riser, tread);
    return angleRad * (180 / Math.PI);
}

/**
 * 全体高さ (mm) を計算
 * @param {number} riser - 蹴上がり (H) mm
 * @param {number} steps - 段数 (n)
 * @returns {number} 全体高さ
 */
export function calculateTotalHeight(riser, steps) {
    if (riser <= 0 || steps <= 0) return 0;
    return riser * steps;
}

/**
 * 全体奥行き (mm) を計算
 * @param {number} tread - 踏み面 (W) mm
 * @param {number} steps - 段数 (n)
 * @returns {number} 全体奥行き
 */
export function calculateTotalDepth(tread, steps) {
    if (tread <= 0 || steps <= 0) return 0;
    return tread * steps;
}

/**
 * 特定の段における累計データを計算
 * @param {number} stepIndex - 段数 (1〜n)
 * @param {number} singleHypot - 1段あたりの斜長 (mm)
 * @param {number} riser - 蹴上がり (H) mm
 * @param {number} tread - 踏み面 (W) mm
 * @param {boolean} is10cmOffset - 10cm (100mm) 加算スイッチがONか
 * @returns {Object} { exactAccum, displayAccum, accumHeight, accumDepth }
 */
export function calculateStepRow(stepIndex, singleHypot, riser, tread, is10cmOffset) {
    const offsetVal = is10cmOffset ? 100 : 0;
    const exactAccum = singleHypot * stepIndex;
    const displayAccum = exactAccum + offsetVal;
    const accumHeight = riser * stepIndex;
    const accumDepth = tread * stepIndex;

    return {
        stepIndex,
        exactAccum,
        displayAccum: Math.round(displayAccum),
        accumHeight,
        accumDepth
    };
}
