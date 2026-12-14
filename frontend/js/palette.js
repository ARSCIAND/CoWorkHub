// Paleta de comandos (Ctrl + K): buscar una página o una acción y ejecutarla sin usar el mouse.
import { icon } from './icons.js';
import { setTheme } from './theme.js';
import { esc } from './ui.js';

/** Quita tildes y pasa a minúsculas para comparar ("Atención" coincide con "atencion"). */
const normalize = (text) => String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

let openBackdrop = null;

/**
 * Abre la paleta. {@code commands}: [{group, label, hint, icon, keywords, run}]. Si se escribe un número,
 * {@code dynamic(texto)} puede devolver comandos extra (por ejemplo "Abrir reserva #12").
 */
export function openPalette(commands, dynamic = () => []) {
    if (openBackdrop) return;
    const previousFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop palette-backdrop';
    backdrop.innerHTML = `
        <div class="palette" role="dialog" aria-modal="true" aria-label="Buscar páginas y acciones">
            <label class="palette__search">
                ${icon('search', 18)}
                <input type="text" placeholder="¿A dónde quieres ir? Escribe una página, una acción o un número de reserva"
                       role="combobox" aria-expanded="true" aria-controls="palette-list" autocomplete="off" spellcheck="false">
                <kbd>Esc</kbd>
            </label>
            <ul class="palette__list" id="palette-list" role="listbox"></ul>
            <footer class="palette__footer">
                <span><kbd>↑</kbd><kbd>↓</kbd> moverse</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span>
            </footer>
        </div>`;
    document.getElementById('modal-root').appendChild(backdrop);
    openBackdrop = backdrop;

    const input = backdrop.querySelector('input');
    const list = backdrop.querySelector('.palette__list');
    let visible = [];
    let active = 0;

    const close = () => {
        if (!openBackdrop) return;
        openBackdrop = null;
        document.removeEventListener('keydown', onKey, true);
        backdrop.classList.add('is-closing');
        setTimeout(() => backdrop.remove(), 160);
        if (previousFocus && previousFocus.focus) previousFocus.focus();
    };
    const run = (cmd) => { close(); setTimeout(() => cmd.run(), 60); };

    const paint = () => {
        const words = normalize(input.value.trim()).split(/\s+/).filter(Boolean);
        visible = [
            ...dynamic(input.value.trim()),
            ...commands.filter((c) => {
                const hay = normalize(`${c.label} ${c.hint || ''} ${c.group} ${c.keywords || ''}`);
                return words.every((w) => hay.includes(w));
            }),
        ];
        active = Math.min(active, Math.max(0, visible.length - 1));
        if (!visible.length) {
            list.innerHTML = `<li class="palette__empty">Sin resultados para “${esc(input.value)}”</li>`;
            return;
        }
        let group = null;
        list.innerHTML = visible.map((c, i) => {
            const header = c.group !== group ? `<li class="palette__group" role="presentation">${esc(c.group)}</li>` : '';
            group = c.group;
            return `${header}<li class="palette__item ${i === active ? 'is-active' : ''}" role="option" aria-selected="${i === active}" data-index="${i}">
                <span class="palette__icon">${icon(c.icon, 17)}</span>
                <span class="palette__label">${esc(c.label)}${c.hint ? `<small>${esc(c.hint)}</small>` : ''}</span>
                ${c.key ? `<kbd>${esc(c.key)}</kbd>` : `<span class="palette__enter">${icon('arrowRight', 15)}</span>`}
            </li>`;
        }).join('');
        list.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
    };

    const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % Math.max(1, visible.length); paint(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + visible.length) % Math.max(1, visible.length); paint(); }
        else if (e.key === 'Enter' && visible[active]) { e.preventDefault(); run(visible[active]); }
    };

    input.addEventListener('input', () => { active = 0; paint(); });
    list.addEventListener('mousemove', (e) => {
        const li = e.target.closest('[data-index]');
        if (li && Number(li.dataset.index) !== active) { active = Number(li.dataset.index); paint(); }
    });
    list.addEventListener('click', (e) => {
        const li = e.target.closest('[data-index]');
        if (li) run(visible[Number(li.dataset.index)]);
    });
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', onKey, true);

    paint();
    input.focus();
}

/** Comandos fijos de tema, para sumarlos a las páginas. */
export const themeCommands = () => [
    { group: 'Apariencia', label: 'Tema claro', icon: 'sun', keywords: 'light modo blanco', run: () => setTheme('light') },
    { group: 'Apariencia', label: 'Tema oscuro', icon: 'moon', keywords: 'dark modo negro noche', run: () => setTheme('dark') },
    { group: 'Apariencia', label: 'Tema del sistema', icon: 'monitor', keywords: 'auto automatico windows', run: () => setTheme('system') },
];
