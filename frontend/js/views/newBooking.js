import { api } from '../api.js';
import { ROOM_TYPES, esc, fmtMoney, openModal, todayIso, toast, toastError } from '../ui.js';

/** Busca salas libres (RF-03) y crea la reserva con sus servicios (RF-04). */
export async function renderNewBooking(ctx) {
    const { session } = ctx;
    const staff = session.role !== 'MEMBER';
    ctx.setTitle('Nueva reserva');
    ctx.setActions('<a class="btn" href="#/reservas">Volver a reservas</a>');

    const [locations, equipment, services, members] = await Promise.all([
        api.list('sedes'),
        api.list('equipamientos'),
        api.list('servicios-adicionales'),
        staff ? api.list('miembros', { estado: 'ACTIVE' }) : Promise.resolve([]),
    ]);

    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());

    const search = document.createElement('div');
    search.className = 'card';
    search.innerHTML = `
        <div class="card__header"><h3>1. Buscar salas libres</h3><span class="muted">Duración de 30 min a 8 h, en bloques de 30 min</span></div>
        <form class="card__body form" data-search>
            <div class="form-grid">
                <label class="field"><span>Sede</span>
                    <select name="sedeId" required>${locations.map((l) => `<option value="${l.id}">${esc(l.name)} (${esc(String(l.openingTime).slice(0, 5))}–${esc(String(l.closingTime).slice(0, 5))})</option>`).join('')}</select>
                </label>
                <label class="field"><span>Fecha</span><input type="date" name="fecha" min="${todayIso()}" value="${tomorrow.toISOString().slice(0, 10)}" required></label>
                <label class="field"><span>Hora inicio</span><input type="time" name="horaInicio" value="09:00" step="1800" required></label>
                <label class="field"><span>Hora fin</span><input type="time" name="horaFin" value="10:00" step="1800" required></label>
                <label class="field"><span>Capacidad mínima</span><input type="number" name="capacidadMinima" min="1" value="1"></label>
            </div>
            <div class="field"><span>Equipamiento requerido</span>
                <div class="checks">${equipment.map((e) => `<label><input type="checkbox" name="equipamientoIds" value="${e.id}"> ${esc(e.name)}</label>`).join('')}</div>
            </div>
            <div class="form-actions"><button class="btn btn--primary" type="submit">Buscar disponibilidad</button></div>
        </form>`;

    const results = document.createElement('div');
    ctx.view.replaceChildren(search, results);

    const form = search.querySelector('[data-search]');
    let lastQuery = null;

    form.onsubmit = async (e) => {
        e.preventDefault();
        lastQuery = {
            sedeId: form.sedeId.value,
            fecha: form.fecha.value,
            horaInicio: form.horaInicio.value,
            horaFin: form.horaFin.value,
            capacidadMinima: form.capacidadMinima.value,
            equipamientoIds: [...form.querySelectorAll('[name="equipamientoIds"]:checked')].map((i) => i.value).join(','),
        };
        try {
            const rooms = await api.availability(lastQuery);
            results.innerHTML = `
                <div class="card">
                    <div class="card__header"><h3>2. Elegir sala</h3><span class="muted">${rooms.length} salas libres</span></div>
                    <div class="card__body">
                        ${rooms.length ? `<div class="room-grid">${rooms.map((r) => `
                            <div class="card room-card">
                                <h4>${esc(r.name)}</h4>
                                <div class="room-card__meta">${esc(ROOM_TYPES[r.type] || r.type)} · hasta ${esc(r.capacity)} personas</div>
                                <div>${r.equipment.map((eq) => `<span class="tag">${esc(eq.name)}</span>`).join('') || '<span class="muted">Sin equipamiento</span>'}</div>
                                <div><strong>${fmtMoney(r.hourlyRate)}</strong> <span class="muted">/ hora excedente</span></div>
                                <button class="btn btn--primary" data-room="${r.id}">Reservar</button>
                            </div>`).join('')}</div>`
                            : '<div class="empty">No hay salas libres con esos criterios (o el horario está fuera del horario de la sede).</div>'}
                    </div>
                </div>`;
            results.querySelectorAll('[data-room]').forEach((b) => {
                b.onclick = () => openBookingForm(rooms.find((r) => String(r.id) === b.dataset.room));
            });
        } catch (error) {
            results.innerHTML = '';
            toastError(error);
        }
    };

    function openBookingForm(room) {
        const q = lastQuery;
        openModal({
            title: `Reservar ${room.name}`,
            render(body, close) {
                body.innerHTML = `
                    <p class="muted">${esc(q.fecha)} · ${esc(q.horaInicio)} – ${esc(q.horaFin)} · ${esc(room.locationName)}</p>
                    <form class="form" data-book>
                        <div class="form-grid">
                            ${staff ? `<label class="field"><span>Miembro</span><select name="memberId" required>
                                ${members.map((m) => `<option value="${m.id}">${esc(m.fullName)} · ${esc(m.planName)}</option>`).join('')}</select></label>` : ''}
                            <label class="field"><span>Asistentes</span><input type="number" name="attendees" min="1" max="${room.capacity}" value="1" required></label>
                        </div>
                        <div class="field"><span>Servicios adicionales (cantidad)</span>
                            <div class="form-grid">${services.map((s) => `
                                <label class="field"><span class="muted">${esc(s.name)} · ${fmtMoney(s.unitPrice)}</span>
                                    <input type="number" min="0" max="100" value="0" data-service="${s.id}"></label>`).join('')}
                            </div>
                        </div>
                        <p class="form-error" hidden></p>
                        <div class="form-actions">
                            <button class="btn" type="button" data-cancel>Cancelar</button>
                            <button class="btn btn--primary" type="submit">Crear reserva</button>
                        </div>
                    </form>`;
                const bookForm = body.querySelector('[data-book]');
                const errorBox = body.querySelector('.form-error');
                body.querySelector('[data-cancel]').onclick = close;
                bookForm.onsubmit = async (e) => {
                    e.preventDefault();
                    const payload = {
                        roomId: room.id,
                        startTime: `${q.fecha}T${q.horaInicio}:00`,
                        endTime: `${q.fecha}T${q.horaFin}:00`,
                        attendees: Number(bookForm.attendees.value),
                        services: [...bookForm.querySelectorAll('[data-service]')]
                            .filter((i) => Number(i.value) > 0)
                            .map((i) => ({ serviceId: Number(i.dataset.service), quantity: Number(i.value) })),
                    };
                    if (staff) payload.memberId = Number(bookForm.memberId.value);
                    try {
                        const booking = await api.createBooking(payload);
                        close();
                        toast(`Reserva #${booking.id} creada. Total: ${fmtMoney(booking.totalCost)}`, 'success',
                            `Sala ${fmtMoney(booking.roomCost)} · Servicios ${fmtMoney(booking.servicesCost)}`);
                        window.location.hash = '#/reservas';
                    } catch (error) {
                        errorBox.textContent = `${error.message}${error.codigo ? ` (${error.codigo})` : ''}`;
                        errorBox.hidden = false;
                    }
                };
            },
        });
    }
}
