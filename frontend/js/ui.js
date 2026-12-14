// Utilidades de interfaz: escape de HTML, formatos, toasts, modales, formularios, tablas y estados de carga.
import { icon } from './icons.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa texto para insertarlo en HTML (evita inyección de código con datos de usuarios). */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const fmtMoney = (value) => money.format(Number(value || 0));

export const fmtDate = (iso) =>
    new Date(iso).toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

export const fmtTime = (iso) => String(iso).slice(11, 16);

export const fmtHours = (value) => `${Number(value).toLocaleString('es-CO', { maximumFractionDigits: 2 })} h`;

/** Texto relativo amigable: "Hoy", "Mañana", "En 3 días"... */
export function relativeDay(iso) {
    const start = new Date(String(iso).slice(0, 10) + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.round((start - today) / 86400000);
    if (days === 0) return 'Hoy';
    if (days === 1) return 'Mañana';
    if (days === -1) return 'Ayer';
    if (days > 1 && days < 7) return `En ${days} días`;
    return fmtDate(iso);
}

export const todayIso = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
};

export const STATUS_LABELS = {
    PENDING: 'Pendiente', CONFIRMED: 'Confirmada', COMPLETED: 'Completada', CANCELLED: 'Cancelada',
    ACTIVE: 'Activo', SUSPENDED: 'Suspendido',
};
export const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
export const ROOM_TYPES = { MEETING_ROOM: 'Sala de reuniones', PRIVATE_OFFICE: 'Oficina privada', DESK: 'Escritorio' };
export const ROLE_LABELS = { ADMIN: 'Administrador', RECEPTIONIST: 'Recepción', MEMBER: 'Miembro' };

export const badge = (status, label) =>
    `<span class="badge badge--${esc(status)}">${esc(label || STATUS_LABELS[status] || status)}</span>`;

// ---------------------------------------------------------------- toasts

const TOAST_ICONS = { success: 'check', error: 'alert', info: 'info' };

export function toast(message, type = 'info', detail = '') {
    const root = document.getElementById('toast-root');
    const life = type === 'error' ? 6000 : 3800;
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.style.setProperty('--life', `${life}ms`);
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `
        <span class="toast__icon">${icon(TOAST_ICONS[type] || 'info', 16)}</span>
        <div class="toast__text">${esc(message)}${detail ? `<small>${esc(detail)}</small>` : ''}</div>
        <button class="modal__close" type="button" aria-label="Cerrar">${icon('x', 16)}</button>`;
    const remove = () => {
        if (el.classList.contains('is-leaving')) return;
        el.classList.add('is-leaving');
        el.addEventListener('animationend', () => el.remove(), { once: true });
    };
    el.querySelector('button').onclick = remove;
    root.appendChild(el);
    setTimeout(remove, life);
}

/** Traduce los códigos de la API a un texto corto que explique qué pasó. */
const CODE_HINTS = {
    'RN-01': 'La sala ya está ocupada en ese horario',
    'RN-02': 'Revisa la duración de la reserva',
    'RN-03': 'Revisa el horario de la sede y la anticipación',
    'RN-04': 'Revisa la sala y el número de asistentes',
    'RN-05': 'El miembro está suspendido',
    'RN-06': 'Se alcanzó el máximo de reservas del plan',
    'RN-08': 'Fuera del plazo de cancelación',
    'RN-09': 'Cambio de estado no permitido',
    'RN-10': 'Solo se cambian servicios en reservas pendientes',
    'RN-11': 'Ya existe un registro con ese dato',
    'RN-12': 'El registro está en uso',
    ACCESO_DENEGADO: 'No tienes permiso para esta acción',
    VALIDACION: 'Revisa los datos ingresados',
    NO_ENCONTRADO: 'El registro no existe',
};
export const errorDetail = (error) =>
    [CODE_HINTS[error.codigo], error.codigo ? `Código ${error.codigo}` : ''].filter(Boolean).join(' · ');

export function toastError(error) {
    toast(error.message || 'Ocurrió un error', 'error', errorDetail(error));
}

