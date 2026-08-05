/**
 * 階段墨出しサポート - LINE共有機能 (js/share.js)
 * 概要: 累計斜長リストのテキスト生成および LINE / Web Share API へのデータ共有ロジック
 */

import { calculateStepRow } from './calculator.js';

/**
 * 1段目〜最終段までの累計斜長リストのみをLINE共有用テキストとして生成
 * @param {Object} state - ストアの現在状態 (riser, tread, steps, isOffset)
 * @param {number} singleHypot - 1段あたりの斜長 (mm)
 * @returns {string} 共有用テキストメッセージ
 */
export function generateLineShareText(state, singleHypot) {
    const { riser, tread, steps, isOffset } = state;
    
    if (steps <= 0 || singleHypot <= 0) {
        return '【階段墨出し 累計斜長リスト】\n(有効な数値が入力されていません)';
    }

    const lines = [];
    lines.push('【階段墨出し 累計斜長】');
    
    if (isOffset) {
        lines.push('※ 10cm(100mm) 基準加算 ON');
    }
    
    lines.push('-------------------');

    for (let i = 1; i <= steps; i++) {
        const row = calculateStepRow(i, singleHypot, riser, tread, isOffset);
        // 数値を3桁カンマ区切り表記 (例: 1,050mm)
        lines.push(`${i}段: ${row.displayAccum.toLocaleString()}mm`);
    }

    return lines.join('\n');
}

/**
 * LINEで送る（Web Share API または LINE URLスキーム による共有）
 * @param {string} text - 送信するテキスト
 */
export async function shareToLine(text) {
    // 1. Web Share API が使用可能な場合 (スマホの標準共有ダイアログ)
    if (navigator.share) {
        try {
            await navigator.share({
                title: '階段墨出し 累計斜長リスト',
                text: text
            });
            return;
        } catch (err) {
            // ユーザーがキャンセルした場合は何も処理しない
            if (err.name === 'AbortError') {
                return;
            }
            // その他のエラーの場合はLINE直接スキームへフォールバック
            console.warn('[Share] Web Share API エラー、LINE直接起動へ切り替えます:', err);
        }
    }

    // 2. Web Share API 非対応ブラウザ・PC環境でのLINE直接スキーム (line:// または https://line.me)
    const lineUrl = `https://line.me/R/share?text=${encodeURIComponent(text)}`;
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
}
