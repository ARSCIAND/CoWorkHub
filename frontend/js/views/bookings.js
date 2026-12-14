import { api } from '../api.js';
import {
    STATUS_LABELS, badge, confirmDialog, esc, fmtDate, fmtMoney, fmtTime, openModal, table, toast, toastError,
} from '../ui.js';

const isStaff = (session) => session.role !== 'MEMBER';

/** Columnas comunes de las tablas de reservas. */
export function bookingColumns(session, withActions = true) {
    const cols = [
        { label: '#', render: (b) => `<span class="muted">${b.id}</span>` },
        { label: 'Fecha', render: (b) => `<strong>${esc(fmtDate(b.startTime))}</strong><br><span class="muted">${fmtTime(b.startTime)} – ${fmtTime(b.endTime)}</span>` },
        { label: 'Sala', render: (b) => `${esc(b.roomName)}<br><span class="muted">${esc(b.locationName)}</span>` },
    ];
    if (isStaff(session)) cols.push({ label: 'Miembro', render: (b) => esc(b.memberName) });
    cols.push(
        { label: 'Estado', render: (b) => badge(b.status) },
        { label: 'Total', className: 'num', render: (b) => fmtMoney(b.totalCost) },
    );
    if (withActions) {
        cols.push({ label: '', className: 'actions', render: (b) => `<button class="btn btn--sm" data-detail="${b.id}">Ver detalle</button>` });
    }
    return cols;
}

/** Vista de reservas con filtros y detalle. */
export async function renderBookings(ctx) {
    const { session } = ctx;
    ctx.setTitle(isStaff(session) ? 'Reservas' : 'Mis reservas');
    ctx.setActions('<a class="btn btn--primary" href="#/nueva-reserva">+ Nueva reserva</a>');

    const filters = { estado: '', miembroId: '', salaId: '', fecha: '' };
    const card = document.createElement('div');
    card.className = 'card';
    ctx.view.replaceChildren(card);

    const [members, rooms] = await Promise.all([
        isStaff(session) ? api.list('miembros') : Promise.resolve([]),
        api.list('salas'),
    ]);

    async function load() {
        try {
            const params = isStaff(session)
                ? { miembroId: filters.miembroId, salaId: filters.salaId, fecha: filters.fecha, estado: filters.estado }
                : { miembroId: session.memberId, salaId: filters.salaId, fecha: filters.fecha, estado: filters.estado };
            const rows = await api.bookings(params);
            card.innerHTML = `
                <div class="card__header">
                    <form class="filters" data-filters>
                        <label class="field"><span>Estado</span>
                            <select name="estado"><option value="">Todos</option>
                                ${Object.keys(STATUS_LABELS).filter((s) => !['ACTIVE', 'SUSPENDED'].includes(s)).map((s) =>
                                    `<option value="${s}" ${filters.estado === s ? 'selected' : ''}>${STATUS_LABELS[s]}</option>`).join('')}
                            </select>
                        </label>
                        ${isStaff(session) ? `
                        <label class="field"><span>Miembro</span>
                            <select name="miembroId"><option value="">Todos</option>
                                ${members.map((m) => `<option value="${m.id}" ${String(m.id) === filters.miembroId ? 'selected' : ''}>${esc(m.fullName)}</option>`).join('')}
                            </select>
                        </label>` : ''}
                        <label class="field"><span>Sala</span>
                            <select name="salaId"><option value="">Todas</option>
                                ${rooms.map((r) => `<option value="${r.id}" ${String(r.id) === filters.salaId ? 'selected' : ''}>${esc(r.name)} · ${esc(r.locationName)}</option>`).join('')}
                            </select>
                        </label>
                        <label class="field"><span>Fecha</span><input type="date" name="fecha" value="${esc(filters.fecha)}"></label>
                        <button class="btn" type="button" data-clear>Limpiar</button>
                    </form>
                    <span class="muted">${rows.length} reservas</span>
                </div>
                ${table(bookingColumns(session), rows, 'No hay reservas con ese filtro')}`;

            const form = card.querySelector('[data-filters]');
            form.querySelectorAll('select, input').forEach((el) => {
                el.onchange = () => { filters[el.name] = el.value; load(); };
            });
            form.querySelector('[data-clear]').onclick = () => {
                Object.keys(filters).forEach((k) => { filters[k] = ''; });
                load();
            };
            card.querySelectorAll('[data-detail]').forEach((b) => {
                b.onclick = () => showBookingDetail(Number(b.dataset.detail), session, load);
            });
        } catch (error) {
            card.innerHTML = `<div class="empty">${esc(error.message)}</div>`;
        }
    }

    await load();
}

