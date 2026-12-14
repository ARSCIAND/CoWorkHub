import { api } from '../api.js';
import { icon, inlineIcon, roomIcon } from '../icons.js';
import { ROOM_TYPES, badge, confirmDialog, esc, fmtMoney, formModal, table, toast, toastError } from '../ui.js';

const time = (t) => esc(String(t).slice(0, 5));
const toMin = (t) => { const [h, m] = String(t).slice(0, 5).split(':').map(Number); return h * 60 + m; };
const adminButtons = (r) => `
    <button class="btn btn--sm btn--ghost" data-edit="${r.id}">${icon('edit', 15)} Editar</button>
    <button class="btn btn--sm btn--ghost btn--danger" data-del="${r.id}" data-tooltip="Eliminar" aria-label="Eliminar">${icon('trash', 15)}</button>`;

/** ¿La sede está abierta ahora? Devuelve el estado y cuánto falta para el cambio. */
function openState(location) {
    const d = new Date();
    const now = d.getHours() * 60 + d.getMinutes();
    const open = toMin(location.openingTime);
    const close = toMin(location.closingTime);
    if (now >= open && now < close) {
        const left = close - now;
        return { open: true, text: left <= 60 ? `Abierta · cierra en ${left} min` : `Abierta · hasta las ${time(location.closingTime)}` };
    }
    return { open: false, text: `Cerrada · abre a las ${time(location.openingTime)}` };
}
const withIcon = (ic, main, sub = '') =>
    `<div class="cell-with-icon"><span class="cell-icon">${icon(ic, 17)}</span><div><span class="cell-main">${main}</span>${sub ? `<span class="cell-sub">${sub}</span>` : ''}</div></div>`;

/**
 * Definición de cada catálogo: columnas de la tabla, campos del formulario y texto de ayuda.
 * Las opciones que dependen de otros catálogos se cargan con {@code loadOptions}.
 */
