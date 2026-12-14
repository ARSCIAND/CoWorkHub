// Utilidades de interfaz: escape de HTML, formatos, toasts, modales y formularios.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa texto para insertarlo en HTML (evita inyección de código con datos de usuarios). */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const fmtMoney = (value) => money.format(Number(value || 0));

export const fmtDate = (iso) =>
    new Date(iso).toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

export const fmtTime = (iso) => String(iso).slice(11, 16);

export const fmtHours = (value) => `${Number(value).toLocaleString('es-CO', { maximumFractionDigits: 2 })} h`;

export const todayIso = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
};

export const STATUS_LABELS = {
    PENDING: 'Pendiente', CONFIRMED: 'Confirmada', COMPLETED: 'Completada', CANCELLED: 'Cancelada',
    ACTIVE: 'Activo', SUSPENDED: 'Suspendido',
};
export const ROOM_TYPES = { MEETING_ROOM: 'Sala de reuniones', PRIVATE_OFFICE: 'Oficina privada', DESK: 'Escritorio' };
export const ROLE_LABELS = { ADMIN: 'Administrador', RECEPTIONIST: 'Recepción', MEMBER: 'Miembro' };

export const badge = (status) => `<span class="badge badge--${esc(status)}">${esc(STATUS_LABELS[status] || status)}</span>`;

// ---------------------------------------------------------------- toasts

export function toast(message, type = 'info', detail = '') {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.innerHTML = `${esc(message)}${detail ? `<small>${esc(detail)}</small>` : ''}`;
    root.appendChild(el);
    setTimeout(() => el.remove(), type === 'error' ? 6000 : 3500);
}

export function toastError(error) {
    const code = error.codigo ? `Código ${error.codigo}${error.status ? ` · HTTP ${error.status}` : ''}` : '';
    toast(error.message || 'Ocurrió un error', 'error', code);
}

// ---------------------------------------------------------------- modal

/**
 * Abre un modal. {@code render(body, close)} llena el cuerpo; devuelve una función para cerrarlo.
 */
export function openModal({ title, wide = false, render, onClose }) {
    const root = document.getElementById('modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
        <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true">
            <div class="modal__header">
                <h3>${esc(title)}</h3>
                <button class="modal__close" type="button" aria-label="Cerrar">&times;</button>
            </div>
            <div class="modal__body"></div>
        </div>`;
    const close = () => {
        backdrop.remove();
        document.removeEventListener('keydown', onKey);
        if (onClose) onClose();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    backdrop.querySelector('.modal__close').addEventListener('click', close);
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', onKey);
    root.appendChild(backdrop);
    render(backdrop.querySelector('.modal__body'), close);
    const first = backdrop.querySelector('input, select');
    if (first) first.focus();
    return close;
}

/** Confirmación con modal propio (sin window.confirm). Devuelve una promesa con true/false. */
export function confirmDialog(message, { confirmText = 'Confirmar', danger = false } = {}) {
    return new Promise((resolve) => {
        let answered = false;
        openModal({
            title: 'Confirmar',
            onClose: () => { if (!answered) resolve(false); },
            render(body, close) {
                body.innerHTML = `
                    <p>${esc(message)}</p>
                    <div class="form-actions">
                        <button class="btn" type="button" data-no>Cancelar</button>
                        <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" type="button" data-yes>${esc(confirmText)}</button>
                    </div>`;
                body.querySelector('[data-no]').onclick = () => { answered = true; resolve(false); close(); };
                body.querySelector('[data-yes]').onclick = () => { answered = true; resolve(true); close(); };
            },
        });
    });
}

// ---------------------------------------------------------------- formularios

/**
 * Genera los campos de un formulario. Tipos: text, email, password, number, time, date, select,
 * checkbox y checks (varias casillas). {@code options} es [{value, label}].
 */
export function renderFields(fields, values = {}) {
    return fields.map((f) => {
        const value = values[f.name] ?? f.default ?? '';
        const req = f.required ? 'required' : '';
        const attrs = `name="${esc(f.name)}" ${req} ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''}`;
        if (f.type === 'checkbox') {
            const checked = (values[f.name] ?? f.default ?? true) ? 'checked' : '';
            return `<label class="field field--check"><input type="checkbox" name="${esc(f.name)}" ${checked}><span>${esc(f.label)}</span></label>`;
        }
        if (f.type === 'checks') {
            const selected = new Set((values[f.name] || []).map(String));
            const boxes = (f.options || []).map((o) =>
                `<label><input type="checkbox" name="${esc(f.name)}" value="${esc(o.value)}" ${selected.has(String(o.value)) ? 'checked' : ''}> ${esc(o.label)}</label>`).join('');
            return `<div class="field"><span>${esc(f.label)}</span><div class="checks">${boxes || '<span class="muted">Sin opciones</span>'}</div></div>`;
        }
        if (f.type === 'select') {
            const opts = (f.options || []).map((o) =>
                `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
            const empty = f.required ? '' : `<option value="">${esc(f.emptyLabel || 'Todos')}</option>`;
            return `<label class="field"><span>${esc(f.label)}</span><select ${attrs}>${empty}${opts}</select></label>`;
        }
        const v = f.type === 'time' ? String(value).slice(0, 5) : value;
        return `<label class="field"><span>${esc(f.label)}</span><input type="${f.type || 'text'}" value="${esc(v)}" ${attrs}></label>`;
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
export function formModal({ title, fields, values, submitText = 'Guardar', onSubmit, wide }) {
    openModal({
        title,
        wide,
        render(body, close) {
            body.innerHTML = `
                <form class="form" novalidate>
                    <div class="form-grid">${renderFields(fields, values)}</div>
                    <p class="form-error" hidden></p>
                    <div class="form-actions">
                        <button class="btn" type="button" data-cancel>Cancelar</button>
                        <button class="btn btn--primary" type="submit">${esc(submitText)}</button>
                    </div>
                </form>`;
            const form = body.querySelector('form');
            const errorBox = body.querySelector('.form-error');
            body.querySelector('[data-cancel]').onclick = close;
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submit = form.querySelector('[type="submit"]');
                submit.disabled = true;
                errorBox.hidden = true;
                try {
                    await onSubmit(readFields(form, fields));
                    close();
                } catch (error) {
                    errorBox.textContent = `${error.message}${error.codigo ? ` (${error.codigo})` : ''}`;
                    errorBox.hidden = false;
                } finally {
                    submit.disabled = false;
                }
            });
        },
    });
}

/** Tabla simple. {@code columns}: [{label, render(row), className}]. */
export function table(columns, rows, emptyText = 'No hay registros') {
    if (!rows.length) return `<div class="empty">${esc(emptyText)}</div>`;
    const head = columns.map((c) => `<th class="${c.className || ''}">${esc(c.label)}</th>`).join('');
    const body = rows.map((row) =>
        `<tr>${columns.map((c) => `<td class="${c.className || ''}">${c.render(row)}</td>`).join('')}</tr>`).join('');
    return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}