/** Modal con el detalle de una reserva, sus servicios y las acciones permitidas. */
export async function showBookingDetail(id, session, onChange = () => {}) {
    let services = [];
    try {
        services = await api.list('servicios-adicionales');
    } catch (error) {
        toastError(error);
        return;
    }

    openModal({
        title: `Reserva #${id}`,
        wide: true,
        async render(body, close) {
            async function refresh(booking) {
                const b = booking || await api.booking(id);
                const pending = b.status === 'PENDING';
                const canCancel = b.status === 'PENDING' || b.status === 'CONFIRMED';
                body.innerHTML = `
                    <dl class="detail-grid">
                        <div><dt>Estado</dt><dd>${badge(b.status)}</dd></div>
                        <div><dt>Miembro</dt><dd>${esc(b.memberName)}</dd></div>
                        <div><dt>Sala</dt><dd>${esc(b.roomName)} · ${esc(b.locationName)}</dd></div>
                        <div><dt>Fecha</dt><dd>${esc(fmtDate(b.startTime))}</dd></div>
                        <div><dt>Horario</dt><dd>${fmtTime(b.startTime)} – ${fmtTime(b.endTime)}</dd></div>
                        <div><dt>Asistentes</dt><dd>${esc(b.attendees)}</dd></div>
                    </dl>
                    <div class="card">
                        <div class="card__header"><h3>Servicios adicionales</h3>
                            ${pending ? '<span class="muted">Se pueden cambiar mientras la reserva está pendiente</span>' : ''}</div>
                        ${table([
                            { label: 'Servicio', render: (i) => esc(i.serviceName) },
                            { label: 'Cantidad', className: 'num', render: (i) => esc(i.quantity) },
                            { label: 'Precio aplicado', className: 'num', render: (i) => fmtMoney(i.appliedUnitPrice) },
                            { label: 'Subtotal', className: 'num', render: (i) => fmtMoney(i.subtotal) },
                            ...(pending ? [{ label: '', className: 'actions', render: (i) => `<button class="btn btn--sm btn--danger" data-rm="${i.serviceId}">Quitar</button>` }] : []),
                        ], b.items, 'Sin servicios adicionales')}
                        ${pending ? `
                        <form class="card__body filters" data-add>
                            <label class="field"><span>Servicio</span>
                                <select name="serviceId">${services.map((s) => `<option value="${s.id}">${esc(s.name)} · ${fmtMoney(s.unitPrice)}</option>`).join('')}</select>
                            </label>
                            <label class="field" style="min-width:100px"><span>Cantidad</span><input type="number" name="quantity" min="1" max="100" value="1"></label>
                            <button class="btn" type="submit">Agregar</button>
                        </form>` : ''}
                    </div>
                    <div class="totals">
                        <span class="muted">Sala: ${fmtMoney(b.roomCost)} · Servicios: ${fmtMoney(b.servicesCost)}${Number(b.cancellationFee) > 0 ? ` · Cargo por cancelación: ${fmtMoney(b.cancellationFee)}` : ''}</span>
                        <strong>Total ${fmtMoney(b.totalCost)}</strong>
                    </div>
                    <div class="form-actions">
                        ${isStaff(session) && pending ? '<button class="btn btn--primary" data-act="confirmar">Confirmar</button>' : ''}
                        ${isStaff(session) && b.status === 'CONFIRMED' ? '<button class="btn btn--primary" data-act="completar">Marcar completada</button>' : ''}
                        ${canCancel ? '<button class="btn btn--danger" data-act="cancelar">Cancelar reserva</button>' : ''}
                        <button class="btn" data-close>Cerrar</button>
                    </div>`;

                body.querySelector('[data-close]').onclick = close;
                body.querySelectorAll('[data-rm]').forEach((btn) => {
                    btn.onclick = async () => {
                        try {
                            refresh(await api.removeService(id, Number(btn.dataset.rm)));
                            toast('Servicio quitado; costo recalculado', 'success');
                            onChange();
                        } catch (error) { toastError(error); }
                    };
                });
                const add = body.querySelector('[data-add]');
                if (add) {
                    add.onsubmit = async (e) => {
                        e.preventDefault();
                        try {
                            refresh(await api.addService(id, Number(add.serviceId.value), Number(add.quantity.value)));
                            toast('Servicio agregado; costo recalculado', 'success');
                            onChange();
                        } catch (error) { toastError(error); }
                    };
                }
                body.querySelectorAll('[data-act]').forEach((btn) => {
                    btn.onclick = async () => {
                        const action = btn.dataset.act;
                        if (action === 'cancelar' && !(await confirmDialog(
                            'Con 24 h o más de anticipación no hay cargo. Entre 24 h y 2 h se cobra el 50 % del costo de la sala. ¿Cancelar la reserva?',
                            { confirmText: 'Sí, cancelar', danger: true }))) return;
                        try {
                            const updated = await api.bookingAction(id, action);
                            const msg = action === 'cancelar'
                                ? `Reserva cancelada. Cargo: ${fmtMoney(updated.cancellationFee)}`
                                : `Reserva ${STATUS_LABELS[updated.status].toLowerCase()}`;
                            toast(msg, 'success');
                            refresh(updated);
                            onChange();
                        } catch (error) { toastError(error); }
                    };
                });
            }
            try {
                await refresh();
            } catch (error) {
                close();
                toastError(error);
            }
        },
    });
}