/** Muestra un error de la API dentro de un formulario (con animación de "sacudida"). */
export function showFormError(box, error) {
    box.innerHTML = `${icon('alert', 18)}<div>${esc(error.message)}${error.codigo ? `<br><small>${esc(errorDetail(error))}</small>` : ''}</div>`;
    box.hidden = false;
    box.style.animation = 'none';
    void box.offsetWidth; // reinicia la animación si el error se repite
    box.style.animation = '';
}

/** Pone un botón en estado "cargando" mientras dura la promesa. */
export async function withLoading(button, task) {
    button.classList.add('is-loading');
    button.disabled = true;
    try {
        return await task();
    } finally {
        button.classList.remove('is-loading');
        button.disabled = false;
    }
}

// ---------------------------------------------------------------- estados de carga y vacío

export const skeleton = (lines = 5) =>
    `<div class="card skeleton" aria-busy="true">${'<div class="skeleton__line"></div>'.repeat(lines)}</div>`;

export const skeletonCards = (count = 4) =>
    `<div class="skeleton skeleton--cards">${'<div class="skeleton__line"></div>'.repeat(count)}</div>`;

export const emptyState = (title, text = '', iconName = 'search') => `
    <div class="empty">
        <span class="empty__icon">${icon(iconName, 24)}</span>
        <strong>${esc(title)}</strong>
        ${text ? `<span>${esc(text)}</span>` : ''}
    </div>`;

/** Anima un número desde 0 hasta su valor (efecto contador). */
export function countUp(el, value, format = (n) => Math.round(n).toLocaleString('es-CO')) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !value) { el.textContent = format(value); return; }
    const duration = 700;
    const start = performance.now();
    const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = format(value * eased);
        if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

// ---------------------------------------------------------------- modal

/**
 * Abre un modal. {@code render(body, close)} llena el cuerpo; devuelve una función para cerrarlo.
 */
