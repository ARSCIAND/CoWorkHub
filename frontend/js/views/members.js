import { api } from '../api.js';
import { icon } from '../icons.js';
import { badge, confirmDialog, esc, formModal, table, toast, toastError } from '../ui.js';
import { showConsumption } from './consumption.js';

/** Vista de miembros (ADMIN y RECEPTIONIST). Usa los filtros ?nombre y ?estado de la API. */
export async function renderMembers(ctx) {
    ctx.setTitle('Miembros');
    ctx.setActions(`<button class="btn btn--primary" data-new>${icon('plus', 17)} Registrar miembro</button>`);

    const filters = { nombre: '', estado: '' };
    const plans = await api.list('planes');
    const planOptions = plans.map((p) => ({ value: p.id, label: `${p.name} · ${p.includedHoursPerMonth} h/mes` }));

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
        <div class="segmented" role="group" aria-label="Filtrar por estado" data-status>
            <button type="button" data-s="" aria-pressed="true">Todos</button>
            <button type="button" data-s="ACTIVE" aria-pressed="false">Activos</button>
            <button type="button" data-s="SUSPENDED" aria-pressed="false">Suspendidos</button>
        </div>
        <div class="toolbar">
            <label class="field"><span>Buscar por nombre</span>
                <span class="input-icon">${icon('search', 16)}<input data-search placeholder="Ej. Ana" autocomplete="off"></span>
            </label>
            <span class="toolbar__spacer"></span>
            <span class="toolbar__count" data-count></span>
        </div>
        <div data-list></div>`;
    ctx.view.replaceChildren(card);

    const list = card.querySelector('[data-list]');
    const count = card.querySelector('[data-count]');

    ctx.actions.querySelector('[data-new]').onclick = () => formModal({
        title: 'Registrar miembro',
        intro: 'Se crea el miembro y su usuario para que pueda iniciar sesión y reservar.',
        fields: [
            { name: 'fullName', label: 'Nombre completo', required: true },
            { name: 'documentNumber', label: 'Documento', required: true },
            { name: 'email', label: 'Email', type: 'email', required: true },
            { name: 'planId', label: 'Plan', type: 'select', options: planOptions, required: true, numeric: true },
            { name: 'username', label: 'Usuario', required: true },
            { name: 'password', label: 'Contraseña', type: 'password', required: true, hint: 'Mínimo 6 caracteres' },
        ],
        submitText: 'Registrar',
        async onSubmit(data) {
            await api.create('miembros', data);
            toast('Miembro registrado', 'success', `Usuario: ${data.username}`);
            load();
        },
    });

    async function load() {
        list.innerHTML = '<div class="skeleton">' + '<div class="skeleton__line"></div>'.repeat(5) + '</div>';
        try {
            const rows = await api.list('miembros', filters);
            count.textContent = `${rows.length} ${rows.length === 1 ? 'miembro' : 'miembros'}`;
            list.innerHTML = table([
                {
                    label: 'Miembro', render: (m) => `
                        <div class="cell-with-icon">
                            <span class="avatar" style="width:2.1rem;height:2.1rem;font-size:.85rem">${esc(m.fullName.slice(0, 1))}</span>
                            <div><span class="cell-main">${esc(m.fullName)}</span><span class="cell-sub">${esc(m.email)}</span></div>
                        </div>`,
                },
                { label: 'Documento', render: (m) => esc(m.documentNumber) },
                { label: 'Plan', render: (m) => `<span class="tag">${esc(m.planName)}</span>` },
                { label: 'Usuario', render: (m) => (m.username ? esc(m.username) : '<span class="muted">sin cuenta</span>') },
                { label: 'Estado', render: (m) => badge(m.status) },
                {
                    label: '', className: 'actions', render: (m) => `
                        <button class="btn btn--sm btn--ghost" data-act="consumo" data-id="${m.id}">${icon('gauge', 15)} Consumo</button>
                        <button class="btn btn--sm btn--ghost" data-act="edit" data-id="${m.id}" data-tooltip="Editar" aria-label="Editar">${icon('edit', 15)}</button>
                        ${m.status === 'ACTIVE'
                            ? `<button class="btn btn--sm btn--ghost" data-act="suspend" data-id="${m.id}" data-tooltip="Suspender" aria-label="Suspender">${icon('pause', 15)}</button>`
                            : `<button class="btn btn--sm btn--ghost" data-act="activate" data-id="${m.id}" data-tooltip="Activar" aria-label="Activar">${icon('play', 15)}</button>`}
                        <button class="btn btn--sm btn--ghost btn--danger" data-act="delete" data-id="${m.id}" data-tooltip="Eliminar" aria-label="Eliminar">${icon('trash', 15)}</button>`,
                },
            ], rows, { title: 'No hay miembros con ese filtro', text: 'Cambia la búsqueda o el estado.', icon: 'users' });
            list.querySelectorAll('[data-act]').forEach((b) => {
                b.onclick = () => act(b.dataset.act, rows.find((m) => String(m.id) === b.dataset.id));
            });
        } catch (error) {
            list.innerHTML = `<div class="empty">${esc(error.message)}</div>`;
        }
    }

    card.querySelectorAll('[data-s]').forEach((b) => {
        b.onclick = () => {
            filters.estado = b.dataset.s;
            card.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
            load();
        };
    });
    // Búsqueda mientras se escribe, con una pequeña espera para no llamar a la API en cada tecla
    let timer;
    card.querySelector('[data-search]').addEventListener('input', (e) => {
        clearTimeout(timer);
        timer = setTimeout(() => { filters.nombre = e.target.value.trim(); load(); }, 300);
    });

    async function act(action, member) {
        try {
            if (action === 'consumo') {
                showConsumption(member.id, member.fullName);
            } else if (action === 'edit') {
                formModal({
                    title: `Editar a ${member.fullName}`,
                    fields: [
                        { name: 'fullName', label: 'Nombre completo', required: true },
                        { name: 'email', label: 'Email', type: 'email', required: true },
                        { name: 'planId', label: 'Plan', type: 'select', options: planOptions, required: true, numeric: true },
                    ],
                    values: member,
                    submitText: 'Guardar cambios',
                    async onSubmit(data) {
                        await api.update('miembros', member.id, data);
                        toast('Miembro actualizado', 'success');
                        load();
                    },
                });
            } else if (action === 'suspend') {
                const ok = await confirmDialog(`¿Suspender a ${member.fullName}?`, {
                    title: 'Suspender miembro', confirmText: 'Suspender', danger: true,
                    detail: 'No podrá crear nuevas reservas hasta que lo actives de nuevo. Sus reservas actuales se mantienen.',
                });
                if (!ok) return;
                await api.suspendMember(member.id);
                toast(`${member.fullName} quedó suspendido`, 'success');
                load();
            } else if (action === 'activate') {
                await api.activateMember(member.id);
                toast(`${member.fullName} está activo de nuevo`, 'success');
                load();
            } else if (action === 'delete') {
                const ok = await confirmDialog(`¿Eliminar a ${member.fullName} y su cuenta?`, {
                    title: 'Eliminar miembro', confirmText: 'Eliminar', danger: true,
                    detail: 'No se puede deshacer. Un miembro con reservas no se puede eliminar.',
                });
                if (!ok) return;
                await api.remove('miembros', member.id);
                toast('Miembro eliminado', 'success');
                load();
            }
        } catch (error) {
            toastError(error);
        }
    }

    await load();
}
