import { api } from '../api.js';
import { heroElement, setHeroStats } from '../hero.js';
import { icon, roomIcon } from '../icons.js';
import {
    BOOKING_STATUSES, STATUS_LABELS, badge, confirmDialog, esc, fmtMoney, fmtTime, openModal, relativeDay,
    table, toast, toastError, withLoading,
} from '../ui.js';

const isStaff = (session) => session.role !== 'MEMBER';

/** Columnas de la tabla de reservas. */
export function bookingColumns(session) {
    const cols = [
        {
            label: 'Sala', render: (b) => `
                <div class="cell-with-icon">
                    <span class="cell-icon">${icon(roomIcon(b.roomType), 17)}</span>
                    <div><span class="cell-main">${esc(b.roomName)}</span><span class="cell-sub">${esc(b.locationName)} · #${b.id}</span></div>
                </div>`,
        },
        { label: 'Fecha', render: (b) => `<span class="cell-main">${esc(relativeDay(b.startTime))}</span><span class="cell-sub">${fmtTime(b.startTime)} – ${fmtTime(b.endTime)}</span>` },
    ];
    if (isStaff(session)) cols.push({ label: 'Miembro', render: (b) => esc(b.memberName) });
    cols.push(
        { label: 'Estado', render: (b) => badge(b.status) },
        { label: 'Total', className: 'num', render: (b) => `<span class="cell-main">${fmtMoney(b.totalCost)}</span>` },
        { label: '', className: 'actions', render: (b) => `<button class="btn btn--sm" data-detail="${b.id}">${icon('eye', 15)} Ver</button>` },
    );
    return cols;
}

