# CoWorkHub: análisis y diseño

## 1. Contexto y alcance

CoWorkHub administra una red de espacios de coworking con varias **sedes**. Cada sede tiene **salas** de distinto tipo (salas de reuniones, oficinas privadas, escritorios) con capacidad, tarifa por hora y equipamiento. Los **miembros** pertenecen a un **plan de membresía** que les da horas mensuales incluidas, un descuento sobre las horas excedentes y un tope de reservas activas. Los miembros **reservan** salas por bloques de 30 minutos y pueden añadir **servicios adicionales** (café, refrigerios, impresiones).

**Dentro del alcance:** API REST con autenticación JWT y tres roles; catálogos; miembros con su cuenta de usuario; búsqueda de disponibilidad; reservas con cálculo de costos, estados y cancelación con cargos; reporte de consumo mensual; documentación OpenAPI; frontend web.

**Fuera del alcance:** pagos y facturación electrónica, notificaciones por correo, reservas recurrentes, multi-moneda, registro público de usuarios (los miembros los registra el personal), recuperación de contraseña y refresh tokens.

## 2. Actores

| Actor | Descripción | Permisos |
|---|---|---|
| **Administrador** (ADMIN) | Dueño u operador de la red | Todo. Único que crea, edita o elimina catálogos |
| **Recepcionista** (RECEPTIONIST) | Personal de recepción de las sedes | Gestiona miembros y **todas** las reservas; lee catálogos |
| **Miembro** (MEMBER) | Cliente con plan de membresía | Lee catálogos y disponibilidad; gestiona **solo sus** reservas; ve **solo su** consumo |
| **Visitante** (anónimo) | Cualquiera sin token | Solo login, health y documentación |

## 3. Casos de uso

| ID | Caso de uso | Actores | Requisito |
|---|---|---|---|
| CU-01 | Iniciar sesión y obtener un token | Todos | RF-01 |
| CU-02 | Consultar mi perfil | Autenticados | RF-01 |
| CU-03 | Gestionar sedes, salas, equipamiento, servicios y planes (CRUD) | ADMIN | RF-02 |
| CU-04 | Consultar catálogos | Autenticados | RF-02 |
| CU-05 | Registrar miembro con su cuenta | ADMIN, RECEPTIONIST | RF-03 |
| CU-06 | Buscar, editar, suspender, activar y eliminar miembros | ADMIN, RECEPTIONIST | RF-03, RF-04 |
| CU-07 | Buscar salas disponibles por sede, fecha, horario, capacidad y equipamiento | Autenticados | RF-05 |
| CU-08 | Crear una reserva con servicios | MEMBER (propia), ADMIN, RECEPTIONIST | RF-06, RF-07 |
| CU-09 | Consultar reservas (por miembro, sala y fecha, o estado) | MEMBER (propias), personal (todas) | RF-08 |
| CU-10 | Agregar o quitar servicios de una reserva pendiente | Dueño, personal | RF-09 |
| CU-11 | Confirmar una reserva | ADMIN, RECEPTIONIST | RF-10 |
| CU-12 | Completar una reserva | ADMIN, RECEPTIONIST | RF-10 |
| CU-13 | Cancelar una reserva (con cargo según anticipación) | Dueño, personal | RF-11 |
| CU-14 | Consultar consumo mensual de horas | MEMBER (propio), personal | RF-12 |

```mermaid
flowchart LR
    A((ADMIN)) --> CU03[Gestionar catálogos]
    A --> R((Recepción))
    R --> CU05[Gestionar miembros]
    R --> CU11[Confirmar / completar reservas]
    M((Miembro)) --> CU07[Buscar disponibilidad]
    M --> CU08[Crear reserva]
    M --> CU10[Servicios de la reserva]
    M --> CU13[Cancelar reserva]
    M --> CU14[Ver consumo]
    R --> CU08
    R --> CU13
```

*(ADMIN hereda lo de recepción; el personal puede hacer sobre cualquier reserva lo que el miembro hace sobre las suyas.)*

## 4. Glosario

