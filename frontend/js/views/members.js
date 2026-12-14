import { api } from '../api.js';
import { badge, confirmDialog, esc, formModal, table, toast, toastError } from '../ui.js';
import { showConsumption } from './consumption.js';

/** Vista de miembros (ADMIN y RECEPTIONIST). */
export async function renderMembers(ctx) {
    ctx.setTitle('Miembros');
    ctx.setActions('<button class="btn btn--primary" data-new>+ Registrar miembro</button>');

    const filters = { nombre: '', estado: '' };
    const card = document.createElement('div');
    card.className = 'card';
    ctx.view.replaceChildren(card);

    const plans = await api.list('planes');
    const planOptions = plans.map((p) => ({ value: p.id, label: `${p.name} · ${p.includedHoursPerMonth} h/mes` }));

    ctx.actions.querySelector('[data-new]').onclick = () => formModal({
        title: 'Registrar miembro y su usuario',
        fields: [
            { name: 'documentNumber', label: 'Documento', required: true },
            { name: 'fullName', label: 'Nombre completo', required: true },
            { name: 'email', label: 'Email', type: 'email', required: true },
            { name: 'planId', label: 'Plan', type: 'select', options: planOptions, required: true, numeric: true },
            { name: 'username', label: 'Usuario', required: true },
            { name: 'password', label: 'Contraseña', type: 'password', required: true, placeholder: 'mínimo 6 caracteres' },
        ],
        submitText: 'Registrar',
        async onSubmit(data) {
            await api.create('miembros', data);
            toast('Miembro registrado con su usuario', 'success');
            load();
        },
    });

    async function load() {
        try {
            const rows = await api.list('miembros', filters);
            card.innerHTML = `
                <div class="card__header">
                    <form class="filters" data-filters>
                        <label class="field"><span>Nombre</span><input name="nombre" value="${esc(filters.nombre)}" placeholder="Buscar..."></label>
                        <label class="field"><span>Estado</span>
                            <select name="estado">
                                <option value="">Todos</option>
                                <option value="ACTIVE" ${filters.estado === 'ACTIVE' ? 'selected' : ''}>Activos</option>
                                <option value="SUSPENDED" ${filters.estado === 'SUSPENDED' ? 'selected' : ''}>Suspendidos</option>
                            </select>
                        </label>
                        <button class="btn" type="submit">Filtrar</button>
                    </form>
                    <span class="muted">${rows.length} miembros</span>
                </div>
                ${table([
                    { label: 'Documento', render: (m) => esc(m.documentNumber) },
                    { label: 'Nombre', render: (m) => `<strong>${esc(m.fullName)}</strong><br><span class="muted">${esc(m.email)}</span>` },
                    { label: 'Plan', render: (m) => esc(m.planName) },
                    { label: 'Usuario', render: (m) => (m.username ? esc(m.username) : '<span class="muted">sin cuenta</span>') },
                    { label: 'Estado', render: (m) => badge(m.status) },
                    {
                        label: '', className: 'actions', render: (m) => `
                            <button class="btn btn--sm" data-act="consumo" data-id="${m.id}">Consumo</button>
                            <button class="btn btn--sm" data-act="edit" data-id="${m.id}">Editar</button>
                            ${m.status === 'ACTIVE'
                                ? `<button class="btn btn--sm" data-act="suspend" data-id="${m.id}">Suspender</button>`
                                : `<button class="btn btn--sm" data-act="activate" data-id="${m.id}">Activar</button>`}
                            <button class="btn btn--sm btn--danger" data-act="delete" data-id="${m.id}">Eliminar</button>`,
                    },
                ], rows, 'No hay miembros con ese filtro')}`;

            const form = card.querySelector('[data-filters]');
            form.onsubmit = (e) => {
                e.preventDefault();
                filters.nombre = form.nombre.value.trim();
                filters.estado = form.estado.value;
                load();
            };
            form.estado.onchange = () => form.requestSubmit();
            card.querySelectorAll('[data-act]').forEach((b) => {
                b.onclick = () => act(b.dataset.act, rows.find((m) => String(m.id) === b.dataset.id));
            });
        } catch (error) {
            card.innerHTML = `<div class="empty">${esc(error.message)}</div>`;
        }
    }

    async function act(action, member) {
        try {
            if (action === 'consumo') {
                showConsumption(member.id, member.fullName);
            } else if (action === 'edit') {
                formModal({
                    title: `Editar ${member.fullName}`,
                    fields: [
                        { name: 'fullName', label: 'Nombre completo', required: true },
                        { name: 'email', label: 'Email', type: 'email', required: true },
                        { name: 'planId', label: 'Plan', type: 'select', options: planOptions, required: true, numeric: true },
                    ],
                    values: member,
                    async onSubmit(data) {
                        await api.update('miembros', member.id, data);
                        toast('Miembro actualizado', 'success');
                        load();
                    },
                });
            } else if (action === 'suspend') {
                await api.suspendMember(member.id);
                toast(`${member.fullName} quedó suspendido`, 'success');
                load();
            } else if (action === 'activate') {
                await api.activateMember(member.id);
                toast(`${member.fullName} está activo de nuevo`, 'success');
                load();
            } else if (action === 'delete') {
                if (!(await confirmDialog(`¿Eliminar a ${member.fullName} y su cuenta?`, { confirmText: 'Eliminar', danger: true }))) return;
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
