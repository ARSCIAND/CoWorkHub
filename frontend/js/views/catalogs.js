import { api } from '../api.js';
import { icon, inlineIcon, roomIcon } from '../icons.js';
import { ROOM_TYPES, badge, confirmDialog, esc, fmtMoney, formModal, table, toast, toastError } from '../ui.js';
import { heroElement, setHeroStats } from '../hero.js';
import { art, equipmentArt, serviceArt } from '../illustrations.js';

/** Fila de "asientos": un cuadrito por persona (hasta 12) para ver la capacidad de un vistazo. */
const seats = (n) => `<span class="seats" aria-hidden="true">${'<i></i>'.repeat(Math.min(n, 12))}${n > 12 ? `<em>+${n - 12}</em>` : ''}</span>`;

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
        heroStats: (rows, extra) => [
            { icon: 'pin', value: rows.length, label: rows.length === 1 ? 'sede' : 'sedes' },
            { icon: 'check', value: rows.filter((r) => openState(r).open).length, label: 'abiertas ahora' },
            { icon: 'door', value: (extra.rooms || []).filter((s) => s.active).length, label: 'salas activas' },
        ],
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
        chips: [{ value: '', label: 'Todas' }, ...Object.entries(ROOM_TYPES).map(([value, label]) => ({ value, label, icon: roomIcon(value) }))],
        chipMatch: (r, v) => !v || r.type === v,
        heroStats: (rows) => [
            { icon: 'door', value: rows.length, label: rows.length === 1 ? 'espacio' : 'espacios' },
            { icon: 'check', value: rows.filter((r) => r.active).length, label: 'disponibles' },
            { icon: 'users', value: rows.filter((r) => r.active).reduce((s, r) => s + r.capacity, 0), label: 'puestos en total' },
        ],
        cards: (rows, { isAdmin }) => rows.map((r, i) => `
            <article class="card room-tile room-tile--${esc(r.type)} ${r.active ? '' : 'is-off'}" style="--i:${i}">
                <div class="room-tile__art">
                    ${art(r.type)}
                    <span class="room-tile__type">${icon(roomIcon(r.type), 14)} ${esc(ROOM_TYPES[r.type] || r.type)}</span>
                    ${r.active ? '' : '<span class="room-tile__off">No disponible</span>'}
                </div>
                <div class="room-tile__body">
                    <div><h3>${esc(r.name)}</h3><span class="muted room-tile__place">${inlineIcon('pin', 12)} ${esc(r.locationName)}</span></div>
                    <div class="room-tile__capacity">${seats(r.capacity)}<span><b>${esc(r.capacity)}</b> ${r.capacity === 1 ? 'persona' : 'personas'}</span></div>
                    <div class="room-tile__equip">${r.equipment.map((e) => `<span class="tag">${esc(e.name)}</span>`).join('') || '<span class="muted">Sin equipamiento</span>'}</div>
                </div>
                <footer class="room-tile__foot">
                    <div class="room-tile__price"><small>Tarifa por hora</small><strong>${fmtMoney(r.hourlyRate)}</strong></div>
                    ${r.active ? `<a class="btn btn--sm btn--primary" href="#/nueva-reserva?sede=${r.locationId}">${icon('plus', 15)} Reservar</a>` : ''}
                    ${isAdmin ? `<span class="room-tile__admin">${adminButtons(r)}</span>` : ''}
                </footer>
            </article>`).join(''),
    },
    equipamientos: {
        title: 'Equipamiento', singular: 'equipamiento', icon: 'tool',
        searchText: (r) => r.name,
        columns: [{ label: 'Nombre', render: (r) => withIcon('tool', esc(r.name)) }],
        fields: () => [{ name: 'name', label: 'Nombre', required: true, placeholder: 'Proyector' }],
        async loadExtra() { return { rooms: await api.list('salas') }; },
        heroStats: (rows, extra) => [
            { icon: 'tool', value: rows.length, label: rows.length === 1 ? 'tipo de equipo' : 'tipos de equipo' },
            { icon: 'door', value: (extra.rooms || []).filter((s) => s.equipment.length).length, label: 'salas equipadas' },
        ],
        cards: (rows, { isAdmin, extra }) => rows.map((e, i) => {
            const rooms = (extra.rooms || []).filter((s) => s.equipment.some((x) => x.id === e.id));
            return `
            <article class="card item-tile" style="--i:${i}">
                <div class="item-tile__art">${equipmentArt(e.name)}</div>
                <div class="item-tile__body">
                    <h3>${esc(e.name)}</h3>
                    <p class="muted">${rooms.length ? `Está en <b>${rooms.length}</b> ${rooms.length === 1 ? 'sala' : 'salas'}` : 'Aún no está en ninguna sala'}</p>
                    <div>${rooms.map((s) => `<span class="tag ${s.active ? '' : 'tag--off'}">${esc(s.name)}</span>`).join('')}</div>
                </div>
                ${isAdmin ? `<footer class="item-tile__foot">${adminButtons(e)}</footer>` : ''}
            </article>`;
        }).join(''),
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
        heroStats: (rows) => rows.length ? [
            { icon: 'coffee', value: rows.length, label: rows.length === 1 ? 'servicio' : 'servicios' },
            { icon: 'money', value: fmtMoney(Math.min(...rows.map((r) => Number(r.unitPrice)))), label: 'desde' },
        ] : [],
        cards: (rows, { isAdmin }) => rows.map((s, i) => `
            <article class="card item-tile item-tile--service" style="--i:${i}">
                <div class="item-tile__art">${serviceArt(s.name)}</div>
                <div class="item-tile__body">
                    <h3>${esc(s.name)}</h3>
                    <p class="item-tile__price"><strong>${fmtMoney(s.unitPrice)}</strong> <span class="muted">por unidad</span></p>
                </div>
                ${isAdmin ? `<footer class="item-tile__foot">${adminButtons(s)}</footer>` : ''}
            </article>`).join(''),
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
    },
};