export const CATALOGS = {
    sedes: {
        title: 'Sedes', singular: 'sede', icon: 'pin', female: true,
        searchText: (r) => `${r.name} ${r.city} ${r.address}`,
        columns: [
            { label: 'Sede', render: (r) => withIcon('building', esc(r.name), esc(r.address)) },
            { label: 'Ciudad', render: (r) => esc(r.city) },
            { label: 'Horario', render: (r) => `<span class="tag">${inlineIcon('clock', 12)} ${time(r.openingTime)} – ${time(r.closingTime)}</span>` },
        ],
        fields: () => [
            { name: 'name', label: 'Nombre', required: true, placeholder: 'Sede Norte' },
            { name: 'city', label: 'Ciudad', required: true },
            { name: 'address', label: 'Dirección', required: true },
            { name: 'openingTime', label: 'Abre', type: 'time', required: true },
            { name: 'closingTime', label: 'Cierra', type: 'time', required: true },
        ],
        /** Tarjetas: estado abierta/cerrada en vivo, barra del horario, salas y accesos rápidos. */
        async loadExtra() {
            const rooms = await api.list('salas');
            return { rooms };
        },
        cards: (rows, { isAdmin, extra }) => rows.map((r, i) => {
            const st = openState(r);
            const rooms = extra.rooms.filter((s) => s.locationId === r.id);
            const active = rooms.filter((s) => s.active);
            const from = (toMin(r.openingTime) / 1440) * 100;
            const width = ((toMin(r.closingTime) - toMin(r.openingTime)) / 1440) * 100;
            return `
            <article class="card place-card" style="--i:${i}">
                <div class="place-card__head">
                    <span class="place-card__icon">${icon('building', 22)}</span>
                    <div><h3>${esc(r.name)}</h3><p class="muted">${inlineIcon('pin', 13)} ${esc(r.address)}, ${esc(r.city)}</p></div>
                    <span class="live ${st.open ? 'live--on' : ''}">${esc(st.text)}</span>
                </div>
                <div class="place-card__hours" title="Horario de ${time(r.openingTime)} a ${time(r.closingTime)}">
                    <div class="place-card__track"><span style="left:${from}%;width:${width}%"></span></div>
                    <div class="place-card__ticks"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
                </div>
                <dl class="place-card__facts">
                    <div><dt>Salas activas</dt><dd>${active.length}<small> de ${rooms.length}</small></dd></div>
                    <div><dt>Capacidad total</dt><dd>${active.reduce((s, x) => s + x.capacity, 0)}<small> pers.</small></dd></div>
                    <div><dt>Abierta al día</dt><dd>${Math.round((toMin(r.closingTime) - toMin(r.openingTime)) / 6) / 10}<small> h</small></dd></div>
                </dl>
                <div class="place-card__rooms">${rooms.map((s) => `<span class="tag ${s.active ? '' : 'tag--off'}">${esc(s.name)}</span>`).join('') || '<span class="muted">Sin salas todavía</span>'}</div>
                <footer class="place-card__actions">
                    <a class="btn btn--sm btn--primary" href="#/nueva-reserva?sede=${r.id}">${icon('plus', 15)} Reservar aquí</a>
                    <a class="btn btn--sm" href="#/agenda?sede=${r.id}">${icon('agenda', 15)} Ver agenda</a>
                    ${isAdmin ? `<span class="place-card__admin">${adminButtons(r)}</span>` : ''}
                </footer>
            </article>`;
        }).join(''),
    },
    salas: {
        title: 'Salas', singular: 'sala', icon: 'door', female: true, filter: true,
        searchText: (r) => `${r.name} ${r.locationName} ${ROOM_TYPES[r.type]}`,
        columns: [
            { label: 'Sala', render: (r) => withIcon(roomIcon(r.type), esc(r.name), `${esc(ROOM_TYPES[r.type] || r.type)} · ${esc(r.locationName)}`) },
            { label: 'Capacidad', className: 'num', render: (r) => `${esc(r.capacity)} ${inlineIcon('users', 13)}` },
            { label: 'Tarifa / hora', className: 'num', render: (r) => fmtMoney(r.hourlyRate) },
            { label: 'Equipamiento', render: (r) => r.equipment.map((e) => `<span class="tag">${esc(e.name)}</span>`).join('') || '<span class="muted">—</span>' },
            { label: 'Estado', render: (r) => (r.active ? badge('active', 'Activa') : badge('inactive', 'Inactiva')) },
        ],
        async loadOptions() {
            const [sedes, equipment] = await Promise.all([api.list('sedes'), api.list('equipamientos')]);
            return {
                sedes: sedes.map((s) => ({ value: s.id, label: s.name })),
                equipment: equipment.map((e) => ({ value: e.id, label: e.name })),
            };
        },
        fields: (opts) => [
            { name: 'name', label: 'Nombre', required: true },
            { name: 'locationId', label: 'Sede', type: 'select', options: opts.sedes, required: true, numeric: true },
            { name: 'type', label: 'Tipo', type: 'select', required: true, options: Object.entries(ROOM_TYPES).map(([value, label]) => ({ value, label })) },
            { name: 'capacity', label: 'Capacidad', type: 'number', min: 1, required: true },
            { name: 'hourlyRate', label: 'Tarifa por hora', type: 'number', min: 0, step: '100', required: true, hint: 'Se cobra solo por horas que excedan el plan' },
            { name: 'active', label: 'Activa (se puede reservar)', type: 'checkbox' },
            { name: 'equipmentIds', label: 'Equipamiento', type: 'checks', options: opts.equipment },
        ],
        toForm: (r) => ({ ...r, equipmentIds: r.equipment.map((e) => e.id) }),
    },
    equipamientos: {
        title: 'Equipamiento', singular: 'equipamiento', icon: 'tool',
        searchText: (r) => r.name,
        columns: [{ label: 'Nombre', render: (r) => withIcon('tool', esc(r.name)) }],
        fields: () => [{ name: 'name', label: 'Nombre', required: true, placeholder: 'Proyector' }],
    },
    'servicios-adicionales': {
        title: 'Servicios adicionales', singular: 'servicio', icon: 'coffee',
        searchText: (r) => r.name,
        columns: [
            { label: 'Servicio', render: (r) => withIcon('coffee', esc(r.name)) },
            { label: 'Precio unitario', className: 'num', render: (r) => `<span class="cell-main">${fmtMoney(r.unitPrice)}</span>` },
        ],
        fields: () => [
            { name: 'name', label: 'Nombre', required: true },
            { name: 'unitPrice', label: 'Precio unitario', type: 'number', min: 0, step: '100', required: true },
        ],
    },
    planes: {
        title: 'Planes de membresía', singular: 'plan', icon: 'star',
        searchText: (r) => r.name,
        columns: [
            { label: 'Plan', render: (r) => withIcon('star', esc(r.name), `${esc(r.includedHoursPerMonth)} horas al mes`) },
            { label: 'Descuento extra', className: 'num', render: (r) => `${esc(Number(r.overageDiscount))} %` },
            { label: 'Reservas activas', className: 'num', render: (r) => `hasta ${esc(r.maxActiveBookings)}` },
        ],
        fields: () => [
            { name: 'name', label: 'Nombre', required: true },
            { name: 'includedHoursPerMonth', label: 'Horas incluidas por mes', type: 'number', min: 0, required: true },
            { name: 'overageDiscount', label: 'Descuento horas extra (%)', type: 'number', min: 0, max: 100, step: '0.5', required: true },
            { name: 'maxActiveBookings', label: 'Máximo de reservas activas', type: 'number', min: 1, required: true },
        ],
        /** Tarjetas tipo "precios": se comparan de un vistazo; se marca el plan del miembro o el más usado. */
        async loadExtra(ctx) {
            if (ctx.session.role === 'MEMBER') {
                const me = ctx.session.memberId ? await api.get('miembros', ctx.session.memberId).catch(() => null) : null;
                return { myPlanId: me ? me.planId : null, members: null };
            }
            const members = await api.list('miembros').catch(() => []);
            return { myPlanId: null, members };
        },
        cards: (rows, { isAdmin, extra }) => {
            const maxHours = Math.max(...rows.map((p) => p.includedHoursPerMonth), 1);
            const counts = extra.members
                ? Object.fromEntries(rows.map((p) => [p.id, extra.members.filter((m) => m.planId === p.id).length])) : null;
            // "El más usado" solo si un plan tiene estrictamente más miembros que los demás
            const top = counts ? Math.max(...Object.values(counts)) : 0;
            const leaders = counts ? rows.filter((p) => counts[p.id] === top) : [];
            const popular = top > 0 && leaders.length === 1 ? leaders[0] : null;
            return rows.map((p, i) => {
                const mine = extra.myPlanId === p.id;
                const flag = mine ? 'Tu plan' : (popular && popular.id === p.id ? 'El más usado' : '');
                return `
                <article class="card plan-card ${flag ? 'plan-card--featured' : ''}" style="--i:${i}">
                    ${flag ? `<span class="plan-card__flag">${icon(mine ? 'check' : 'star', 13)} ${flag}</span>` : ''}
                    <header><span class="plan-card__icon">${icon('star', 20)}</span><h3>${esc(p.name)}</h3></header>
                    <div class="plan-card__hero"><strong>${esc(p.includedHoursPerMonth)}</strong><span>horas incluidas<br>cada mes</span></div>
                    <div class="plan-card__meter"><span style="--w:${(p.includedHoursPerMonth / maxHours) * 100}%"></span></div>
                    <ul class="plan-card__features">
                        <li>${icon('check', 16)} <span><b>${esc(Number(p.overageDiscount))} %</b> de descuento en horas extra</span></li>
                        <li>${icon('check', 16)} <span>Hasta <b>${esc(p.maxActiveBookings)}</b> reservas activas a la vez</span></li>
                        <li>${icon('check', 16)} <span>Cancelación sin costo con 24 h</span></li>
                    </ul>
                    ${counts || isAdmin ? `<footer class="plan-card__foot">
                        ${counts ? `<span class="muted">${inlineIcon('users', 13)} ${counts[p.id]} ${counts[p.id] === 1 ? 'miembro' : 'miembros'}</span>` : '<span></span>'}
                        ${isAdmin ? `<span>${adminButtons(p)}</span>` : ''}
                    </footer>` : ''}
                </article>`;
            }).join('');
        },
    },
};