/** Vista de reservas: chips de estado con contadores y filtros que se aplican al instante. */
export async function renderBookings(ctx) {
    const { session } = ctx;
    const staff = isStaff(session);
    ctx.setTitle(staff ? 'Reservas' : 'Mis reservas');
    ctx.setActions(`<a class="btn btn--primary" href="#/nueva-reserva">${icon('plus', 17)} Nueva reserva</a>`);

    // Los filtros se recuerdan mientras la pestaña esté abierta (sessionStorage); ?estado= en la URL tiene prioridad.
    const FILTERS_KEY = `coworkhub.filtros.${session.username}`;
    const empty = { estado: '', miembroId: '', salaId: '', fecha: '', texto: '' };
    let saved = {};
    try { saved = JSON.parse(sessionStorage.getItem(FILTERS_KEY)) || {}; } catch { saved = {}; }
    const filters = { ...empty, ...saved };
    const urlStatus = new URLSearchParams(window.location.hash.split('?')[1] || '').get('estado');
    if (urlStatus !== null) filters.estado = BOOKING_STATUSES.includes(urlStatus) ? urlStatus : '';

    const [members, rooms] = await Promise.all([
        staff ? api.list('miembros') : Promise.resolve([]),
        api.list('salas'),
    ]);
    const roomTypes = new Map(rooms.map((r) => [r.id, r.type]));

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
        <div class="segmented" role="group" aria-label="Filtrar por estado" data-status></div>
        <form class="toolbar" data-filters>
            <label class="field"><span>Buscar</span>
                <span class="input-icon">${icon('search', 16)}<input name="texto" placeholder="${staff ? 'Sala, sede o miembro' : 'Sala o sede'}" autocomplete="off"></span>
            </label>
            ${staff ? `<label class="field"><span>Miembro</span>
                <select name="miembroId"><option value="">Todos</option>
                    ${members.map((m) => `<option value="${m.id}">${esc(m.fullName)}</option>`).join('')}
                </select></label>` : ''}
            <label class="field"><span>Sala</span>
                <select name="salaId"><option value="">Todas</option>
                    ${rooms.map((r) => `<option value="${r.id}">${esc(r.name)} · ${esc(r.locationName)}</option>`).join('')}
                </select></label>
            <label class="field"><span>Fecha</span><input type="date" name="fecha"></label>
            <button class="btn btn--ghost" type="reset">${icon('x', 15)} Limpiar</button>
        </form>
        <div data-list></div>`;
    const hero = heroElement('reservas', { member: !staff });
    ctx.view.replaceChildren(hero, card);

    ['texto', 'miembroId', 'salaId', 'fecha'].forEach((name) => {
        const el = card.querySelector(`[name="${name}"]`);
        if (el) el.value = filters[name];
    });
    const statusBox = card.querySelector('[data-status]');
    const list = card.querySelector('[data-list]');
    const form = card.querySelector('[data-filters]');
    let all = [];

    // Se consulta a la API solo por miembro (o todas); el resto de filtros se aplica en el navegador al instante.
    async function fetchBookings() {
        list.innerHTML = '<div class="skeleton">' + '<div class="skeleton__line"></div>'.repeat(5) + '</div>';
        const memberId = staff ? filters.miembroId : session.memberId;
        all = (await api.bookings(memberId ? { miembroId: memberId } : {}))
            .map((b) => ({ ...b, roomType: roomTypes.get(b.roomId) }));
        const today = new Date().toLocaleDateString('en-CA');
        setHeroStats(hero, [
            { icon: 'calendar', value: all.length, label: all.length === 1 ? 'reserva' : 'reservas' },
            { icon: 'clock', value: all.filter((b) => b.status === 'PENDING').length, label: 'por confirmar' },
            { icon: 'agenda', value: all.filter((b) => b.startTime.startsWith(today) && b.status !== 'CANCELLED').length, label: 'para hoy' },
        ]);
        paint();
    }

    function paint() {
        sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filters));
        const text = filters.texto.toLowerCase();
        const base = all.filter((b) =>
            (!filters.salaId || String(b.roomId) === filters.salaId)
            && (!filters.fecha || b.startTime.startsWith(filters.fecha))
            && (!text || `${b.roomName} ${b.locationName} ${b.memberName}`.toLowerCase().includes(text)));
        const rows = base.filter((b) => !filters.estado || b.status === filters.estado);

        statusBox.innerHTML = ['', ...BOOKING_STATUSES].map((s) => {
            const n = s ? base.filter((b) => b.status === s).length : base.length;
            return `<button type="button" data-s="${s}" aria-pressed="${filters.estado === s}">${s ? STATUS_LABELS[s] + 's' : 'Todas'} <span class="count">${n}</span></button>`;
        }).join('');
        statusBox.querySelectorAll('[data-s]').forEach((b) => {
            b.onclick = () => { filters.estado = b.dataset.s; paint(); };
        });

        const anyFilter = filters.estado || filters.salaId || filters.fecha || filters.texto || filters.miembroId;
        list.innerHTML = table(bookingColumns(session), rows, anyFilter
            ? { title: 'Ninguna reserva coincide', text: 'Prueba con otros filtros o límpialos.', icon: 'filter' }
            : { title: 'Todavía no hay reservas', text: 'Crea la primera desde «Nueva reserva».', icon: 'calendar' });
        list.querySelectorAll('[data-detail]').forEach((b) => {
            b.onclick = () => showBookingDetail(Number(b.dataset.detail), session, fetchBookings);
        });
    }

    form.addEventListener('input', (e) => {
        const el = e.target;
        if (!el.name) return;
        filters[el.name] = el.value.trim();
        if (el.name === 'miembroId') fetchBookings(); else paint();
    });
    form.addEventListener('reset', () => {
        setTimeout(() => {
            const memberChanged = filters.miembroId !== '';
            Object.assign(filters, empty);
            if (memberChanged) fetchBookings(); else paint();
        });
    });

    await fetchBookings();
}

/** Explica qué pasa si se cancela ahora (RN-08), para que la persona decida con la información a la vista. */
function cancellationInfo(b) {
    const hours = (new Date(b.startTime) - new Date()) / 3600000;
    if (hours >= 24) return { can: true, fee: 0, text: 'Si cancelas ahora no hay cargo y las horas vuelven a tu plan.' };
    if (hours >= 2) {
        const fee = Number(b.roomCost) * 0.5;
        return { can: true, fee, text: `Faltan menos de 24 h: cancelar tiene un cargo del 50 % de la sala (${fmtMoney(fee)}).` };
    }
    return { can: false, text: 'Faltan menos de 2 horas para el inicio: la reserva ya no se puede cancelar.' };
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
            body.innerHTML = '<div class="skeleton">' + '<div class="skeleton__line"></div>'.repeat(6) + '</div>';

            function paint(b) {
                const pending = b.status === 'PENDING';
                const active = b.status === 'PENDING' || b.status === 'CONFIRMED';
                const cancel = active ? cancellationInfo(b) : null;
                const staff = isStaff(session);
                const date = new Date(b.startTime).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

                body.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">
                        <div class="cell-with-icon">
                            <span class="room-card__icon">${icon('calendar', 20)}</span>
                            <div><strong style="font-size:1.05rem">${esc(b.roomName)}</strong><span class="cell-sub">${esc(b.locationName)}</span></div>
                        </div>
                        ${badge(b.status)}
                    </div>
                    <dl class="detail-grid">
                        <div><dt>Fecha</dt><dd>${esc(date)}</dd></div>
                        <div><dt>Horario</dt><dd>${fmtTime(b.startTime)} – ${fmtTime(b.endTime)}</dd></div>
                        <div><dt>Miembro</dt><dd>${esc(b.memberName)}</dd></div>
                        <div><dt>Asistentes</dt><dd>${esc(b.attendees)}</dd></div>
                    </dl>

                    <div>
                        <h4 style="margin-bottom:.4rem">Servicios adicionales</h4>
                        ${b.items.length ? b.items.map((i) => `
                            <div class="service-row">
                                <div><strong>${esc(i.serviceName)}</strong><small>${esc(i.quantity)} × ${fmtMoney(i.appliedUnitPrice)}</small></div>
                                <div style="display:flex;gap:.6rem;align-items:center">
                                    <strong>${fmtMoney(i.subtotal)}</strong>
                                    ${pending ? `<button class="btn btn--sm btn--ghost btn--danger" data-rm="${i.serviceId}" data-tooltip="Quitar" aria-label="Quitar ${esc(i.serviceName)}">${icon('trash', 15)}</button>` : ''}
                                </div>
                            </div>`).join('') : '<p class="muted">Sin servicios adicionales.</p>'}
                        ${pending ? `
                        <form class="toolbar" style="padding:.75rem 0 0" data-add>
                            <label class="field"><span>Agregar servicio</span>
                                <select name="serviceId">${services.map((s) => `<option value="${s.id}">${esc(s.name)} · ${fmtMoney(s.unitPrice)}</option>`).join('')}</select>
                            </label>
                            <label class="field" style="min-width:7rem;flex:0"><span>Cantidad</span><input type="number" name="quantity" min="1" max="100" value="1"></label>
                            <button class="btn" type="submit">${icon('plus', 15)} Agregar</button>
                        </form>` : (active ? '<p class="muted" style="font-size:.85rem">Los servicios solo se pueden cambiar mientras la reserva está pendiente.</p>' : '')}
                    </div>

                    <div class="summary">
                        <div class="summary__row"><span>Sala</span><span>${fmtMoney(b.roomCost)}</span></div>
                        <div class="summary__row"><span>Servicios</span><span>${fmtMoney(b.servicesCost)}</span></div>
                        ${Number(b.cancellationFee) > 0 ? `<div class="summary__row summary__row--fee"><span>Cargo por cancelación</span><span>${fmtMoney(b.cancellationFee)}</span></div>` : ''}
                        <div class="summary__row summary__row--total"><span>Total</span><span>${fmtMoney(b.totalCost)}</span></div>
                    </div>

                    ${cancel ? `<div class="callout ${cancel.fee > 0 || !cancel.can ? 'callout--warning' : ''}">${icon('info', 18)}<span>${esc(cancel.text)}</span></div>` : ''}

                    <div class="form-actions">
                        ${cancel && cancel.can ? `<button class="btn btn--danger" data-act="cancelar">${icon('x', 16)} Cancelar reserva</button>` : ''}
                        <span style="flex:1"></span>
                        ${staff && pending ? `<button class="btn btn--primary" data-act="confirmar">${icon('check', 16)} Confirmar</button>` : ''}
                        ${staff && b.status === 'CONFIRMED' ? `<button class="btn btn--primary" data-act="completar">${icon('star', 16)} Marcar completada</button>` : ''}
                        <button class="btn btn--ghost" data-close>Cerrar</button>
                    </div>`;

                body.querySelector('[data-close]').onclick = close;
                body.querySelectorAll('[data-rm]').forEach((btn) => {
                    btn.onclick = () => withLoading(btn, async () => {
                        try {
                            paint(await api.removeService(id, Number(btn.dataset.rm)));
                            toast('Servicio quitado', 'success', 'El costo se recalculó');
                            onChange();
                        } catch (error) { toastError(error); }
                    });
                });
                const add = body.querySelector('[data-add]');
                if (add) {
                    add.onsubmit = (e) => {
                        e.preventDefault();
                        withLoading(add.querySelector('[type=submit]'), async () => {
                            try {
                                paint(await api.addService(id, Number(add.serviceId.value), Number(add.quantity.value)));
                                toast('Servicio agregado', 'success', 'El costo se recalculó');
                                onChange();
                            } catch (error) { toastError(error); }
                        });
                    };
                }
                body.querySelectorAll('[data-act]').forEach((btn) => {
                    btn.onclick = async () => {
                        const action = btn.dataset.act;
                        if (action === 'cancelar' && !(await confirmDialog('¿Seguro que quieres cancelar esta reserva?', {
                            title: 'Cancelar reserva', confirmText: 'Sí, cancelar', danger: true, detail: cancel.text,
                        }))) return;
                        await withLoading(btn, async () => {
                            try {
                                const updated = await api.bookingAction(id, action);
                                toast(action === 'cancelar' ? 'Reserva cancelada' : `Reserva ${STATUS_LABELS[updated.status].toLowerCase()}`, 'success',
                                    action === 'cancelar' ? `Cargo: ${fmtMoney(updated.cancellationFee)}` : '');
                                paint(updated);
                                onChange();
                            } catch (error) { toastError(error); }
                        });
                    };
                });
            }

            try {
                paint(await api.booking(id));
            } catch (error) {
                close();
                toastError(error);
            }
        },
    });
}

