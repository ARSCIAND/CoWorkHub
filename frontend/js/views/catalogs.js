import { api } from '../api.js';
import { ROOM_TYPES, badge, confirmDialog, esc, fmtMoney, formModal, table, toast, toastError } from '../ui.js';

const time = (t) => esc(String(t).slice(0, 5));

/**
 * Definición de cada catálogo: ruta de la API, columnas de la tabla y campos del formulario.
 * Las opciones que dependen de otros catálogos se cargan con {@code loadOptions}.
 */
export const CATALOGS = {
    sedes: {
        title: 'Sedes',
        singular: 'sede',
        columns: [
            { label: 'Nombre', render: (r) => `<strong>${esc(r.name)}</strong>` },
            { label: 'Ciudad', render: (r) => esc(r.city) },
            { label: 'Dirección', render: (r) => esc(r.address) },
            { label: 'Horario', render: (r) => `${time(r.openingTime)} – ${time(r.closingTime)}` },
        ],
        fields: () => [
            { name: 'name', label: 'Nombre', required: true },
            { name: 'city', label: 'Ciudad', required: true },
            { name: 'address', label: 'Dirección', required: true },
            { name: 'openingTime', label: 'Apertura', type: 'time', required: true },
            { name: 'closingTime', label: 'Cierre', type: 'time', required: true },
        ],
    },
    salas: {
        title: 'Salas',
        singular: 'sala',
        filter: true,
        columns: [
            { label: 'Nombre', render: (r) => `<strong>${esc(r.name)}</strong>` },
            { label: 'Sede', render: (r) => esc(r.locationName) },
            { label: 'Tipo', render: (r) => esc(ROOM_TYPES[r.type] || r.type) },
            { label: 'Capacidad', className: 'num', render: (r) => esc(r.capacity) },
            { label: 'Tarifa / hora', className: 'num', render: (r) => fmtMoney(r.hourlyRate) },
            { label: 'Equipamiento', render: (r) => r.equipment.map((e) => `<span class="tag">${esc(e.name)}</span>`).join('') || '<span class="muted">—</span>' },
            { label: 'Estado', render: (r) => (r.active ? badge('ACTIVE').replace('Activo', 'Activa') : '<span class="badge badge--inactive">Inactiva</span>') },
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
            { name: 'hourlyRate', label: 'Tarifa por hora', type: 'number', min: 0, step: '100', required: true },
            { name: 'active', label: 'Activa (se puede reservar)', type: 'checkbox' },
            { name: 'equipmentIds', label: 'Equipamiento', type: 'checks', options: opts.equipment },
        ],
        toForm: (r) => ({ ...r, equipmentIds: r.equipment.map((e) => e.id) }),
    },
    equipamientos: {
        title: 'Equipamiento',
        singular: 'equipamiento',
        columns: [{ label: 'Nombre', render: (r) => `<strong>${esc(r.name)}</strong>` }],
        fields: () => [{ name: 'name', label: 'Nombre', required: true }],
    },
    'servicios-adicionales': {
        title: 'Servicios adicionales',
        singular: 'servicio',
        columns: [
            { label: 'Nombre', render: (r) => `<strong>${esc(r.name)}</strong>` },
            { label: 'Precio unitario', className: 'num', render: (r) => fmtMoney(r.unitPrice) },
        ],
        fields: () => [
            { name: 'name', label: 'Nombre', required: true },
            { name: 'unitPrice', label: 'Precio unitario', type: 'number', min: 0, step: '100', required: true },
        ],
    },
    planes: {
        title: 'Planes de membresía',
        singular: 'plan',
        columns: [
            { label: 'Nombre', render: (r) => `<strong>${esc(r.name)}</strong>` },
            { label: 'Horas incluidas / mes', className: 'num', render: (r) => esc(r.includedHoursPerMonth) },
            { label: 'Descuento horas extra', className: 'num', render: (r) => `${esc(Number(r.overageDiscount))} %` },
            { label: 'Máx. reservas activas', className: 'num', render: (r) => esc(r.maxActiveBookings) },
        ],
        fields: () => [
            { name: 'name', label: 'Nombre', required: true },
            { name: 'includedHoursPerMonth', label: 'Horas incluidas por mes', type: 'number', min: 0, required: true },
            { name: 'overageDiscount', label: 'Descuento horas extra (%)', type: 'number', min: 0, max: 100, step: '0.5', required: true },
            { name: 'maxActiveBookings', label: 'Máximo de reservas activas', type: 'number', min: 1, required: true },
        ],
    },
};

/** Vista de un catálogo: tabla y, para ADMIN, crear, editar y eliminar. */
export async function renderCatalog(resource, ctx) {
    const def = CATALOGS[resource];
    const isAdmin = ctx.session.role === 'ADMIN';
    let locationFilter = '';

    ctx.setTitle(def.title);
    if (isAdmin) {
        ctx.setActions(`<button class="btn btn--primary" data-new>+ Nueva ${esc(def.singular)}</button>`);
        ctx.actions.querySelector('[data-new]').onclick = () => openForm();
    }

    const container = document.createElement('div');
    container.className = 'card';
    ctx.view.replaceChildren(container);

    let sedes = [];
    if (def.filter) {
        sedes = await api.list('sedes');
    }

    async function load() {
        try {
            const rows = await api.list(resource, def.filter ? { sedeId: locationFilter } : undefined);
            const columns = [...def.columns];
            if (isAdmin) {
                columns.push({
                    label: '', className: 'actions',
                    render: (r) => `<button class="btn btn--sm" data-edit="${r.id}">Editar</button><button class="btn btn--sm btn--danger" data-del="${r.id}">Eliminar</button>`,
                });
            }
            const filterHtml = def.filter ? `
                <div class="card__header">
                    <div class="filters">
                        <label class="field"><span>Sede</span>
                            <select data-filter>
                                <option value="">Todas</option>
                                ${sedes.map((s) => `<option value="${s.id}" ${String(s.id) === locationFilter ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                            </select>
                        </label>
                    </div>
                    <span class="muted">${rows.length} registros</span>
                </div>` : '';
            container.innerHTML = filterHtml + table(columns, rows);
            const filter = container.querySelector('[data-filter]');
            if (filter) filter.onchange = () => { locationFilter = filter.value; load(); };
            container.querySelectorAll('[data-edit]').forEach((b) => {
                b.onclick = () => openForm(rows.find((r) => String(r.id) === b.dataset.edit));
            });
            container.querySelectorAll('[data-del]').forEach((b) => {
                b.onclick = () => remove(rows.find((r) => String(r.id) === b.dataset.del));
            });
        } catch (error) {
            container.innerHTML = `<div class="empty">${esc(error.message)}</div>`;
        }
    }

    async function openForm(row) {
        try {
            const options = def.loadOptions ? await def.loadOptions() : {};
            const values = row ? (def.toForm ? def.toForm(row) : row) : {};
            formModal({
                title: row ? `Editar ${def.singular}` : `Nueva ${def.singular}`,
                fields: def.fields(options),
                values,
                wide: resource === 'salas',
                async onSubmit(data) {
                    if (row) await api.update(resource, row.id, data);
                    else await api.create(resource, data);
                    toast(row ? 'Cambios guardados' : `${def.singular[0].toUpperCase()}${def.singular.slice(1)} creada`, 'success');
                    load();
                },
            });
        } catch (error) {
            toastError(error);
        }
    }

    async function remove(row) {
        if (!(await confirmDialog(`¿Eliminar "${row.name}"? Esta acción no se puede deshacer.`, { confirmText: 'Eliminar', danger: true }))) return;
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
