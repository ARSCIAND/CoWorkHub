import { api } from '../api.js';
import { icon, roomIcon } from '../icons.js';
import {
    ROOM_TYPES, emptyState, esc, fmtMoney, openModal, showFormError, skeletonCards, todayIso, toast, toastError, withLoading,
} from '../ui.js';

const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fmtDuration = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ') || '0 min';
};

/** Revisa la duración en el navegador (RN-02) para avisar antes de enviar. */
function durationCheck(start, end) {
    if (!start || !end) return { ok: false, text: 'Elige la hora de inicio y fin' };
    const min = toMinutes(end) - toMinutes(start);
    if (min <= 0) return { ok: false, text: 'La hora de fin debe ser posterior al inicio' };
    if (min < 30 || min > 480) return { ok: false, text: `${fmtDuration(min)}: debe durar entre 30 min y 8 h` };
    if (min % 30 !== 0) return { ok: false, text: `${fmtDuration(min)}: usa bloques de 30 minutos` };
    return { ok: true, text: `Duración: ${fmtDuration(min)}` };
}

/** Busca salas libres (RF-05) y crea la reserva con sus servicios (RF-06) en tres pasos. */
export async function renderNewBooking(ctx) {
    const { session } = ctx;
    const staff = session.role !== 'MEMBER';
    ctx.setTitle('Reservar una sala');
    ctx.setActions(`<a class="btn btn--ghost" href="#/reservas">${icon('arrowLeft', 16)} Volver</a>`);

    const [locations, equipment, services, members] = await Promise.all([
        api.list('sedes'),
        api.list('equipamientos'),
        api.list('servicios-adicionales'),
        staff ? api.list('miembros', { estado: 'ACTIVE' }) : Promise.resolve([]),
    ]);

    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());

    const steps = document.createElement('div');
    steps.className = 'steps';
    const setStep = (n) => {
        steps.innerHTML = ['Horario', 'Sala', 'Confirmar'].map((label, i) =>
            `<span class="steps__item ${i + 1 < n ? 'steps__item--done' : ''} ${i + 1 === n ? 'steps__item--active' : ''}">${label}</span>`).join('');
    };
    setStep(1);

    const search = document.createElement('div');
    search.className = 'card';
    search.innerHTML = `
        <div class="card__header"><h3>${icon('clock', 18)} ¿Cuándo y dónde?</h3></div>
        <form class="card__body form" data-search>
            <div class="form-grid">
                <label class="field"><span>Sede</span>
                    <select name="sedeId" required>${locations.map((l) => `<option value="${l.id}" data-open="${String(l.openingTime).slice(0, 5)}" data-close="${String(l.closingTime).slice(0, 5)}">${esc(l.name)}</option>`).join('')}</select>
                    <small data-hours></small>
                </label>
                <label class="field"><span>Fecha</span><input type="date" name="fecha" min="${todayIso()}" value="${tomorrow.toISOString().slice(0, 10)}" required></label>
                <label class="field"><span>Desde</span><input type="time" name="horaInicio" value="09:00" step="1800" required></label>
                <label class="field"><span>Hasta</span><input type="time" name="horaFin" value="10:00" step="1800" required></label>
                <label class="field"><span>Personas</span><input type="number" name="capacidadMinima" min="1" value="1"></label>
            </div>
            <div class="daybar" data-daybar>
                <div class="daybar__track"><div class="daybar__slot"></div></div>
                <div class="daybar__labels"></div>
            </div>
            <div class="field"><span>Equipamiento que necesitas <small>(opcional)</small></span>
                <div class="checks">${equipment.map((e) => `<label class="check-chip"><input type="checkbox" name="equipamientoIds" value="${e.id}"><span>${esc(e.name)}</span></label>`).join('')}</div>
            </div>
            <div class="form-actions" style="justify-content:space-between;align-items:center">
                <span class="muted" data-duration></span>
                <button class="btn btn--primary" type="submit">${icon('search', 16)} Buscar salas libres</button>
            </div>
        </form>`;

    const help = document.createElement('details');
    help.className = 'help';
    help.innerHTML = `
        <summary>${icon('help', 18)} ¿Cómo funcionan las reservas?</summary>
        <div class="help__body">
            <ol class="rules">
                <li>Reserva de <strong>30 minutos a 8 horas</strong>, en bloques de 30 minutos y el mismo día.</li>
                <li>Debe estar dentro del <strong>horario de la sede</strong> y con al menos <strong>1 hora de anticipación</strong>.</li>
                <li>Las <strong>horas incluidas en tu plan</strong> no se cobran; las horas extra se cobran con el descuento del plan.</li>
                <li>Cancela <strong>con 24 h o más</strong> sin costo. Entre 24 h y 2 h se cobra el 50 % de la sala; con menos de 2 h ya no se puede cancelar.</li>
                <li>Puedes agregar o quitar servicios mientras la reserva esté <strong>pendiente</strong>.</li>
            </ol>
        </div>`;

    const results = document.createElement('div');
    ctx.view.replaceChildren(steps, help, search, results);

    const form = search.querySelector('[data-search]');
    const durationEl = search.querySelector('[data-duration]');
    const hoursEl = search.querySelector('[data-hours]');
    const daybar = search.querySelector('[data-daybar]');
    /** Dibuja el horario de la sede y el bloque elegido, para ver de un vistazo si cabe. */
    const paintDaybar = (open, close, start, end, ok) => {
        const o = toMinutes(open);
        const c = toMinutes(close);
        const span = Math.max(60, c - o);
        const from = Math.max(0, Math.min(span, (start ? toMinutes(start) : o) - o));
        const to = Math.max(from, Math.min(span, (end ? toMinutes(end) : o) - o));
        daybar.style.setProperty('--hours', String(Math.round(span / 60)));
        const slot = daybar.querySelector('.daybar__slot');
        slot.style.setProperty('--from', `${(from / span) * 100}%`);
        slot.style.setProperty('--width', `${Math.max(1.5, ((to - from) / span) * 100)}%`);
        slot.classList.toggle('daybar__slot--invalid', !ok);
        slot.textContent = start && end ? `${start} – ${end}` : '';
        const mid = Math.round((o + span / 2) / 60);
        daybar.querySelector('.daybar__labels').innerHTML = `<span>Abre ${esc(open)}</span><span>${String(mid).padStart(2, '0')}:00</span><span>Cierra ${esc(close)}</span>`;
    };

    const refreshHints = () => {
        const opt = form.sedeId.selectedOptions[0];
        hoursEl.textContent = `Abierta de ${opt.dataset.open} a ${opt.dataset.close}`;
        let check = durationCheck(form.horaInicio.value, form.horaFin.value);
        if (check.ok && (toMinutes(form.horaInicio.value) < toMinutes(opt.dataset.open) || toMinutes(form.horaFin.value) > toMinutes(opt.dataset.close))) {
            check = { ok: false, text: `Fuera del horario de la sede (${opt.dataset.open} – ${opt.dataset.close})` };
        }
        paintDaybar(opt.dataset.open, opt.dataset.close, form.horaInicio.value, form.horaFin.value, check.ok);
        durationEl.innerHTML = `<span style="color:${check.ok ? 'var(--primary)' : 'var(--warning)'};display:inline-flex;gap:.35rem;align-items:center">${icon(check.ok ? 'check' : 'alert', 15)} ${esc(check.text)}</span>`;
        return check.ok;
    };
    form.addEventListener('input', refreshHints);

    // Datos que llegan desde la Agenda (?sede=&fecha=&desde=&hasta=): se rellena el formulario y se busca al instante
    const pre = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const prefilled = pre.has('fecha') && pre.has('desde');
    if (pre.get('sede') && [...form.sedeId.options].some((o) => o.value === pre.get('sede'))) form.sedeId.value = pre.get('sede');
    if (prefilled) {
        form.fecha.value = pre.get('fecha');
        form.horaInicio.value = pre.get('desde');
        if (pre.get('hasta')) form.horaFin.value = pre.get('hasta');
    }
    refreshHints();

    let lastQuery = null;

    form.onsubmit = async (e) => {
        e.preventDefault();
        if (!refreshHints()) {
            toast('Revisa el horario', 'error', durationEl.textContent.trim());
            return;
        }
        lastQuery = {
            sedeId: form.sedeId.value,
            fecha: form.fecha.value,
            horaInicio: form.horaInicio.value,
            horaFin: form.horaFin.value,
            capacidadMinima: form.capacidadMinima.value,
            equipamientoIds: [...form.querySelectorAll('[name="equipamientoIds"]:checked')].map((i) => i.value).join(','),
        };
        results.innerHTML = skeletonCards(3);
        try {
            const rooms = await withLoading(form.querySelector('[type=submit]'), () => api.availability(lastQuery));
            setStep(2);
            const day = new Date(lastQuery.fecha + 'T00:00:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
            results.innerHTML = `
                <div class="card">
                    <div class="card__header">
                        <h3>${icon('door', 18)} ${rooms.length ? `${rooms.length} ${rooms.length === 1 ? 'sala libre' : 'salas libres'}` : 'Sin salas libres'}</h3>
                        <span class="muted">${esc(day)} · ${esc(lastQuery.horaInicio)} – ${esc(lastQuery.horaFin)}</span>
                    </div>
                    <div class="card__body">
                        ${rooms.length ? `<div class="room-grid">${rooms.map((r, i) => `
                            <article class="card card--interactive room-card ${String(r.id) === pre.get('sala') ? 'room-card--picked' : ''}" style="--i:${i}">
                                ${String(r.id) === pre.get('sala') ? `<span class="room-card__flag">${icon('agenda', 13)} Elegida en la agenda</span>` : ''}
                                <div class="room-card__top">
                                    <span class="room-card__icon">${icon(roomIcon(r.type), 20)}</span>
                                    <div><h4>${esc(r.name)}</h4><div class="room-card__meta">${esc(ROOM_TYPES[r.type] || r.type)} · hasta ${esc(r.capacity)} personas</div></div>
                                </div>
                                <div>${r.equipment.map((eq) => `<span class="tag">${esc(eq.name)}</span>`).join('') || '<span class="muted" style="font-size:.84rem">Sin equipamiento</span>'}</div>
                                <div class="room-card__price">
                                    <span class="muted" style="font-size:.8rem">Hora extra<br><strong style="color:var(--text)">${fmtMoney(r.hourlyRate)}</strong></span>
                                    <button class="btn btn--primary btn--sm" data-room="${r.id}">Elegir ${icon('arrowRight', 15)}</button>
                                </div>
                            </article>`).join('')}</div>`
                            : emptyState('No hay salas libres con esos criterios', 'Prueba otro horario, otra sede o menos equipamiento. Recuerda que debe estar dentro del horario de la sede.', 'search')}
                    </div>
                </div>`;
            results.querySelectorAll('[data-room]').forEach((b) => {
                b.onclick = () => openBookingForm(rooms.find((r) => String(r.id) === b.dataset.room));
            });
            results.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (error) {
            results.innerHTML = '';
            toastError(error);
        }
    };
    if (prefilled) form.requestSubmit();

    function openBookingForm(room) {
        const q = lastQuery;
        setStep(3);
        const duration = toMinutes(q.horaFin) - toMinutes(q.horaInicio);
        openModal({
            title: `Reservar ${room.name}`,
            onClose: () => setStep(2),
            render(body, close) {
                body.innerHTML = `
                    <dl class="detail-grid">
                        <div><dt>Fecha</dt><dd>${esc(new Date(q.fecha + 'T00:00:00').toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }))}</dd></div>
                        <div><dt>Horario</dt><dd>${esc(q.horaInicio)} – ${esc(q.horaFin)}</dd></div>
                        <div><dt>Duración</dt><dd>${esc(fmtDuration(duration))}</dd></div>
                    </dl>
                    <form class="form" data-book novalidate>
                        <div class="form-grid">
                            ${staff ? `<label class="field"><span>Miembro</span><select name="memberId" required>
                                ${members.map((m) => `<option value="${m.id}" ${String(m.id) === pre.get('miembro') ? 'selected' : ''}>${esc(m.fullName)} · ${esc(m.planName)}</option>`).join('')}</select></label>` : ''}
                            <label class="field"><span>Asistentes</span><input type="number" name="attendees" min="1" max="${room.capacity}" value="1" required>
                                <small>Capacidad máxima: ${esc(room.capacity)}</small></label>
                        </div>
                        <div>
                            <span class="field" style="margin-bottom:.25rem"><span>Servicios adicionales</span></span>
                            ${services.map((s) => `
                                <div class="service-row">
                                    <div><strong>${esc(s.name)}</strong><small>${fmtMoney(s.unitPrice)} c/u</small></div>
                                    <div class="stepper">
                                        <button type="button" data-dec aria-label="Menos">−</button>
                                        <input type="number" min="0" max="100" value="0" data-service="${s.id}" data-price="${s.unitPrice}" aria-label="Cantidad de ${esc(s.name)}">
                                        <button type="button" data-inc aria-label="Más">+</button>
                                    </div>
                                </div>`).join('')}
                        </div>
                        <div class="summary">
                            <div class="summary__row"><span>Sala</span><span class="muted">según las horas de tu plan</span></div>
                            <div class="summary__row"><span>Servicios</span><span data-services-total>${fmtMoney(0)}</span></div>
                        </div>
                        <p class="form-error" hidden></p>
                        <div class="form-actions">
                            <button class="btn btn--ghost" type="button" data-cancel>Cancelar</button>
                            <button class="btn btn--primary" type="submit">${icon('check', 16)} Confirmar reserva</button>
                        </div>
                    </form>`;
                const bookForm = body.querySelector('[data-book]');
                const errorBox = body.querySelector('.form-error');
                const servicesTotal = body.querySelector('[data-services-total]');
                const recalc = () => {
                    const total = [...bookForm.querySelectorAll('[data-service]')]
                        .reduce((sum, i) => sum + Math.max(0, Number(i.value) || 0) * Number(i.dataset.price), 0);
                    servicesTotal.textContent = fmtMoney(total);
                    servicesTotal.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 250, easing: 'ease-out' });
                };
                body.querySelectorAll('.stepper').forEach((st) => {
                    const input = st.querySelector('input');
                    st.querySelector('[data-dec]').onclick = () => { input.value = Math.max(0, Number(input.value) - 1); recalc(); };
                    st.querySelector('[data-inc]').onclick = () => { input.value = Math.min(100, Number(input.value) + 1); recalc(); };
                    input.oninput = recalc;
                });
                body.querySelector('[data-cancel]').onclick = close;
                bookForm.onsubmit = async (e) => {
                    e.preventDefault();
                    errorBox.hidden = true;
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
                        const booking = await withLoading(bookForm.querySelector('[type=submit]'), () => api.createBooking(payload));
                        close();
                        toast(`¡Reserva #${booking.id} creada! Total ${fmtMoney(booking.totalCost)}`, 'success',
                            `Sala ${fmtMoney(booking.roomCost)} · Servicios ${fmtMoney(booking.servicesCost)}`);
                        window.location.hash = '#/reservas';
                    } catch (error) {
                        showFormError(errorBox, error);
                    }
                };
            },
        });
    }
}
