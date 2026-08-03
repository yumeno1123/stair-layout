/**
 * 階段墨出しサポート - 断面図解SVG描画 (js/ui-diagram.js)
 * 概要: 蹴上がり・踏み面・段数から動的SVGの階段断面図解を描画するモジュール
 */

/**
 * 階段断面イラスト（SVG）を描画
 * @param {SVGSVGElement} stairSvg - 描画対象の <svg> DOM要素
 * @param {number} riser - 蹴上がり (H) mm
 * @param {number} tread - 踏み面 (W) mm
 * @param {number} singleHypot - 1段あたりの斜長 (L) mm
 * @param {number} steps - 段数 (n)
 */
export function renderDiagram(stairSvg, riser, tread, singleHypot, steps) {
    if (!stairSvg) return;

    if (riser <= 0 || tread <= 0 || steps <= 0) {
        stairSvg.innerHTML = '<text x="220" y="130" text-anchor="middle" fill="#888">寸法を入力すると図解が表示されます</text>';
        return;
    }

    stairSvg.setAttribute('viewBox', '0 0 440 260');

    const svgWidth = 440;
    const svgHeight = 260;

    const marginLeft = 65;
    const marginRight = 85;
    const marginTop = 45;
    const marginBottom = 45;

    const displaySteps = Math.max(steps, 1);

    const totalW = tread * displaySteps;
    const totalH = riser * displaySteps;

    const scaleX = (svgWidth - marginLeft - marginRight) / totalW;
    const scaleY = (svgHeight - marginTop - marginBottom) / totalH;
    const scale = Math.min(scaleX, scaleY);

    const startX = marginLeft;
    const startY = svgHeight - marginBottom;

    let pathD = `M ${startX} ${startY}`;
    let stepBadgesSvg = '';

    for (let i = 1; i <= displaySteps; i++) {
        const curX = startX + tread * i * scale;
        const prevX = startX + tread * (i - 1) * scale;
        const curY = startY - riser * i * scale;

        // 現場の施工順（縦方向H ➔ 横方向W）に合わせてL字描画
        pathD += ` L ${prevX} ${curY} L ${curX} ${curY}`;

        // 1段目および5の倍数段（1, 5, 10...）の場合に数字バッジを描画
        if (i === 1 || i % 5 === 0) {
            const badgeX = prevX + (tread * scale) / 2;
            const badgeY = curY - 7;
            stepBadgesSvg += `
                <g transform="translate(${badgeX}, ${badgeY})">
                    <circle cx="0" cy="0" r="7.5" fill="#1a237e" />
                    <text x="0" y="1" font-size="9.5" font-weight="bold" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${i}</text>
                </g>
            `;
        }
    }

    const step1CornerX = startX + tread * scale;
    const endX = startX + totalW * scale;
    const endY = startY - totalH * scale;

    const hypotLineStep1 = `M ${startX} ${startY} L ${step1CornerX} ${startY - riser * scale}`;
    const hypotLineTotal = `M ${startX} ${startY} L ${endX} ${endY}`;

    const strL = `${Math.round(singleHypot).toLocaleString()}mm`;
    const strTotalH = `${(riser * steps).toLocaleString()}mm`;
    const strTotalW = `${(tread * steps).toLocaleString()}mm`;
    const angleRad = Math.atan2(riser, tread);
    const angleDeg = angleRad * (180 / Math.PI);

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
        <text x="15" y="22" class="svg-txt svg-txt-title">【${steps}段の断面図解】</text>

        <!-- 1段あたりの斜長 L -->
        <text x="${startX + (tread * scale) / 2 + 10}" y="${startY - (riser * scale) / 2 + 20}" class="svg-txt svg-txt-hypot" transform="rotate(${-angleDeg}, ${startX + (tread * scale) / 2}, ${startY - (riser * scale) / 2})">1段斜長: ${strL}</text>

        <!-- 累計高さ (全高) -->
        <text x="${endX + 8}" y="${(startY + endY) / 2 + 4}" class="svg-txt svg-txt-total" text-anchor="start">累計高: ${strTotalH}</text>

        <!-- 累計奥行 (全奥行) -->
        <text x="${(startX + endX) / 2}" y="${startY + 24}" class="svg-txt svg-txt-total" text-anchor="middle">累計奥行: ${strTotalW}</text>
    `;
}
