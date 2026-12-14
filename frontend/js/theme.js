// Tema claro / oscuro / sistema.
// - La preferencia se guarda en localStorage y se aplica a toda la página con el atributo data-theme de <html>.
// - Al cambiar se emite el evento personalizado "theme-change" (CustomEvent) para que cualquier parte de la app reaccione.
// - <theme-switch> es un Web Component (Custom Element + Shadow DOM + <template>) reutilizable en cualquier lugar.
import { icon } from './icons.js';

const KEY = 'coworkhub.theme';
const PREFERENCES = ['light', 'dark', 'system'];
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export const getPreference = () => {
    const saved = localStorage.getItem(KEY);
    return PREFERENCES.includes(saved) ? saved : 'system';
};

const resolve = (preference) => (preference === 'system' ? (systemDark.matches ? 'dark' : 'light') : preference);

function paint(preference) {
    const theme = resolve(preference);
    document.documentElement.dataset.theme = theme;
    window.dispatchEvent(new CustomEvent('theme-change', { detail: { preference, theme } }));
}

/**
 * Cambia el tema. Si el navegador soporta View Transitions, el nuevo tema aparece con un círculo
 * que crece desde el botón pulsado.
 */
export function setTheme(preference, origin) {
    localStorage.setItem(KEY, preference);
    const changes = resolve(preference) !== document.documentElement.dataset.theme;
    if (!changes || !document.startViewTransition || reducedMotion.matches || !origin) {
        paint(preference);
        return;
    }
    const { x, y } = origin;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => paint(preference));
    transition.ready.then(() => {
        document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 550, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' },
        );
    });
}

// Si la preferencia es "sistema", la página sigue los cambios del sistema operativo en vivo.
systemDark.addEventListener('change', () => {
    if (getPreference() === 'system') paint('system');
});

const OPTIONS = [
    { value: 'light', label: 'Claro', icon: 'sun' },
    { value: 'dark', label: 'Oscuro', icon: 'moon' },
    { value: 'system', label: 'Sistema', icon: 'monitor' },
];

const template = document.createElement('template');
template.innerHTML = `
    <style>
        :host { display: inline-flex; }
        .group {
            display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; width: 100%;
            background: var(--surface-2); border: 1px solid var(--border);
        }
        button {
            flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: .3rem;
            padding: .38rem .5rem; min-width: 0; border: 0; border-radius: 999px; background: transparent; cursor: pointer;
            font: inherit; font-size: .8rem; font-weight: 600; color: var(--muted);
            transition: background-color .25s ease, color .25s ease, box-shadow .25s ease;
        }
        button:hover { color: var(--text); }
        button[aria-pressed="true"] { background: var(--surface); color: var(--text); box-shadow: 0 1px 3px rgba(0, 0, 0, .12); }
        button[aria-pressed="true"] svg { color: var(--primary); animation: spin-in .45s cubic-bezier(.34, 1.56, .64, 1); }
        button:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
        :host([compact]) button { padding: .4rem; }
        :host([compact]) .label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
        @keyframes spin-in { from { transform: rotate(-90deg) scale(.6); } to { transform: none; } }
        @media (prefers-reduced-motion: reduce) { button[aria-pressed="true"] svg { animation: none; } }
    </style>
    <div class="group" role="group" aria-label="Tema de color"></div>`;

class ThemeSwitch extends HTMLElement {
    static get observedAttributes() { return ['compact']; }

    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).appendChild(template.content.cloneNode(true));
        this.group = this.shadowRoot.querySelector('.group');
        this.onThemeChange = () => this.sync();
    }

    connectedCallback() {
        this.render();
        window.addEventListener('theme-change', this.onThemeChange);
    }

    disconnectedCallback() {
        window.removeEventListener('theme-change', this.onThemeChange);
    }

    attributeChangedCallback() {
        if (this.isConnected) this.render();
    }

    render() {
        this.group.innerHTML = OPTIONS.map((o) => `
            <button type="button" data-value="${o.value}" title="Tema ${o.label.toLowerCase()}">
                ${icon(o.icon, 15)}<span class="label">${o.label}</span>
            </button>`).join('');
        this.group.querySelectorAll('button').forEach((b) => {
            b.addEventListener('click', (e) => {
                const rect = b.getBoundingClientRect();
                const origin = e.detail ? { x: e.clientX, y: e.clientY } : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                setTheme(b.dataset.value, origin);
            });
        });
        this.sync();
    }

    sync() {
        const preference = getPreference();
        this.group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === preference)));
    }
}

customElements.define('theme-switch', ThemeSwitch);