| Término | Definición |
|---|---|
| **Sede** (Location) | Espacio físico con dirección y horario de apertura y cierre |
| **Sala** (Room) | Espacio reservable de una sede: sala de reuniones, oficina privada o escritorio |
| **Equipamiento** (Equipment) | Recurso fijo de una sala (proyector, pizarra…); relación N:N con salas |
| **Plan de membresía** (MembershipPlan) | Horas incluidas por mes, % de descuento en horas excedentes y máximo de reservas activas |
| **Miembro** (Member) | Cliente con documento, email, plan y estado (ACTIVE / SUSPENDED) |
| **Cuenta de usuario** (UserAccount) | Credenciales y rol. Un MEMBER tiene una cuenta 1:1 con su miembro; el personal no tiene miembro |
| **Reserva** (Booking) | Uso de una sala por un miembro en un intervalo, con asistentes, estado y costos |
| **Servicio adicional** (AdditionalService) | Producto que se agrega a una reserva con precio unitario |
| **Ítem de reserva** (BookingItem) | Servicio dentro de una reserva, con cantidad y **precio aplicado** congelado |
| **Reserva activa** | Reserva en estado PENDING o CONFIRMED |
| **Horas consumidas** | Duración de las reservas del mes no canceladas, más las canceladas con cargo |
| **Horas excedentes** | Horas de una reserva que superan las incluidas en el plan para ese mes |
| **Cargo por cancelación** | 50 % del costo de sala cuando se cancela entre 24 h y 2 h antes |

## 5. Modelo entidad-relación

```mermaid
erDiagram
    LOCATIONS ||--o{ ROOMS : tiene
    ROOMS }o--o{ EQUIPMENT : "room_equipment"
    MEMBERSHIP_PLANS ||--o{ MEMBERS : agrupa
    MEMBERS ||--o| USER_ACCOUNTS : "cuenta (1:1)"
    MEMBERS ||--o{ BOOKINGS : hace
    ROOMS ||--o{ BOOKINGS : recibe
    BOOKINGS ||--o{ BOOKING_ITEMS : contiene
    ADDITIONAL_SERVICES ||--o{ BOOKING_ITEMS : "se usa en"

    LOCATIONS {
        bigint id PK
        varchar name UK
        varchar city
        varchar address
        time opening_time
        time closing_time
    }
    ROOMS {
        bigint id PK
        bigint location_id FK
        varchar name "UK con location_id"
        varchar type "MEETING_ROOM | PRIVATE_OFFICE | DESK"
        int capacity
        decimal hourly_rate
        boolean active
    }
    EQUIPMENT {
        bigint id PK
        varchar name UK
    }
    MEMBERSHIP_PLANS {
        bigint id PK
        varchar name UK
        int included_hours_per_month
        decimal overage_discount "porcentaje"
        int max_active_bookings
    }
    MEMBERS {
        bigint id PK
        varchar document_number UK
        varchar full_name
        varchar email UK
        varchar status "ACTIVE | SUSPENDED"
        bigint plan_id FK
    }
    USER_ACCOUNTS {
        bigint id PK
        varchar username UK
        varchar password "BCrypt"
        varchar role "ADMIN | RECEPTIONIST | MEMBER"
        bigint member_id FK "UK, null para el personal"
    }
    BOOKINGS {
        bigint id PK
        bigint room_id FK
        bigint member_id FK
        datetime start_time
        datetime end_time
        int attendees
        varchar status "PENDING | CONFIRMED | COMPLETED | CANCELLED"
        decimal room_cost
        decimal services_cost
        decimal total_cost
        decimal cancellation_fee
        bigint version "bloqueo optimista"
    }
    ADDITIONAL_SERVICES {
        bigint id PK
        varchar name UK
        decimal unit_price
    }
    BOOKING_ITEMS {
        bigint id PK
        bigint booking_id FK
        bigint service_id FK "UK con booking_id"
        int quantity
        decimal applied_unit_price
    }
```

**Decisiones de mapeo JPA**