export function openModal({ title, wide = false, render, onClose }) {
    const root = document.getElementById('modal-root');
    const previousFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
        <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
            <div class="modal__header">
                <h3>${esc(title)}</h3>
                <button class="modal__close" type="button" aria-label="Cerrar">${icon('x', 20)}</button>
            </div>
            <div class="modal__body"></div>
        </div>`;
    let closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        document.removeEventListener('keydown', onKey);
        backdrop.classList.add('is-closing');
        setTimeout(() => backdrop.remove(), 180);
        if (previousFocus && previousFocus.focus) previousFocus.focus();
        if (onClose) onClose();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    backdrop.querySelector('.modal__close').addEventListener('click', close);
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', onKey);
    root.appendChild(backdrop);
    render(backdrop.querySelector('.modal__body'), close);
    const first = backdrop.querySelector('.modal__body input:not([type=hidden]), .modal__body select');
    if (first) first.focus({ preventScroll: true });
    return close;
}

/** Confirmación con modal propio (sin window.confirm). Devuelve una promesa con true/false. */
export function confirmDialog(message, { title = 'Confirmar', confirmText = 'Confirmar', danger = false, detail = '' } = {}) {
    return new Promise((resolve) => {
        let answered = false;
        openModal({
            title,
            onClose: () => { if (!answered) resolve(false); },
            render(body, close) {
                body.innerHTML = `
                    <p>${esc(message)}</p>
                    ${detail ? `<div class="callout ${danger ? 'callout--warning' : ''}">${icon('info', 18)}<span>${esc(detail)}</span></div>` : ''}
                    <div class="form-actions">
                        <button class="btn btn--ghost" type="button" data-no>Volver</button>
                        <button class="btn ${danger ? 'btn--danger-solid' : 'btn--primary'}" type="button" data-yes>${esc(confirmText)}</button>
                    </div>`;
                body.querySelector('[data-no]').onclick = () => { answered = true; resolve(false); close(); };
                const yes = body.querySelector('[data-yes]');
                yes.onclick = () => { answered = true; resolve(true); close(); };
                yes.focus();
            },
        });
    });
}

// ---------------------------------------------------------------- formularios

/**
 * Genera los campos de un formulario. Tipos: text, email, password, number, time, date, select,
 * checkbox y checks (varias casillas tipo chip). {@code options} es [{value, label}].
 */
export function renderFields(fields, values = {}) {
    return fields.map((f) => {
        const value = values[f.name] ?? f.default ?? '';
        const req = f.required ? 'required' : '';
        const attrs = `name="${esc(f.name)}" ${req} ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''}`;
        const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
        if (f.type === 'checkbox') {
            const checked = (values[f.name] ?? f.default ?? true) ? 'checked' : '';
            return `<label class="field field--check"><input type="checkbox" name="${esc(f.name)}" ${checked}><span>${esc(f.label)}</span></label>`;
        }
        if (f.type === 'checks') {
            const selected = new Set((values[f.name] || []).map(String));
            const boxes = (f.options || []).map((o) =>
                `<label class="check-chip"><input type="checkbox" name="${esc(f.name)}" value="${esc(o.value)}" ${selected.has(String(o.value)) ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('');
            return `<div class="field" style="grid-column:1/-1"><span>${esc(f.label)}</span><div class="checks">${boxes || '<span class="muted">Sin opciones</span>'}</div>${hint}</div>`;
        }
        if (f.type === 'select') {
            const opts = (f.options || []).map((o) =>
                `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
            const empty = f.required ? '' : `<option value="">${esc(f.emptyLabel || 'Todos')}</option>`;
            return `<label class="field"><span>${esc(f.label)}</span><select ${attrs}>${empty}${opts}</select>${hint}</label>`;
        }
        const v = f.type === 'time' ? String(value).slice(0, 5) : value;
        return `<label class="field"><span>${esc(f.label)}</span><input type="${f.type || 'text'}" value="${esc(v)}" ${attrs}>${hint}</label>`;
    }).join('');
}

/** Lee los valores del formulario según la definición de campos (números y listas ya convertidos). */
export function readFields(form, fields) {
    const data = {};
    for (const f of fields) {
        if (f.type === 'checkbox') {
            data[f.name] = form.querySelector(`[name="${f.name}"]`).checked;
        } else if (f.type === 'checks') {
            data[f.name] = [...form.querySelectorAll(`[name="${f.name}"]:checked`)].map((i) => Number(i.value));
        } else {
            const raw = form.querySelector(`[name="${f.name}"]`).value.trim();
            if (raw === '') data[f.name] = null;
            else if (f.type === 'number' || f.numeric) data[f.name] = Number(raw);
            else data[f.name] = raw;
        }
    }
    return data;
}

/** Formulario en modal: muestra los errores de la API dentro del modal sin cerrarlo. */
export function formModal({ title, fields, values, submitText = 'Guardar', onSubmit, wide, intro = '', onRender }) {
    openModal({
        title,
        wide,
        render(body, close) {
            body.innerHTML = `
                ${intro ? `<p class="muted">${esc(intro)}</p>` : ''}
                <form class="form" novalidate>
                    <div class="form-grid">${renderFields(fields, values)}</div>
                    <p class="form-error" hidden></p>
                    <div class="form-actions">
                        <button class="btn btn--ghost" type="button" data-cancel>Cancelar</button>
                        <button class="btn btn--primary" type="submit">${esc(submitText)}</button>
                    </div>
                </form>`;
            const form = body.querySelector('form');
            const errorBox = body.querySelector('.form-error');
            body.querySelector('[data-cancel]').onclick = close;
            if (onRender) onRender(form);
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                errorBox.hidden = true;
                try {
                    await withLoading(form.querySelector('[type="submit"]'), () => onSubmit(readFields(form, fields)));
                    close();
                } catch (error) {
                    showFormError(errorBox, error);
                }
            });
        },
    });
}

/**
 * Tabla. {@code columns}: [{label, render(row), className}]. Cada celda lleva data-label para que en móvil
 * la tabla se muestre como tarjetas (ver la media query de styles.css).
 */
export function table(columns, rows, empty = { title: 'No hay registros' }) {
    if (!rows.length) {
        const e = typeof empty === 'string' ? { title: empty } : empty;
        return emptyState(e.title, e.text, e.icon);
    }
    const head = columns.map((c) => `<th class="${c.className || ''}">${esc(c.label)}</th>`).join('');
    const body = rows.map((row) => `<tr>${columns.map((c) =>
        `<td class="${c.className || ''}" ${c.label ? `data-label="${esc(c.label)}"` : ''}>${c.render(row)}</td>`).join('')}</tr>`).join('');
    return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}
