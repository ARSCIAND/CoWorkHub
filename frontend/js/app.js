import { api, session } from './api.js';
import { icon } from './icons.js';
import './theme.js';
import { ROLE_LABELS, esc, openModal, skeleton, toastError, withLoading } from './ui.js';
import { openPalette, themeCommands } from './palette.js';
import { renderAgenda } from './views/agenda.js';
import { renderBookings, showBookingDetail } from './views/bookings.js';
import { renderCatalog } from './views/catalogs.js';
import { renderMyConsumption } from './views/consumption.js';
import { renderHome } from './views/home.js';
import { renderMembers } from './views/members.js';
import { renderNewBooking } from './views/newBooking.js';

const ALL = ['ADMIN', 'RECEPTIONIST', 'MEMBER'];
const STAFF = ['ADMIN', 'RECEPTIONIST'];

/** Rutas: qué roles las ven, su icono y una descripción corta que aparece bajo el título. */
const ROUTES = [
    { section: 'General' },
    { path: 'inicio', label: 'Inicio', icon: 'home', roles: ALL, render: renderHome, description: 'Resumen de tu actividad' },
    { path: 'nueva-reserva', label: 'Reservar sala', icon: 'plus', roles: ALL, render: renderNewBooking, description: 'Busca una sala libre y resérvala en tres pasos' },
    { path: 'reservas', label: 'Reservas', memberLabel: 'Mis reservas', icon: 'calendar', roles: ALL, render: renderBookings, description: 'Consulta, filtra y gestiona las reservas' },
    { path: 'agenda', label: 'Agenda', icon: 'agenda', roles: ALL, render: renderAgenda, description: 'Ocupación de las salas por hora; haz clic en un espacio libre para reservarlo' },
    { path: 'consumo', label: 'Mi consumo', icon: 'gauge', roles: ['MEMBER'], render: renderMyConsumption, description: 'Horas de tu plan usadas en el mes' },
    { path: 'miembros', label: 'Miembros', icon: 'users', roles: STAFF, render: renderMembers, description: 'Registra y administra a los miembros' },
    { section: 'Catálogos' },
    { path: 'sedes', label: 'Sedes', icon: 'pin', roles: ALL, render: (ctx) => renderCatalog('sedes', ctx), description: 'Espacios de la red y su horario' },
    { path: 'salas', label: 'Salas', icon: 'door', roles: ALL, render: (ctx) => renderCatalog('salas', ctx), description: 'Salas, oficinas y escritorios de cada sede' },
    { path: 'equipamiento', label: 'Equipamiento', icon: 'tool', roles: ALL, render: (ctx) => renderCatalog('equipamientos', ctx), description: 'Recursos disponibles en las salas' },
    { path: 'servicios', label: 'Servicios', icon: 'coffee', roles: ALL, render: (ctx) => renderCatalog('servicios-adicionales', ctx), description: 'Extras que se agregan a una reserva' },
    { path: 'planes', label: 'Planes', icon: 'star', roles: ALL, render: (ctx) => renderCatalog('planes', ctx), description: 'Planes de membresía y sus beneficios' },
];

const DEMO_USERS = [
    { user: 'admin', pass: 'admin123', role: 'ADMIN', icon: 'star', tone: 'tone-violet' },
    { user: 'recepcion', pass: 'recep123', role: 'RECEPTIONIST', icon: 'users', tone: 'tone-info' },
    { user: 'ana', pass: 'ana123', role: 'MEMBER', icon: 'calendar', tone: 'tone-success' },
    { user: 'carlos', pass: 'carlos123', role: 'MEMBER', icon: 'calendar', tone: 'tone-warning' },
];

const HERO_FEATURES = [
    ['search', 'Disponibilidad en tiempo real por sede y horario'],
    ['money', 'Costo calculado al instante con las horas de tu plan'],
    ['clock', 'Cancelaciones claras: sin cargo con 24 h de anticipación'],
];

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- atajos de teclado

const SHORTCUTS = [
    ['/', 'Ir al buscador de la página'],
    ['N', 'Reservar una sala'],
    ['I', 'Volver al inicio'],
    ['R', 'Ver reservas'],
    ['A', 'Abrir la agenda'],
    ['Ctrl K', 'Buscar páginas y acciones'],
    ['?', 'Mostrar esta ayuda'],
    ['Esc', 'Cerrar ventanas y menús'],
];

