// Gráficos ligeros en HTML + CSS (sin librerías).
// - Barras verticales y horizontales: una sola serie, un solo tono (magnitud), con tooltip por barra.
// - Barra de proporción: estados de reserva con sus colores de estado, siempre con etiqueta y leyenda (nunca solo color).
import { esc } from './ui.js';

/**
 * Columnas verticales. {@code items}: [{label, sublabel, value, tooltip, highlight}].
 */
export function columnChart(items, { unit = '', emptyText = 'Sin datos' } = {}) {
    const max = Math.max(...items.map((i) => i.value), 0);
    if (!max) return `<div class="chart-empty">${esc(emptyText)}</div>`;
    const top = niceMax(max);
    const ticks = [top, top / 2, 0];
    return `
        <div class="colchart" role="img" aria-label="${esc(items.map((i) => `${i.label}: ${i.value}${unit}`).join(', '))}">
            <div class="colchart__axis">${ticks.map((t) => `<span>${formatTick(t)}</span>`).join('')}</div>
            <div class="colchart__plot">
                <div class="colchart__grid"><i></i><i></i><i></i></div>
                ${items.map((i, idx) => `
                    <div class="colchart__col ${i.highlight ? 'colchart__col--today' : ''}" data-tooltip="${esc(i.tooltip || `${i.value}${unit}`)}" tabindex="0">
                        <span class="colchart__value">${i.value ? esc(String(i.value)) : ''}</span>
                        <span class="colchart__bar" style="--h:${(i.value / top) * 100}%; --i:${idx}"></span>
                    </div>`).join('')}
            </div>
            <div></div>
            <div class="colchart__labels">${items.map((i) => `<span class="${i.highlight ? 'is-today' : ''}"><b>${esc(i.label)}</b>${i.sublabel ? `<small>${esc(i.sublabel)}</small>` : ''}</span>`).join('')}</div>
        </div>`;
}

/** Barras horizontales ordenadas (ranking). {@code items}: [{label, sublabel, value, display}]. */
export function barList(items, { emptyText = 'Sin datos' } = {}) {
    const max = Math.max(...items.map((i) => i.value), 0);
    if (!max) return `<div class="chart-empty">${esc(emptyText)}</div>`;
    return `<ul class="barlist">${items.map((i, idx) => `
        <li class="barlist__row" data-tooltip="${esc(i.tooltip || i.display || String(i.value))}">
            <div class="barlist__text"><span>${esc(i.label)}${i.sublabel ? ` <small>${esc(i.sublabel)}</small>` : ''}</span><b>${esc(i.display ?? String(i.value))}</b></div>
            <div class="barlist__track"><span class="barlist__bar" style="--w:${(i.value / max) * 100}%; --i:${idx}"></span></div>
        </li>`).join('')}</ul>`;
}

/**
 * Barra de proporción segmentada con leyenda. {@code parts}: [{label, value, tone}] donde tone es una
 * variable CSS de estado (warning, info, primary, danger).
 */
export function proportionBar(parts, { emptyText = 'Sin datos' } = {}) {
    const total = parts.reduce((s, p) => s + p.value, 0);
    if (!total) return `<div class="chart-empty">${esc(emptyText)}</div>`;
    const visible = parts.filter((p) => p.value > 0);
    return `
        <div class="propbar" role="img" aria-label="${esc(parts.map((p) => `${p.label}: ${p.value}`).join(', '))}">
            ${visible.map((p, idx) => `<span class="propbar__seg" style="--w:${(p.value / total) * 100}%; --c:var(--${p.tone}); --i:${idx}"
                data-tooltip="${esc(`${p.label}: ${p.value} (${Math.round((p.value / total) * 100)} %)`)}" tabindex="0"></span>`).join('')}
        </div>
        <ul class="legend">${parts.map((p) => `
            <li><span class="legend__swatch" style="--c:var(--${p.tone})"></span>${esc(p.label)}
                <b>${p.value}</b><small>${Math.round((p.value / total) * 100)} %</small></li>`).join('')}
        </ul>`;
}

/** Máximo "redondo" del eje: dos tramos iguales de 1, 2 o 5 × 10^n, así las marcas son números enteros. */
function niceMax(value) {
    const half = Math.max(1, value / 2);
    const exp = 10 ** Math.floor(Math.log10(half));
    const f = half / exp;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp;
    return step * 2;
}

const formatTick = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
