import { api } from '../api.js';
import { icon, roomIcon } from '../icons.js';
import { ROOM_TYPES, STATUS_LABELS, emptyState, esc, fmtTime, todayIso, toast } from '../ui.js';
import { showBookingDetail } from './bookings.js';

const SLOT = 30; // minutos
const toMin = (hhmm) => { const [h, m] = String(hhmm).slice(0, 5).split(':').map(Number); return h * 60 + m; };
const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const shiftDay = (iso, days) => {
    const d = new Date(`${iso}T00:00:00`);
    d.setDate(d.getDate() + days);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
};

/**
 * Agenda del día: una fila por sala y una columna por hora. El personal ve todas las reservas;
 * un miembro ve las suyas y, para respetar la privacidad, las de otros como "Ocupado"
 * (se calcula con el endpoint de disponibilidad, bloque a bloque de 30 minutos).
 */
export async function renderAgenda(ctx) {
    const { session } = ctx;
    const staff = session.role !== 'MEMBER';
    ctx.setTitle('Agenda');
    ctx.setActions(`<a class="btn btn--primary" href="#/nueva-reserva">${icon('plus', 17)} Nueva reserva</a>`);

    const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const locations = await api.list('sedes');
    if (!locations.length) {
        ctx.view.innerHTML = `<div class="card">${emptyState('No hay sedes registradas', '', 'pin')}</div>`;
        return;
    }
    const state = {
        sedeId: params.get('sede') || String(locations[0].id),
        fecha: params.get('fecha') || todayIso(),
    };

    const card = document.createElement('div');
    card.className = 'card agenda';
    card.innerHTML = `
        <div class="toolbar agenda__toolbar">
            <label class="field"><span>Sede</span>
                <select data-sede>${locations.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select>
            </label>
            <div class="agenda__date">
                <button class="btn btn--icon" type="button" data-shift="-1" aria-label="Día anterior">${icon('arrowLeft', 16)}</button>
                <label class="field"><span>Fecha</span><input type="date" data-fecha></label>
                <button class="btn btn--icon" type="button" data-shift="1" aria-label="Día siguiente">${icon('arrowRight', 16)}</button>
                <button class="btn btn--ghost" type="button" data-today>Hoy</button>
            </div>
            <span class="toolbar__spacer"></span>
            <ul class="agenda__legend">
                ${staff
                    ? ['PENDING', 'CONFIRMED', 'COMPLETED'].map((s) => `<li><i class="ev ev--${s}"></i>${STATUS_LABELS[s]}</li>`).join('')
                    : '<li><i class="ev ev--mine"></i>Mis reservas</li><li><i class="ev ev--busy"></i>Ocupado</li>'}
                <li><i class="ev ev--free"></i>Libre: clic para reservar</li>
            </ul>
        </div>
        <div data-body></div>`;
    ctx.view.replaceChildren(card);

    const sedeSel = card.querySelector('[data-sede]');
    const fechaInput = card.querySelector('[data-fecha]');
    const body = card.querySelector('[data-body]');
    sedeSel.value = state.sedeId;
    fechaInput.value = state.fecha;

    let timer = null;

    async function load() {
        clearInterval(timer);
        history.replaceState(null, '', `#/agenda?sede=${state.sedeId}&fecha=${state.fecha}`);
        body.innerHTML = '<div class="skeleton">' + '<div class="skeleton__line"></div>'.repeat(6) + '</div>';
        const location = locations.find((l) => String(l.id) === state.sedeId);
        const open = toMin(location.openingTime);
        const close = toMin(location.closingTime);
        const rooms = (await api.list('salas', { sedeId: state.sedeId })).filter((r) => staff || r.active);

        // Reservas del día por sala
        const all = await api.bookings(staff ? {} : { miembroId: session.memberId });
        const events = new Map(rooms.map((r) => [r.id, []]));
        all.filter((b) => b.status !== 'CANCELLED' && b.startTime.startsWith(state.fecha) && events.has(b.roomId))
            .forEach((b) => events.get(b.roomId).push({
                kind: staff ? b.status : 'mine', booking: b,
                start: toMin(b.startTime.slice(11, 16)), end: toMin(b.endTime.slice(11, 16)),
            }));

        // Miembro: bloques ocupados por otras personas, desde la disponibilidad de cada bloque de 30 min
        if (!staff && rooms.length) {
            const slots = [];
            for (let t = open; t + SLOT <= close; t += SLOT) slots.push(t);
            const free = await Promise.all(slots.map((t) => api.availability({
                sedeId: state.sedeId, fecha: state.fecha, horaInicio: toHHMM(t), horaFin: toHHMM(t + SLOT),
            }).then((list) => new Set(list.map((r) => r.id))).catch(() => null)));
            rooms.forEach((room) => {
                const mine = events.get(room.id);
                let blockStart = null;
                slots.forEach((t, i) => {
                    const busy = free[i] && !free[i].has(room.id) && !mine.some((e) => e.start < t + SLOT && e.end > t);
                    if (busy && blockStart === null) blockStart = t;
                    const last = i === slots.length - 1;
                    if (blockStart !== null && (!busy || last)) {
                        mine.push({ kind: 'busy', start: blockStart, end: busy && last ? t + SLOT : t });
                        blockStart = null;
                    }
                });
            });
        }

        if (!rooms.length) {
            body.innerHTML = emptyState('Esta sede no tiene salas activas', '', 'door');
            return;
        }

        const span = close - open;
        const pct = (min) => `${((min - open) / span) * 100}%`;
        const hours = [];
        for (let h = Math.ceil(open / 60) * 60; h <= close; h += 60) hours.push(h);
        const total = [...events.values()].reduce((s, list) => s + list.filter((e) => e.kind !== 'busy').length, 0);

        body.innerHTML = `
            <div class="agenda__summary muted">
                ${icon('clock', 15)} Abierta de ${toHHMM(open)} a ${toHHMM(close)} ·
                ${staff ? `${total} ${total === 1 ? 'reserva' : 'reservas'} este día` : `${total ? `${total} ${total === 1 ? 'reserva tuya' : 'reservas tuyas'}` : 'Sin reservas tuyas'} este día`}
            </div>
            <div class="agenda__scroll">
                <div class="agenda__grid" style="--hours:${span / 60}">
                    <div class="agenda__corner">Sala</div>
                    <div class="agenda__hours">${hours.map((h) => `<span style="left:${pct(h)}">${toHHMM(h)}</span>`).join('')}</div>
                    ${rooms.map((r) => `
                        <div class="agenda__room ${r.active ? '' : 'is-inactive'}">
                            <span class="cell-icon">${icon(roomIcon(r.type), 16)}</span>
                            <div><strong>${esc(r.name)}</strong><small>${esc(ROOM_TYPES[r.type])} · ${r.capacity} pers.${r.active ? '' : ' · inactiva'}</small></div>
                        </div>
                        <div class="agenda__track ${r.active ? '' : 'is-inactive'}" data-room="${r.id}">
                            ${events.get(r.id).map((e, i) => eventHtml(e, pct, span, i)).join('')}
                            <div class="agenda__ghost" hidden></div>
                        </div>`).join('')}
                </div>
            </div>`;

        // Línea de "ahora" si es el día de hoy
        const paintNow = () => {
            body.querySelectorAll('.agenda__now').forEach((n) => n.remove());
            if (state.fecha !== todayIso()) return;
            const d = new Date();
            const now = d.getHours() * 60 + d.getMinutes();
            if (now < open || now > close) return;
            body.querySelectorAll('.agenda__track').forEach((t, i) => {
                t.insertAdjacentHTML('beforeend', `<div class="agenda__now ${i === 0 ? 'agenda__now--first' : ''}" style="left:${pct(now)}"></div>`);
            });
            const first = body.querySelector('.agenda__now--first');
            if (first) first.dataset.time = toHHMM(now);
        };
        paintNow();
        timer = setInterval(paintNow, 60000);

        // Abrir el detalle de una reserva
        body.querySelectorAll('[data-booking]').forEach((el) => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                showBookingDetail(Number(el.dataset.booking), session, load);
            });
        });

        // Bloque "fantasma" que sigue al mouse y permite reservar con un clic
        body.querySelectorAll('.agenda__track:not(.is-inactive)').forEach((track) => {
            const ghost = track.querySelector('.agenda__ghost');
            const slotAt = (clientX) => {
                const rect = track.getBoundingClientRect();
                const min = open + ((clientX - rect.left) / rect.width) * span;
                const start = Math.max(open, Math.min(close - SLOT, Math.floor((min - open) / SLOT) * SLOT + open));
                return { start, end: Math.min(close, start + 60) };
            };
            const overlaps = (s) => events.get(Number(track.dataset.room)).some((e) => e.start < s.end && e.end > s.start);
            track.addEventListener('mousemove', (e) => {
                if (e.target.closest('.ev')) { ghost.hidden = true; return; }
                const s = slotAt(e.clientX);
                ghost.hidden = false;
                ghost.classList.toggle('is-blocked', overlaps(s));
                ghost.style.left = pct(s.start);
                ghost.style.width = `${((s.end - s.start) / span) * 100}%`;
                ghost.textContent = `+ ${toHHMM(s.start)}`;
            });
            track.addEventListener('mouseleave', () => { ghost.hidden = true; });
            track.addEventListener('click', (e) => {
                if (e.target.closest('.ev')) return;
                const s = slotAt(e.clientX);
                const startDate = new Date(`${state.fecha}T${toHHMM(s.start)}:00`);
                if (startDate - new Date() < 3600000) {
                    toast('Ese horario ya no se puede reservar', 'info', 'Las reservas necesitan al menos 1 hora de anticipación.');
                    return;
                }
                if (overlaps(s)) {
                    toast('Ese bloque está ocupado', 'info', 'Elige un espacio libre en la agenda.');
                    return;
                }
                window.location.hash = `#/nueva-reserva?sede=${state.sedeId}&fecha=${state.fecha}&desde=${toHHMM(s.start)}&hasta=${toHHMM(s.end)}&sala=${track.dataset.room}`;
            });
        });
    }

    sedeSel.onchange = () => { state.sedeId = sedeSel.value; load(); };
    fechaInput.onchange = () => { if (fechaInput.value) { state.fecha = fechaInput.value; load(); } };
    card.querySelectorAll('[data-shift]').forEach((b) => {
        b.onclick = () => { state.fecha = shiftDay(state.fecha, Number(b.dataset.shift)); fechaInput.value = state.fecha; load(); };
    });
    card.querySelector('[data-today]').onclick = () => { state.fecha = todayIso(); fechaInput.value = state.fecha; load(); };
    window.addEventListener('hashchange', () => clearInterval(timer), { once: true });

    await load();
}

function eventHtml(e, pct, span, i) {
    const width = `${((e.end - e.start) / span) * 100}%`;
    const time = `${toHHMM(e.start)} – ${toHHMM(e.end)}`;
    if (e.kind === 'busy') {
        return `<div class="ev ev--busy" style="left:${pct(e.start)};width:${width}" data-tooltip="Ocupado · ${time}"><span>Ocupado</span></div>`;
    }
    const b = e.booking;
    const who = e.kind === 'mine' ? 'Tu reserva' : b.memberName;
    return `
        <button type="button" class="ev ev--${e.kind}" style="left:${pct(e.start)};width:${width};--i:${i}" data-booking="${b.id}"
                data-tooltip="${esc(`${who} · ${time} · ${STATUS_LABELS[b.status]}`)}">
            <strong>${esc(who)}</strong><span>${fmtTime(b.startTime)} – ${fmtTime(b.endTime)}</span>
        </button>`;
}
