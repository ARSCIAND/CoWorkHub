# CoWorkHub

Plataforma web para gestionar una red de espacios de coworking: sedes, salas, equipamiento, planes de membresía, miembros y **reservas por horas** con servicios adicionales, cálculo de costos, políticas de cancelación y control de acceso por roles.

Proyecto final del curso **Spring Boot (R2)** de Campuslands. Integra los módulos 01 a 08: fundamentos, inyección de dependencias, JPA, relaciones, arquitectura por capas, documentación OpenAPI, manejo de excepciones y seguridad con JWT.

## Integrantes

| Nombre | GitHub |
|---|---|
| ARSCIAND | [@ARSCIAND](https://github.com/ARSCIAND) |

## Tecnologías

| Capa | Tecnología |
|---|---|
| Lenguaje | Java 21 |
| Framework | Spring Boot 4.1.3 (Web MVC, Data JPA, Validation, Security, Actuator) |
| Persistencia | Hibernate 7 / JPA, MySQL 8 |
| Seguridad | Spring Security 7, JWT (jjwt 0.13, HMAC-SHA256), BCrypt |
| Documentación | springdoc-openapi 3 (Swagger UI) |
| Build | Maven (wrapper incluido: `mvnw` / `mvnw.cmd`) |
| Frontend | HTML, CSS y JavaScript (ES modules, sin frameworks) |
| Pruebas de API | Colección Postman (ejecutable con Newman) |
| Utilidades | Lombok |

## Prerrequisitos

- **JDK 21** (`java -version`)
- **MySQL 8** local, o **Docker** para levantarlo en un contenedor
- Un servidor estático para el frontend: **Python 3** (`python -m http.server`), **Node.js** (`npx serve`) o la extensión Live Server de VS Code
- Opcional: **Postman** o **Newman** para ejecutar la colección de pruebas

No hace falta instalar Maven: el proyecto trae el wrapper.

## Instalación

```bash
git clone https://github.com/ARSCIAND/CoWorkHub.git
cd CoWorkHub
```

### 1. Base de datos MySQL

La aplicación espera la base `coworkhub` con el usuario `coworkhub` / contraseña `coworkhub`.

**Opción A: MySQL local**

```sql
CREATE DATABASE coworkhub CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'coworkhub'@'localhost' IDENTIFIED BY 'coworkhub';
GRANT ALL PRIVILEGES ON coworkhub.* TO 'coworkhub'@'localhost';
FLUSH PRIVILEGES;
```

**Opción B: Docker**

```bash
docker run -d --name coworkhub-mysql -p 3306:3306 \
  -e MYSQL_ROOT_PASSWORD=root \
  -e MYSQL_DATABASE=coworkhub \
  -e MYSQL_USER=coworkhub \
  -e MYSQL_PASSWORD=coworkhub \
  mysql:8.4
```

Las tablas **no se crean a mano**: con `spring.jpa.hibernate.ddl-auto=create` Hibernate las genera al arrancar y ejecuta `src/main/resources/import.sql` con los datos de prueba. Cada arranque deja la base en su estado inicial.

Si prefieres crear el esquema tú mismo, `src/main/resources/migration.sql` contiene el esquema completo y los mismos datos:

```bash
mysql -u coworkhub -p < src/main/resources/migration.sql
# y arranca la app con DDL_AUTO=none
```

### 2. Variables de entorno

Todas son opcionales: tienen valores por defecto para desarrollo en `application.properties`.

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `PORT` | `8080` | Puerto del backend |
| `DB_URL` | `jdbc:mysql://localhost:3306/coworkhub` | URL JDBC de MySQL |
| `DB_USERNAME` | `coworkhub` | Usuario de MySQL |
| `DB_PASSWORD` | `coworkhub` | Contraseña de MySQL |
| `DDL_AUTO` | `create` | Estrategia de Hibernate (`create`, `none`, `validate`…) |
| `COWORKHUB_JWT_SECRET` | clave de desarrollo | Clave HMAC del JWT (mínimo 32 bytes; la app no arranca si es más corta) |
| `COWORKHUB_JWT_EXPIRATION_MINUTES` | `60` | Vigencia del token |
| `COWORKHUB_CORS_ORIGINS` | `http://localhost:5500,http://127.0.0.1:5500,…` | Orígenes permitidos para el frontend |
| `COWORKHUB_ZONA_HORARIA` | zona del sistema | Zona horaria del `Clock` (ej. `America/Bogota`) |

En producción cambia **siempre** `COWORKHUB_JWT_SECRET`.

## Ejecución

### Backend

```bash
# Linux / macOS
./mvnw spring-boot:run

# Windows
mvnw.cmd spring-boot:run
```

O compilando el jar:

```bash
./mvnw clean package
java -jar target/coworkhub-1.0.0.jar
```

Comprobación: `GET http://localhost:8080/actuator/health` → `{"status":"UP"}`

### Frontend

El frontend está en `frontend/` y consume la API en `http://localhost:8080`. Sírvelo en el puerto **5500**, que es el origen permitido por CORS:

```bash
python -m http.server 5500 --directory frontend
# o
npx serve -l 5500 frontend
```

Abre `http://localhost:5500`. En la pantalla de login, la sección **Usuarios de prueba** inicia sesión con un clic. Para usar otra URL de API: `http://localhost:5500/?api=http://otro-host:8080`.

## Usuarios y roles

| Usuario | Contraseña | Rol | Qué puede hacer |
|---|---|---|---|
| `admin` | `admin123` | ADMIN | Todo. Es el único que crea, edita o elimina catálogos (sedes, salas, equipamiento, servicios, planes) |
| `recepcion` | `recep123` | RECEPTIONIST | Gestiona miembros (registrar, editar, suspender, activar) y todas las reservas (crear para cualquier miembro, confirmar, completar, cancelar) |
| `ana` | `ana123` | MEMBER | Consulta catálogos y disponibilidad; crea, ve, modifica y cancela **solo sus** reservas; ve **solo su** consumo |
| `carlos` | `carlos123` | MEMBER | Igual que `ana`, con sus propios datos |

Las contraseñas se guardan con BCrypt. El login (`POST /auth/login`) devuelve un JWT que se envía como `Authorization: Bearer <token>`.

## Documentación de la API

- **Swagger UI:** http://localhost:8080/doc/swagger-ui.html (botón **Authorize** para pegar el token)
- **OpenAPI JSON:** http://localhost:8080/v3/api-docs. Copia exportada en [`docs/openapi.json`](docs/openapi.json)
- Grupos: *todo*, *autenticación*, *catálogos*, *miembros*, *reservas*
- Análisis y diseño (actores, casos de uso, glosario, modelo ER, trazabilidad, supuestos): [`docs/ANALISIS.md`](docs/ANALISIS.md)

### Endpoints principales

| Recurso | Endpoints |
|---|---|
| Autenticación | `POST /auth/login`, `GET /auth/perfil` |
| Catálogos | `GET/POST /api/{sedes,salas,equipamientos,servicios-adicionales,planes}`, `GET/PUT/DELETE /api/.../{id}` (`/api/salas?sedeId=`) |
| Miembros | `GET /api/miembros?nombre=&estado=`, `GET/POST/PUT/DELETE`, `PATCH /{id}/suspender`, `PATCH /{id}/activar`, `GET /{id}/consumo?mes=yyyy-MM` |
| Disponibilidad | `GET /api/disponibilidad?sedeId&fecha&horaInicio&horaFin[&capacidadMinima&equipamientoIds]` |
| Reservas | `POST /api/reservas`, `GET /api/reservas[?miembroId \| ?salaId&fecha \| ?estado]`, `GET /{id}`, `POST/DELETE /{id}/servicios[/{servicioId}]`, `POST /{id}/{confirmar,cancelar,completar}` |

Todos los errores responden con el mismo cuerpo:

```json
{ "error": "La sala ya tiene una reserva que se cruza con ese horario", "codigo": "RN-01", "timestamp": "2026-12-14T09:00:00Z" }
```

| HTTP | Cuándo |
|---|---|
| 400 `VALIDACION` | Datos inválidos, JSON mal formado, parámetros erróneos |
| 401 `NO_AUTENTICADO` | Sin token, token alterado o vencido, credenciales incorrectas |
| 403 `ACCESO_DENEGADO` | El rol no tiene permiso o el recurso es de otro miembro |
| 404 `NO_ENCONTRADO` | El recurso no existe |
| 409 `RN-xx` / `CONFLICTO` | Se viola una regla de negocio o hay un conflicto de concurrencia |

## Reglas de negocio implementadas

| Regla | Descripción | Dónde |
|---|---|---|
| RN-01 | Sin solapamiento de reservas activas en una sala (contiguas sí); seguro ante solicitudes simultáneas | `BookingServiceImpl.create`: bloqueo pesimista de miembro y sala + `existsOverlap` |
| RN-02 | Duración de 30 min a 8 h, en múltiplos de 30 min, mismo día | `BookingServiceImpl` |
| RN-03 | Dentro del horario de la sede, futura y con al menos 1 h de anticipación | `BookingServiceImpl` (con `Clock` inyectado) |
| RN-04 | Sala activa y asistentes ≤ capacidad | `BookingServiceImpl` |
| RN-05 | Solo miembros ACTIVE reservan | `BookingServiceImpl` |
| RN-06 | Reservas activas futuras ≤ máximo del plan | `BookingServiceImpl` |
| RN-07 | Horas del plan sin costo; excedentes a `tarifa × (1 − descuento)`; servicios `cantidad × precio`, con precio congelado | `PlanUsageCalculator`, `BookingItem.appliedUnitPrice` |
| RN-08 | Cancelación ≥ 24 h sin cargo; 24 h–2 h cargo del 50 % de la sala; < 2 h no se puede | `UniformCancellationPolicy` |
| RN-09 | Transiciones PENDING→CONFIRMED→COMPLETED; PENDING/CONFIRMED→CANCELLED | `BookingStatus.canTransitionTo` |
| RN-10 | Servicios solo se modifican en PENDING | `BookingServiceImpl.addService/removeService` |
| RN-11 | Unicidad de documento, email, usuario, sala por sede y nombres de catálogos | Servicios + restricciones `UNIQUE` |
| RN-12 | No se elimina lo que está en uso | Servicios de catálogos y miembros |
| RN-13 | Cada rol hace solo lo permitido | `SecurityConfig` + `@PreAuthorize` + `OwnershipChecker` |

## Pruebas con Postman

[`docs/CoWorkHub.postman_collection.json`](docs/CoWorkHub.postman_collection.json) contiene los **14 escenarios de aceptación**, más pruebas extra de otros endpoints y una carpeta de limpieza. Cada petición tiene tests automáticos (código HTTP, cuerpo de error y `codigo` de regla).

1. Arranca el backend **recién** (los escenarios 5, 6 y 7 usan reservas de `import.sql` cuyas horas se calculan al arrancar).
2. Importa la colección en Postman y ejecútala completa con **Run collection**, en orden. La carpeta *0. Preparación* guarda los tokens y una fecha futura aleatoria.

Con Newman:

```bash
npx newman run docs/CoWorkHub.postman_collection.json
```

| # | Escenario | Esperado |
|---|---|---|
| 1 | Reservar sala libre con 2 servicios | 201 con costo calculado |
| 2 | Reserva que se cruza | 409 RN-01 |
| 3 | 10:00–11:00 junto a una de 09:00–10:00 | 201 |
| 4 | 45 minutos / fuera del horario de la sede | 409 RN-02 / RN-03 |
| 5 | Cancelar con 30 h de anticipación | 200, cargo 0 |
| 6 | Cancelar con 5 h de anticipación | 200, cargo 50 % |
| 7 | Cancelar con 1 h de anticipación | 409 RN-08 |
| 8 | Confirmar una reserva cancelada | 409 RN-09 |
| 9 | Un miembro ve la reserva de otro | 403 |
| 10 | Sin token / token alterado | 401 |
| 11 | Eliminar sala con reservas futuras | 409 RN-12 |
| 12 | Crear sede sin nombre | 400 |
| 13 | Dos solicitudes simultáneas iguales | una 201 y otra 409 |
| 14 | `GET /api/miembros?estado=SUSPENDED` | solo suspendidos |

## Estructura del proyecto

```
CoWorkHub/
├── src/main/java/com/coworkhub/
│   ├── config/            # Clock, PasswordEncoder, propiedades, OpenAPI, seguridad
│   ├── presentation/      # Controladores REST y manejo global de errores
│   ├── business/          # DTOs (records), servicios (interfaz + impl), excepciones, reglas
│   ├── persistence/       # Entidades JPA y repositorios Spring Data
│   └── security/          # JWT, filtro, UserDetailsService, verificación de propiedad
├── src/main/resources/
│   ├── application.properties
│   ├── import.sql         # Datos de prueba (cargados por Hibernate)
│   └── migration.sql      # Esquema + datos para crear la BD a mano
├── frontend/              # index.html, css/, js/ (vistas por rol)
└── docs/                  # openapi.json, colección Postman, análisis, evidencias
```

Arquitectura por capas: **presentación → negocio → persistencia**. Los controladores solo reciben y validan DTOs (`@Valid`) y delegan; los servicios tienen las reglas y las transacciones (`@Transactional`); los repositorios cargan las relaciones con `@EntityGraph` / `join fetch` para evitar N+1. Todas las relaciones son `LAZY` y `open-in-view` está desactivado.

## Evidencias

Capturas del frontend en [`docs/evidencias`](docs/evidencias):

| Pantalla | Archivo |
|---|---|
| Panel del administrador | `01-panel-admin.jpg` |
| Error de regla de negocio en el formulario (RN-06) | `02-error-rn06.jpg` |
| Reserva creada con su costo | `03-reserva-creada.jpg` |
| Detalle de reserva con servicios, confirmada | `04-detalle-reserva.jpg` |
| Catálogo de salas | `05-salas.jpg` |
| Panel de un miembro con su consumo de horas | `06-panel-miembro.jpg` |

Las pruebas de la API se verifican ejecutando la colección Postman descrita arriba.