- Todas las asociaciones son `LAZY`. Las consultas que necesitan relaciones las cargan con `@EntityGraph` o `join fetch` (sin N+1), y `spring.jpa.open-in-view=false`.
- Lado dueño: `Room.location`, `Room.equipment` (`@JoinTable room_equipment`), `Member.plan`, `UserAccount.member`, `Booking.room`, `Booking.member`, `BookingItem.booking`, `BookingItem.service`.
- `Booking → items` con `cascade = ALL` y `orphanRemoval = true`: los ítems viven y mueren con su reserva.
- `Member → account` con cascade: registrar un miembro crea también su cuenta.
- Índices en `bookings(room_id, start_time, end_time)` y `bookings(member_id, start_time)` para las consultas de solapamiento y de consumo.

## 6. Diagrama de estados de la reserva (RN-09)

```mermaid
stateDiagram-v2
    [*] --> PENDING : crear
    PENDING --> CONFIRMED : confirmar (personal)
    CONFIRMED --> COMPLETED : completar (personal)
    PENDING --> CANCELLED : cancelar
    CONFIRMED --> CANCELLED : cancelar
    COMPLETED --> [*]
    CANCELLED --> [*]
```

## 7. Cálculo de costos (RN-07 y RN-08)

1. Se suman las **horas consumidas** del miembro en el mes de la reserva, antes de ella.
2. Las horas de la nueva reserva que caben en `horasIncluidas − consumidas` cuestan **0**.
3. Las horas restantes (excedentes) cuestan `tarifaHora × (1 − descuento/100)` cada una.
4. Servicios: `Σ cantidad × precioUnitario`. El precio se **congela** en `applied_unit_price`: si el catálogo cambia después, la reserva no cambia.
5. `total = costoSala + costoServicios`.
6. Al cancelar: con ≥ 24 h de anticipación el cargo es 0 y las horas vuelven al plan; entre 24 h y 2 h el cargo es el 50 % del costo de sala y las horas siguen contando; con < 2 h (o ya iniciada) la cancelación se rechaza. Tras cancelar, `total = cargo`.

*Ejemplo:* plan Profesional (30 h, 15 %), con 29 h ya consumidas, reserva 3 h en una sala de $50.000/h. 1 h incluida + 2 h excedentes × 50.000 × 0,85 = **$85.000** de sala.

## 8. Matriz de trazabilidad

| Requisito / Regla | Endpoint(s) | Clase principal | Prueba (Postman) |
|---|---|---|---|
| RF-01 Autenticación | `POST /auth/login`, `GET /auth/perfil` | `AuthController`, `AuthServiceImpl`, `JwtService` | Preparación, escenario 10 |
| RF-02 Catálogos | `/api/sedes`, `/salas`, `/equipamientos`, `/servicios-adicionales`, `/planes` | `*Controller`, `*ServiceImpl` de catálogos | Escenarios 11, 12 |
| RF-03/04 Miembros | `/api/miembros`, `/suspender`, `/activar` | `MemberController`, `MemberServiceImpl` | Escenario 14 |
| RF-05 Disponibilidad | `GET /api/disponibilidad` | `AvailabilityServiceImpl` | Otros: disponibilidad |
| RF-06/07 Crear reserva | `POST /api/reservas` | `BookingServiceImpl.create`, `PlanUsageCalculator` | Escenarios 1–4, 13 |
| RF-08 Consultar reservas | `GET /api/reservas`, `/{id}` | `BookingServiceImpl.search` | Escenarios 9, 13 |
| RF-09 Servicios | `POST/DELETE /api/reservas/{id}/servicios` | `BookingServiceImpl.addService/removeService` | Otros: servicios |
| RF-10 Confirmar/completar | `POST /{id}/confirmar`, `/completar` | `BookingServiceImpl` | Escenario 8 |
| RF-11 Cancelar | `POST /{id}/cancelar` | `UniformCancellationPolicy` | Escenarios 5–7 |
| RF-12 Consumo | `GET /api/miembros/{id}/consumo` | `MemberServiceImpl.consumption` | Otros: consumo |
| RF-13 Documentación | `/doc/swagger-ui.html`, `/v3/api-docs` | `OpenApiConfig` | `docs/openapi.json` |
| RF-14 Errores uniformes | Todos | `GlobalExceptionHandler`, `SecurityErrorWriter` | Tests de cuerpo de error |
| RF-15 Frontend | `frontend/` | `app.js` y vistas | `docs/evidencias` |
| RN-01 Solapamiento / concurrencia | `POST /api/reservas` | `RoomRepository.findByIdForUpdate`, `BookingRepository.existsOverlap` | 2, 3, 13 |
| RN-02 Duración | `POST /api/reservas` | `BookingServiceImpl` | 4a |
| RN-03 Horario y anticipación | `POST /api/reservas` | `BookingServiceImpl` + `Clock` | 4b |
| RN-04 Sala activa y capacidad | `POST /api/reservas` | `BookingServiceImpl` | Otros: RN-04 |
| RN-05 Miembro activo | `POST /api/reservas` | `BookingServiceImpl` | Otros: RN-05 |
| RN-06 Máximo de reservas activas | `POST /api/reservas` | `BookingServiceImpl` | (frontend, evidencia 02) |
| RN-07 Costos | `POST /api/reservas`, servicios | `PlanUsageCalculator` | 1, otros: servicios |
| RN-08 Cancelación | `POST /{id}/cancelar` | `UniformCancellationPolicy` | 5, 6, 7 |
| RN-09 Estados | confirmar / completar / cancelar | `BookingStatus.canTransitionTo` | 8 |
| RN-10 Servicios solo en PENDING | servicios | `BookingServiceImpl` | Otros: RN-10 |
| RN-11 Unicidad | POST/PUT de catálogos y miembros | Servicios + `UNIQUE` | Otros: RN-11 |
| RN-12 No borrar en uso | DELETE de catálogos y miembros | Servicios de catálogos | 11 |
| RN-13 Permisos por rol | Todos | `SecurityConfig`, `@PreAuthorize`, `OwnershipChecker` | 9, 10, otros: 403 |