function showShortcuts() {
    if (document.querySelector('.modal-backdrop')) return;
    openModal({
        title: 'Atajos de teclado',
        render(body) {
            body.innerHTML = `
                <p class="muted">Funcionan en cualquier pantalla, mientras no estés escribiendo en un campo.</p>
                <ul class="shortcut-list">${SHORTCUTS.map(([k, t]) => `<li><kbd>${esc(k)}</kbd><span>${esc(t)}</span></li>`).join('')}</ul>`;
        },
    });
}

/** Paleta de comandos: páginas permitidas para el rol, acciones rápidas y apariencia. */
function showPalette() {
    const current = session.get();
    if (!current) return;
    document.querySelectorAll('.modal-backdrop:not(.is-closing):not(.palette-backdrop) .modal__close').forEach((b) => b.click());
    const go = (hash) => () => { window.location.hash = hash; };
    const pages = ROUTES.filter((r) => r.roles && r.roles.includes(current.role)).map((r) => ({
        group: 'Ir a', label: current.role === 'MEMBER' && r.memberLabel ? r.memberLabel : r.label,
        hint: r.description, icon: r.icon, run: go(`#/${r.path}`),
    }));
    const actions = [
        { group: 'Acciones', label: 'Nueva reserva', icon: 'plus', key: 'N', keywords: 'crear reservar sala', run: go('#/nueva-reserva') },
        ...(current.role !== 'MEMBER' ? [{ group: 'Acciones', label: 'Registrar miembro', icon: 'users', keywords: 'nuevo usuario cuenta crear registrar', run: go('#/miembros?nuevo=1') }] : []),
        { group: 'Acciones', label: 'Reservas pendientes', icon: 'clock', keywords: 'por confirmar', run: go('#/reservas?estado=PENDING') },
        { group: 'Acciones', label: 'Agenda de hoy', icon: 'agenda', key: 'A', keywords: 'ocupacion calendario', run: go('#/agenda') },
        { group: 'Acciones', label: 'Atajos de teclado', icon: 'keyboard', key: '?', keywords: 'ayuda teclas', run: showShortcuts },
        { group: 'Acciones', label: 'Cerrar sesión', icon: 'logout', keywords: 'salir logout', run: () => $('logout-btn').click() },
    ];
    openPalette([...actions, ...pages, ...themeCommands()], (text) => {
        const id = text.replace(/^#/, '');
        if (!/^\d+$/.test(id)) return [];
        return [{
            group: 'Reserva', label: `Abrir reserva #${id}`, icon: 'eye', hint: 'Ver el detalle, sus servicios y acciones',
            run: () => showBookingDetail(Number(id), current, () => route()),
        }];
    });
}

function onShortcut(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        showPalette();
        return;
    }
    const typing = e.target instanceof Element && e.target.closest('input, select, textarea, [contenteditable]');
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !session.get()) return;
    const key = e.key.toLowerCase();
    if (key === '/') {
        const search = document.querySelector('#view input[type="search"], #view [data-search], #view input[name="texto"]');
        if (search) { e.preventDefault(); search.focus(); }
    } else if (key === 'n') {
        window.location.hash = '#/nueva-reserva';
    } else if (key === 'i') {
        window.location.hash = '#/inicio';
    } else if (key === 'r') {
        window.location.hash = '#/reservas';
    } else if (key === 'a') {
        window.location.hash = '#/agenda';
    } else if (e.key === '?') {
        showShortcuts();
    }
}

// ---------------------------------------------------------------- menú

const closeNav = () => document.body.classList.remove('nav-open');

function buildNav(current) {
    const role = current.role;
    let html = '';
    let pendingSection = null;
    for (const route of ROUTES) {
        if (route.section) { pendingSection = route.section; continue; }
        if (!route.roles.includes(role)) continue;
        if (pendingSection) { html += `<div class="nav__section">${esc(pendingSection)}</div>`; pendingSection = null; }
        const label = role === 'MEMBER' && route.memberLabel ? route.memberLabel : route.label;
        html += `<a class="nav__link" href="#/${route.path}" data-path="${route.path}">${icon(route.icon, 18)}<span>${esc(label)}</span></a>`;
    }
    $('nav').innerHTML = html;
    $('user-name').textContent = current.username;
    $('user-role').textContent = ROLE_LABELS[role];
    $('sidebar-role').textContent = ROLE_LABELS[role];
    $('user-avatar').textContent = current.username.slice(0, 1);
}

function showLogin() {
    closeNav();
    $('app-shell').hidden = true;
    $('login-screen').hidden = false;
    document.title = 'Iniciar sesión · CoWorkHub';
    $('login-form').username.focus();
}

// ---------------------------------------------------------------- enrutador