/** Vista de un catálogo: búsqueda instantánea y, para ADMIN, crear, editar y eliminar. */
export async function renderCatalog(resource, ctx) {
    const def = CATALOGS[resource];
    const isAdmin = ctx.session.role === 'ADMIN';
    const nueva = def.female ? 'Nueva' : 'Nuevo';
    const VIEW_KEY = `coworkhub.vista.${resource}`;
    const state = { sede: '', text: '', chip: '', view: localStorage.getItem(VIEW_KEY) || 'cards' };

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
            ${def.cards ? `<div class="view-toggle" role="group" aria-label="Forma de ver">
                <button type="button" data-view="cards" data-tooltip="Tarjetas" aria-label="Ver en tarjetas">${icon('grid', 16)}</button>
                <button type="button" data-view="list" data-tooltip="Lista" aria-label="Ver en lista">${icon('list', 16)}</button>
            </div>` : ''}
        </div>
        ${def.chips ? `<div class="type-chips" role="group" aria-label="Filtrar por tipo">${def.chips.map((c) =>
            `<button type="button" class="type-chip" data-chip="${c.value}" aria-pressed="${c.value === ''}">${c.icon ? icon(c.icon, 15) : ''}${esc(c.label)}<span data-chip-count="${c.value}"></span></button>`).join('')}</div>` : ''}
        <div data-list></div>`;
    const hero = heroElement(resource);
    ctx.view.replaceChildren(hero, card);
    card.querySelectorAll('[data-view]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
        b.onclick = () => {
            state.view = b.dataset.view;
            localStorage.setItem(VIEW_KEY, state.view);
            card.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
            paint();
        };
    });
    card.querySelectorAll('[data-chip]').forEach((b) => {
        b.onclick = () => {
            state.chip = b.dataset.chip;
            card.querySelectorAll('[data-chip]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
            paint();
        };
    });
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
        const matching = rows.filter((r) => !text || def.searchText(r).toLowerCase().includes(text));
        const visible = def.chipMatch ? matching.filter((r) => def.chipMatch(r, state.chip)) : matching;
        if (def.chips) {
            card.querySelectorAll('[data-chip-count]').forEach((el) => {
                el.textContent = matching.filter((r) => def.chipMatch(r, el.dataset.chipCount)).length;
            });
        }
        count.textContent = `${visible.length} de ${rows.length}`;
        const columns = [...def.columns];
        if (isAdmin) {
            columns.push({
                label: '', className: 'actions',
                render: (r) => `<button class="btn btn--sm btn--ghost" data-edit="${r.id}">${icon('edit', 15)} Editar</button><button class="btn btn--sm btn--ghost btn--danger" data-del="${r.id}" data-tooltip="Eliminar" aria-label="Eliminar">${icon('trash', 15)}</button>`,
            });
        }
        if (def.cards && visible.length && state.view === 'cards') {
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
            if (def.heroStats) setHeroStats(hero, def.heroStats(rows, extra));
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