## 9. Supuestos

1. **Zona horaria:** todas las fechas son hora local de la red (sin offset). La zona del `Clock` se puede fijar con `COWORKHUB_ZONA_HORARIA`.
2. **Mes de consumo:** una reserva cuenta en el mes en que **empieza**. Como dura como máximo 8 h y no cruza la medianoche, nunca se reparte entre dos meses.
3. **Horas consumidas:** cuentan las reservas no canceladas (PENDING, CONFIRMED, COMPLETED) y las canceladas **con cargo**. Las canceladas sin cargo devuelven sus horas al plan.
4. **Orden de consumo:** las horas incluidas se asignan en orden de creación de las reservas. Cancelar una reserva no recalcula el costo de las demás ya creadas.
5. **Cargo de cancelación:** 50 % del **costo de sala** (no de servicios). Si la sala salió gratis por estar dentro del plan, el cargo es 0, pero las horas siguen consumidas.
6. **Límites de anticipación:** exactamente 24 h antes ya es "≥ 24 h" (sin cargo); exactamente 2 h antes ya es "≥ 2 h" (se puede cancelar con cargo).
7. **Reserva por parte del personal:** RECEPTIONIST y ADMIN deben indicar `memberId`; un MEMBER puede omitirlo (se usa el suyo) o enviar el suyo; si envía otro, recibe 403.
8. **Miembros sin cuenta:** un miembro puede existir sin cuenta (lo atiende recepción). Al registrar un miembro desde la API se crea siempre su cuenta MEMBER.
9. **Suspensión:** suspender a un miembro no cancela sus reservas existentes; solo impide crear nuevas (RN-05).
10. **Eliminación (RN-12):** no se elimina una sala con reservas (de cualquier estado), una sede que tenga salas, un equipamiento asignado a salas, un servicio usado en reservas, un plan con miembros, ni un miembro con reservas.
11. **Moneda:** pesos colombianos, con 2 decimales en la base de datos.
12. **Concurrencia (RN-01):** la creación bloquea con `SELECT … FOR UPDATE` primero al miembro y luego a la sala, siempre en ese orden para evitar deadlocks. Dos solicitudes iguales se serializan: la segunda ve la primera reserva y responde 409. `@Version` en `Booking` protege contra cambios de estado concurrentes.