async function route() {
    const current = session.get();
    if (!current) {
        showLogin();
        return;
    }
    $('login-screen').hidden = true;
    $('app-shell').hidden = false;
    closeNav();
    // Al cambiar de página se cierran las ventanas abiertas de la página anterior
    document.querySelectorAll('.modal-backdrop:not(.is-closing) .modal__close').forEach((b) => b.click());

    const path = (window.location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
    const target = ROUTES.find((r) => r.path === path && r.roles.includes(current.role))
        || ROUTES.find((r) => r.path === 'inicio');
    document.querySelectorAll('#nav .nav__link').forEach((a) =>
        a.classList.toggle('nav__link--active', a.dataset.path === target.path));

    const view = $('view');
    const actions = $('view-actions');
    view.innerHTML = skeleton(6);
    actions.innerHTML = '';
    $('view-subtitle').textContent = target.description || '';
    window.scrollTo({ top: 0 });
    const ctx = {
        session: current,
        view,
        actions,
        setTitle: (t) => { $('view-title').textContent = t; document.title = `${t} · CoWorkHub`; },
        setActions: (html) => { actions.innerHTML = html; },
    };
    try {
        await target.render(ctx);
    } catch (error) {
        if (error.status !== 401) {
            view.innerHTML = `<div class="card"><div class="empty"><span class="empty__icon">${icon('alert', 24)}</span><strong>No se pudo cargar esta sección</strong><span>${esc(error.message)}</span></div></div>`;
            toastError(error);
        }
    }
}

// ---------------------------------------------------------------- arranque

function start() {
    $('menu-btn').innerHTML = icon('menu', 20);
    $('login-note').innerHTML = `${icon('info', 16)}<span>¿Aún no tienes cuenta? La crea la <strong>recepción</strong> cuando te inscribes en un plan: te entregan tu usuario y contraseña en la sede.</span>`;
    $('logout-btn').innerHTML = `${icon('logout', 17)}<span>Cerrar sesión</span>`;
    $('shortcuts-btn').innerHTML = icon('keyboard', 18);
    $('cmdk-btn').innerHTML = `${icon('search', 16)}<span>Buscar o ir a…</span><kbd>Ctrl K</kbd>`;

    $('hero-features').innerHTML = HERO_FEATURES.map(([ic, text], i) =>
        `<li style="--i:${i}">${icon(ic, 18)}<span>${esc(text)}</span></li>`).join('');
    $('demo-users').innerHTML = DEMO_USERS.map((d) => `
        <button type="button" class="demo-user ${d.tone}" data-user="${d.user}" data-pass="${d.pass}">
            <span class="stat__icon" style="width:2rem;height:2rem;border-radius:.6rem">${icon(d.icon, 16)}</span>
            <span><strong>${d.user}</strong><small>${ROLE_LABELS[d.role]}</small></span>
        </button>`).join('');

    const current = session.get();
    if (current) buildNav(current);

    $('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const errorBox = $('login-error');
        errorBox.hidden = true;
        try {
            const login = await withLoading(form.querySelector('button[type="submit"]'),
                () => api.login(form.username.value.trim(), form.password.value));
            const saved = session.set(login);
            form.reset();
            buildNav(saved);
            window.location.hash = '#/inicio';
            route();
        } catch (error) {
            errorBox.innerHTML = `${icon('alert', 18)}<span>${esc(error.message)}</span>`;
            errorBox.hidden = false;
        }
    });

    $('demo-users').addEventListener('click', (e) => {
        const b = e.target.closest('[data-user]');
        if (!b) return;
        const form = $('login-form');
        form.username.value = b.dataset.user;
        form.password.value = b.dataset.pass;
        form.requestSubmit();
    });

    $('logout-btn').addEventListener('click', () => {
        session.clear();
        window.location.hash = '';
        showLogin();
    });
    $('shortcuts-btn').addEventListener('click', showShortcuts);
    $('cmdk-btn').addEventListener('click', showPalette);
    document.addEventListener('keydown', onShortcut);
    $('menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    $('scrim').addEventListener('click', closeNav);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });

    // La barra superior muestra un borde solo cuando se ha hecho scroll
    window.addEventListener('scroll', () => {
        $('topbar').classList.toggle('topbar--scrolled', window.scrollY > 4);
    }, { passive: true });

    window.addEventListener('session-expired', () => {
        showLogin();
        const errorBox = $('login-error');
        errorBox.innerHTML = `${icon('clock', 18)}<span>Tu sesión venció o el token no es válido. Inicia sesión de nuevo.</span>`;
        errorBox.hidden = false;
    });

    window.addEventListener('hashchange', route);
    route();
}

start();