/** Vista de un catálogo: búsqueda instantánea y, para ADMIN, crear, editar y eliminar. */
export async function renderCatalog(resource, ctx) {
    const def = CATALOGS[resource];
    const isAdmin = ctx.session.role === 'ADMIN';
    const nueva = def.female ? 'Nueva' : 'Nuevo';
    const state = { sede: '', text: '' };

    ctx.setTitle(def.title);
    if (isAdmin) {
        ctx.setActions(`<button class="btn btn--primary" data-new>${icon('plus', 17)} ${nueva} ${esc(def.singular)}</button>`);
        ctx.actions.querySelector('[data-new]').onclick = () => openForm();
    }

    const sedes = def.filter ? await api.list('sedes') : [];
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
        <div class="toolbar">
            <label class="field"><span>Buscar</span>
                <span class="input-icon">${icon('search', 16)}<input data-search placeholder="Escribe para filtrar…" autocomplete="off"></span>
            </label>
            ${def.filter ? `<label class="field"><span>Sede</span>
                <select data-sede><option value="">Todas</option>${sedes.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>` : ''}
            <span class="toolbar__spacer"></span>
            <span class="toolbar__count" data-count></span>
        </div>
        <div data-list></div>`;
    ctx.view.replaceChildren(card);
    if (!isAdmin) {
        const note = document.createElement('p');
        note.className = 'muted';
        note.style.fontSize = '.85rem';
        note.innerHTML = `${inlineIcon('info', 14)} Solo el administrador puede modificar este catálogo.`;
        ctx.view.appendChild(note);
    }

    const list = card.querySelector('[data-list]');
    const count = card.querySelector('[data-count]');
    let rows = [];
    let extra = {};

    function paint() {
        const text = state.text.toLowerCase();
        const visible = rows.filter((r) => !text || def.searchText(r).toLowerCase().includes(text));
        count.textContent = `${visible.length} de ${rows.length}`;
        const columns = [...def.columns];
        if (isAdmin) {
            columns.push({
                label: '', className: 'actions',
                render: (r) => `<button class="btn btn--sm btn--ghost" data-edit="${r.id}">${icon('edit', 15)} Editar</button><button class="btn btn--sm btn--ghost btn--danger" data-del="${r.id}" data-tooltip="Eliminar" aria-label="Eliminar">${icon('trash', 15)}</button>`,
            });
        }
        if (def.cards && visible.length) {
            list.innerHTML = `<div class="catalog-grid">${def.cards(visible, { isAdmin, extra })}</div>`;
        } else list.innerHTML = table(columns, visible, rows.length
            ? { title: 'Sin resultados', text: 'Ningún registro coincide con la búsqueda.', icon: 'search' }
            : { title: `Aún no hay ${def.title.toLowerCase()}`, text: isAdmin ? `Crea el primero con «${nueva} ${def.singular}».` : '', icon: def.icon });
        list.querySelectorAll('[data-edit]').forEach((b) => {
            b.onclick = () => openForm(rows.find((r) => String(r.id) === b.dataset.edit));
        });
        list.querySelectorAll('[data-del]').forEach((b) => {
            b.onclick = () => remove(rows.find((r) => String(r.id) === b.dataset.del));
        });
    }

    async function load() {
        try {
            [rows, extra] = await Promise.all([
                api.list(resource, def.filter ? { sedeId: state.sede } : undefined),
                def.loadExtra ? def.loadExtra(ctx).catch(() => ({})) : {},
            ]);
            paint();
        } catch (error) {
            list.innerHTML = `<div class="empty">${esc(error.message)}</div>`;
        }
    }

    card.querySelector('[data-search]').addEventListener('input', (e) => { state.text = e.target.value.trim(); paint(); });
    const sedeSelect = card.querySelector('[data-sede]');
    if (sedeSelect) sedeSelect.onchange = () => { state.sede = sedeSelect.value; load(); };

    async function openForm(row) {
        try {
            const options = def.loadOptions ? await def.loadOptions() : {};
            const values = row ? (def.toForm ? def.toForm(row) : row) : {};
            formModal({
                title: row ? `Editar ${def.singular}` : `${nueva} ${def.singular}`,
                fields: def.fields(options),
                values,
                wide: resource === 'salas',
                submitText: row ? 'Guardar cambios' : 'Crear',
                async onSubmit(data) {
                    if (row) await api.update(resource, row.id, data);
                    else await api.create(resource, data);
                    toast(row ? 'Cambios guardados' : `${def.singular[0].toUpperCase()}${def.singular.slice(1)} ${def.female ? 'creada' : 'creado'}`, 'success');
                    load();
                },
            });
        } catch (error) {
            toastError(error);
        }
    }

    async function remove(row) {
        const ok = await confirmDialog(`¿Eliminar "${row.name}"?`, {
            title: `Eliminar ${def.singular}`, confirmText: 'Eliminar', danger: true,
            detail: 'Esta acción no se puede deshacer. Si el registro está en uso, el sistema no permitirá eliminarlo.',
        });
        if (!ok) return;
        try {
            await api.remove(resource, row.id);
            toast('Registro eliminado', 'success');
            load();
        } catch (error) {
            toastError(error);
        }
    }

    await load();
}
