# CoWorkHub

<p>
  <img alt="Java 21" src="https://img.shields.io/badge/Java-21-E76F00?logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.1" src="https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F?logo=springboot&logoColor=white">
  <img alt="MySQL 8" src="https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white">
  <img alt="JWT" src="https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white">
  <img alt="Pruebas" src="https://img.shields.io/badge/pruebas-22%20pasan-2EA44F">
  <img alt="Frontend" src="https://img.shields.io/badge/Frontend-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-F7DF1E?logo=javascript&logoColor=black">
</p>

Plataforma web para gestionar una red de espacios de coworking: sedes, salas, equipamiento, planes de membresía, miembros y **reservas por horas** con servicios adicionales, cálculo de costos, políticas de cancelación y control de acceso por roles.

Proyecto final del curso **Spring Boot (R2)** de Campuslands. Integra los módulos 01 a 08: fundamentos, inyección de dependencias, JPA, relaciones, arquitectura por capas, documentación OpenAPI, manejo de excepciones y seguridad con JWT.

![Panel del administrador en tema oscuro](docs/evidencias/02-panel-admin-oscuro.jpg)

## Contenido

- [Cumplimiento del enunciado](#cumplimiento-del-enunciado)
- [Integrantes](#integrantes)
- [Tecnologías](#tecnologías)
- [Prerrequisitos](#prerrequisitos)
- [Instalación](#instalación)
- [Ejecución](#ejecución)
- [Usuarios y roles](#usuarios-y-roles)
- [Documentación de la API](#documentación-de-la-api)
- [Reglas de negocio implementadas](#reglas-de-negocio-implementadas)
- [Pruebas automáticas (JUnit 5 + Mockito)](#pruebas-automáticas-junit-5--mockito)
- [Pruebas con Postman](#pruebas-con-postman)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Diseño del frontend](#diseño-del-frontend)
- [Historial del proyecto](#historial-del-proyecto)
- [Convención de commits](#convención-de-commits)
- [Evidencias](#evidencias)

## Cumplimiento del enunciado

Esta sección resume, requisito por requisito, **dónde se puede comprobar** cada punto del enunciado. Los enlaces llevan al archivo exacto.

### Entregables

| Entregable pedido | Dónde está |
|---|---|
| Código fuente por capas (presentación → negocio → persistencia) | [`src/main/java/com/coworkhub`](src/main/java/com/coworkhub/) |
| Un commit por fase | [Historial del proyecto](#historial-del-proyecto) y `git log --oneline` |
| `import.sql` con los datos mínimos (fechas relativas a `CURDATE()`) | [`src/main/resources/import.sql`](src/main/resources/import.sql) |
| `migration.sql` | [`src/main/resources/migration.sql`](src/main/resources/migration.sql) |
| Colección Postman con los 14 escenarios | [`docs/CoWorkHub.postman_collection.json`](docs/CoWorkHub.postman_collection.json) |
| OpenAPI exportado | [`docs/openapi.json`](docs/openapi.json) y Swagger UI en `/doc/swagger-ui.html` |
| Análisis y diseño (actores, casos de uso, modelo ER, estados, trazabilidad, supuestos) | [`docs/ANALISIS.md`](docs/ANALISIS.md) |
| Frontend en HTML, CSS y JavaScript que consume la API | [`frontend/`](frontend) |
| Pruebas automáticas | [`src/test/java/com/coworkhub`](src/test/java/com/coworkhub): 22 pruebas, `./mvnw test` |
| README con instalación, variables de entorno, usuarios, endpoints y evidencias | Este archivo |

### Módulos del curso aplicados

| Módulo | Concepto | Dónde se ve |
|---|---|---|
| 01 Fundamentos | `record` para DTOs, `Optional`, configuración externa con `@Value` | [`BookingDtos.java`](src/main/java/com/coworkhub/business/dto/booking/BookingDtos.java), [`CoWorkHubProperties.java`](src/main/java/com/coworkhub/config/CoWorkHubProperties.java) |
| 02 Inyección de dependencias | Inyección por constructor, `@Bean`, `@Qualifier`, `@PostConstruct`, `Clock` inyectado | [`AppConfig.java`](src/main/java/com/coworkhub/config/AppConfig.java) (bean `Clock`), [`BookingServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/BookingServiceImpl.java) (`@Qualifier` de la política de cancelación), [`CoWorkHubProperties.java`](src/main/java/com/coworkhub/config/CoWorkHubProperties.java) (`@PostConstruct` valida la configuración) |
| 03 JPA | Entidades, repositorios, consultas derivadas y JPQL, `@Version` | [`Booking.java`](src/main/java/com/coworkhub/persistence/entity/Booking.java), [`BookingRepository.java`](src/main/java/com/coworkhub/persistence/repository/BookingRepository.java) (`existsOverlap`) |
| 04 Relaciones | `@ManyToOne` / `@OneToMany` / `@ManyToMany`, `FetchType.LAZY`, `orphanRemoval`, `@EntityGraph` contra N+1 | [`Room.java`](src/main/java/com/coworkhub/persistence/entity/Room.java), [`Booking.java`](src/main/java/com/coworkhub/persistence/entity/Booking.java), [`RoomRepository.java`](src/main/java/com/coworkhub/persistence/repository/RoomRepository.java) |
| 05 Arquitectura por capas y REST | Controladores delgados, interfaces de servicio + implementación, DTOs, `@Transactional`, códigos HTTP correctos | [`presentation/controller`](src/main/java/com/coworkhub/presentation/controller), [`business/service`](src/main/java/com/coworkhub/business/service) |
| 06 Documentación OpenAPI | springdoc, `@Tag`, `@Operation`, esquema de seguridad JWT con botón **Authorize**, grupos | [`OpenApiConfig.java`](src/main/java/com/coworkhub/config/OpenApiConfig.java) |
| 07 Manejo de excepciones | `@RestControllerAdvice`, cuerpo de error único `{error, codigo, timestamp}`, excepciones de negocio con código `RN-xx` | [`GlobalExceptionHandler.java`](src/main/java/com/coworkhub/presentation/error/GlobalExceptionHandler.java), [`BusinessRules.java`](src/main/java/com/coworkhub/business/exception/BusinessRules.java) |
| 08 Seguridad | Fase 6: Basic Auth con roles (commit `afb5752`). Fase 7: JWT stateless, BCrypt, `@PreAuthorize` y verificación de propiedad del recurso | [`SecurityConfig.java`](src/main/java/com/coworkhub/config/SecurityConfig.java), [`JwtService.java`](src/main/java/com/coworkhub/security/JwtService.java), [`JwtAuthenticationFilter.java`](src/main/java/com/coworkhub/security/JwtAuthenticationFilter.java), [`OwnershipChecker.java`](src/main/java/com/coworkhub/security/OwnershipChecker.java) |

### Requisitos funcionales

| Requisito | Endpoint(s) | Clase principal |
|---|---|---|
| RF-01 Autenticación | `POST /auth/login`, `GET /auth/perfil` | [`AuthServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/AuthServiceImpl.java), [`JwtService.java`](src/main/java/com/coworkhub/security/JwtService.java) |
| RF-02 Catálogos (sedes, salas, equipamiento, servicios, planes) | `/api/sedes`, `/api/salas`, `/api/equipamientos`, `/api/servicios-adicionales`, `/api/planes` | Controladores y servicios de cada catálogo |
| RF-03 y RF-04 Miembros, suspender y activar | `/api/miembros`, `PATCH /{id}/suspender`, `PATCH /{id}/activar` | [`MemberServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/MemberServiceImpl.java) |
| RF-05 Disponibilidad | `GET /api/disponibilidad` | [`AvailabilityServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/AvailabilityServiceImpl.java) |
| RF-06 y RF-07 Crear reserva con costo calculado | `POST /api/reservas` | [`BookingServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/BookingServiceImpl.java), [`PlanUsageCalculator.java`](src/main/java/com/coworkhub/business/service/support/PlanUsageCalculator.java) |
| RF-08 Consultar reservas | `GET /api/reservas`, `GET /api/reservas/{id}` | [`BookingServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/BookingServiceImpl.java) |
| RF-09 Servicios adicionales de una reserva | `POST/DELETE /api/reservas/{id}/servicios` | [`BookingServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/BookingServiceImpl.java) |
| RF-10 Confirmar y completar | `POST /api/reservas/{id}/confirmar`, `/completar` | [`BookingStatus.java`](src/main/java/com/coworkhub/persistence/entity/BookingStatus.java) |
| RF-11 Cancelar con política | `POST /api/reservas/{id}/cancelar` | [`UniformCancellationPolicy.java`](src/main/java/com/coworkhub/business/service/support/UniformCancellationPolicy.java) |
| RF-12 Consumo mensual | `GET /api/miembros/{id}/consumo?mes=yyyy-MM` | [`MemberServiceImpl.java`](src/main/java/com/coworkhub/business/service/impl/MemberServiceImpl.java) |
| RF-13 Documentación | `/doc/swagger-ui.html`, `/v3/api-docs` | [`OpenApiConfig.java`](src/main/java/com/coworkhub/config/OpenApiConfig.java) |
| RF-14 Errores uniformes | Todos | [`GlobalExceptionHandler.java`](src/main/java/com/coworkhub/presentation/error/GlobalExceptionHandler.java), [`SecurityErrorWriter.java`](src/main/java/com/coworkhub/security/SecurityErrorWriter.java) |
| RF-15 Frontend | `http://127.0.0.1:5500` | [`frontend/js/app.js`](frontend/js/app.js) y [`frontend/js/views`](frontend/js/views) |

Las 13 reglas de negocio y su clase están en [Reglas de negocio implementadas](#reglas-de-negocio-implementadas).

### Escenarios de aceptación: cómo se comprueba cada uno

| # | Escenario | Postman | Prueba JUnit |
|---|---|---|---|
| 1 | Reserva con 2 servicios y costo calculado | Escenarios de aceptación | `BookingServiceImplTest` |
| 2 | Reserva que se cruza → 409 RN-01 | Escenarios de aceptación | `BookingServiceImplTest` |
| 3 | Reserva contigua → 201 | Escenarios de aceptación | — |
| 4 | 45 min / fuera de horario → 409 RN-02 / RN-03 | Escenarios de aceptación | `BookingServiceImplTest` |
| 5 | Cancelar con 30 h → cargo 0 | Escenarios de aceptación | `UniformCancellationPolicyTest` |
| 6 | Cancelar con 5 h → cargo 50 % | Escenarios de aceptación | `UniformCancellationPolicyTest`, `BookingServiceImplTest` |
| 7 | Cancelar con 1 h → 409 RN-08 | Escenarios de aceptación | `UniformCancellationPolicyTest` |
| 8 | Confirmar una cancelada → 409 RN-09 | Escenarios de aceptación | `BookingServiceImplTest` |
| 9 | Miembro ve reserva ajena → 403 | Escenarios de aceptación | — |
| 10 | Sin token / token alterado → 401 | Escenarios de aceptación | `JwtServiceTest` |
| 11 | Eliminar sala con reservas → 409 RN-12 | Escenarios de aceptación | — |
| 12 | Sede sin nombre → 400 | Escenarios de aceptación | — |
| 13 | Dos solicitudes simultáneas → una 201 y otra 409 | Escenarios de aceptación | — (bloqueo `PESSIMISTIC_WRITE` en [`RoomRepository.java`](src/main/java/com/coworkhub/persistence/repository/RoomRepository.java)) |
| 14 | `GET /api/miembros?estado=SUSPENDED` → solo suspendidos | Escenarios de aceptación | — |

Los escenarios 9, 10, 12, 13 y 14 también se comprobaron llamando a la API con el servidor en ejecución.

### Decisiones de diseño

- **Sin registro público.** El enunciado indica que el ADMIN o la recepción registran a los miembros (`POST /api/miembros` crea el miembro y su cuenta). Un "Regístrate" abierto contradiría la regla RN-13, así que no existe. Ver [¿Cómo se crean usuarios nuevos?](#cómo-se-crean-usuarios-nuevos).
- **Hora controlada.** El `Clock` inyectado permite fijar la hora en las pruebas, como sugiere el enunciado.
- **Concurrencia.** Crear una reserva bloquea primero al miembro y luego a la sala (`SELECT … FOR UPDATE`, siempre en ese orden para evitar bloqueos mutuos).
- Los demás supuestos (zona horaria, mes de consumo, límites exactos de 24 h y 2 h, etc.) están en [`docs/ANALISIS.md` § 9](docs/ANALISIS.md#9-supuestos).

### Verificación rápida

1. Levanta MySQL y el backend ([Instalación](#instalación) y [Ejecución](#ejecución)).
2. `./mvnw test` → 22 pruebas, 0 fallos.
3. Abre `http://localhost:8080/doc/swagger-ui.html`, inicia sesión con `admin` / `admin123` en `POST /auth/login` y pega el token en **Authorize**.
4. Ejecuta la colección Postman completa, en orden, con el backend recién arrancado.
5. Sirve `frontend/` en el puerto 5500 y entra con los [usuarios de prueba](#usuarios-y-roles).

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

### ¿Cómo se crean usuarios nuevos?

No hay registro público: según el enunciado, **el ADMIN o la RECEPCIÓN registran al miembro** con `POST /api/miembros`, y el sistema crea a la vez su `Member` y su `UserAccount` (rol `MEMBER`). En el frontend:

1. Entra como `admin` o `recepcion` y ve a **Miembros → Registrar miembro** (o en el inicio, **Registrar miembro**; o `Ctrl + K` → "Registrar miembro").
2. Llena nombre, documento, email y plan. El usuario se sugiere solo a partir del nombre (por ejemplo `valentina.rios`).
3. Al guardar aparece un resumen con el usuario y la contraseña para entregárselos al miembro, y un botón para **reservar a su nombre**.
4. El nuevo miembro ya puede iniciar sesión con esos datos. En la pantalla de login se explica que las cuentas las crea la recepción.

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

## Pruebas automáticas (JUnit 5 + Mockito)

```bash
./mvnw test
```

No necesitan la base de datos: prueban la lógica de negocio con la hora fija gracias al `Clock` inyectado (la pista del enunciado).

| Clase | Qué prueba |
|---|---|
| `BookingServiceImplTest` | Escenario 1 (costo con 2 servicios), RN-01 cruce, RN-02 45 min, RN-03 horario y anticipación, RN-04 capacidad y sala inactiva, RN-05 suspendido, RN-06 tope del plan, RN-09 confirmar cancelada, cancelación con 50 % |
| `UniformCancellationPolicyTest` | RN-08: escenarios 5, 6 y 7 (30 h, 5 h y 1 h de anticipación) y reserva ya empezada |
| `PlanUsageCalculatorTest` | RN-07: horas incluidas gratis, excedente con descuento y reserva que cruza el límite del plan |
| `JwtServiceTest` | RF-11 y escenario 10: el token lleva usuario, rol y `miembroId`; vence a los 60 min; un token alterado se rechaza |

Resultado: **22 pruebas, 0 fallos**.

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

## Diseño del frontend

El frontend tiene **tema claro, oscuro o del sistema** (selector en el login, en el menú lateral y en la barra superior en móvil) y aplica los temas de CSS y JavaScript del curso:

| Tema | Dónde se usa |
|---|---|
| Selectores, BEM y pseudoclases (`:is`, `:where`, `:has`, `:not`, `:focus-visible`, `:nth-child`) | Todo `styles.css` usa BEM (`nav__link--active`, `card__header`…); `:has()` marca campos inválidos sin JavaScript |
| At-rules (`@media`, `@supports`, `@keyframes`) | Diseño responsive, desenfoque de la barra superior solo si el navegador lo soporta, animaciones |
| Tipografía y modelo de cajas | Jerarquía clara de títulos, `line-height`, tablas con encabezado diferenciado y filas resaltadas |
| Unidades relativas y Flexbox | `rem`, `vh`, `clamp()` para títulos fluidos; barras de filtros y acciones con `flex-wrap` y `gap` |
| Grid y responsive (mobile first) | Layout con `grid-template-areas`, tarjetas con `repeat(auto-fit, minmax())`; menú lateral tipo cajón en móvil y tablas que se convierten en tarjetas |
| Transiciones y animaciones | Tarjetas que se elevan con `:hover`, entrada escalonada (`animation-delay`), esqueletos de carga (`shimmer`), toasts con barra de tiempo (`linear`) y entrada con rebote (`cubic-bezier`), formas decorativas con animación infinita; respeta `prefers-reduced-motion` |
| Pseudoelementos y atributos | Tooltips con `[data-tooltip]::after` y `attr()`; viñetas propias con `::marker`; filas alternas con `:nth-child(even)` |
| `steps()` y animaciones infinitas | Cursor que parpadea en el título del login; formas decorativas flotando |
| DOM, clases y eventos | Filtros que se aplican al escribir; contadores animados; total de servicios en vivo; barra con el horario de la sede que muestra si el bloque elegido cabe; atajos de teclado (`/`, `N`, `I`, `R`, `?`) |
| Web Components | `<theme-switch>`: Custom Element con Shadow DOM, `<template>`, `observedAttributes` y `connectedCallback` |
| Eventos personalizados | El tema emite `theme-change` (`CustomEvent`) y los selectores se sincronizan solos |
| Almacenamiento web | Tema (claro, oscuro o sistema) en `localStorage`; filtros de reservas en `sessionStorage` mientras la pestaña está abierta |
| Transición de tema | Cambio de tema con un círculo que crece desde el botón (View Transitions API, con alternativa si el navegador no la soporta) |
| Gráficos sin librerías | Panel de inicio con columnas de reservas de los próximos 7 días, barra de proporción por estado con leyenda y ranking de salas más usadas; hechos con Grid, variables CSS (`--h`, `--w`) y animaciones `scaleY`/`scaleX` |
| Agenda | Vista de salas × horas con líneas por hora (`linear-gradient` repetido), bloques de color por estado, línea roja de la hora actual y bloque guía que sigue al mouse; un clic en un espacio libre abre la reserva con los datos ya llenos |
| Paleta de comandos | `Ctrl + K` (o el botón "Buscar o ir a…") busca páginas y acciones sin importar tildes, se maneja con flechas y Enter, y abre una reserva escribiendo su número |
| Identidad por sección | Cada sección (Sedes, Salas, Equipamiento, Servicios, Miembros, Reservas, Consumo) tiene su color y un encabezado con ilustración SVG propia y cifras del momento; los dibujos usan variables CSS (`color-mix`) y cambian con el tema |
| Salas, equipamiento y servicios en tarjetas | Cada tipo de sala tiene su dibujo y su color (reuniones, oficina, escritorio), la capacidad se ve como "asientos", filtro rápido por tipo y botón **Tarjetas / Lista** (se recuerda en `localStorage`); el equipamiento muestra en qué salas está |
| Sedes en tarjetas | Indicador "Abierta / Cerrada" en vivo (punto con animación infinita), barra del horario, salas y accesos a reservar o ver la agenda |
| Registro de miembros | Usuario sugerido a partir del nombre (`normalize('NFD')` para quitar tildes), resumen con los datos de acceso, copiar al portapapeles (`navigator.clipboard`) y reservar a su nombre |

## Historial del proyecto

El desarrollo se hizo por fases, una por commit, siguiendo los módulos del curso:

| Fase | Contenido |
|---|---|
| 1 | Proyecto base Spring Boot (módulos 01 y 02) |
| 2 | Modelo JPA e `import.sql` (módulos 03 y 04) |
| 3 | Servicios y controladores REST (módulo 05) |
| 4 | Manejo global de excepciones (módulo 07) |
| 5 | Documentación Swagger / OpenAPI (módulo 06) |
| 6 | Seguridad con Basic Auth y roles (módulo 08, parte 1) |
| 7 | Autenticación JWT stateless (módulo 08, parte 2) |
| 8 | Frontend web en HTML, CSS y JavaScript |
| 9 | Entregables: Postman, `migration.sql`, README, análisis y evidencias |

Después vinieron las mejoras del frontend y las pruebas unitarias. Puedes verlo con `git log --oneline`.

## Convención de commits

De aquí en adelante, los commits siguen [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):

```
<tipo>(<alcance>): <resumen en imperativo>
```

| Tipo | Cuándo se usa | Ejemplo |
|---|---|---|
| `feat` | Función nueva | `feat(reservas): agregar servicios a una reserva pendiente` |
| `fix` | Corrección de un error | `fix(auth): rechazar tokens vencidos` |
| `docs` | Solo documentación | `docs: explicar las variables de entorno` |
| `style` | Formato, sin cambiar la lógica | `style(frontend): ordenar las reglas de CSS` |
| `refactor` | Reorganizar código sin cambiar su comportamiento | `refactor: extraer el cálculo de costos a un servicio` |
| `test` | Pruebas | `test: cubrir la regla RN-08` |
| `chore` | Configuración, dependencias o tareas de mantenimiento | `chore: actualizar Spring Boot` |

Reglas:

- El resumen va en **imperativo** ("agregar", no "agregué" ni "agregando"), en minúscula y sin punto final, con **máximo 72 caracteres**.
- Un commit = un cambio con sentido propio. Si el resumen necesita "y", probablemente son dos commits.
- El cuerpo, separado por una línea en blanco, explica **qué** cambió y **por qué**.
- Nunca se suben secretos (contraseñas reales, claves JWT de producción, `.env`).

El repositorio incluye la plantilla [`.gitmessage`](.gitmessage). Para usarla en tu copia:

```bash
git config commit.template .gitmessage
```

## Evidencias

Capturas del frontend (en [`docs/evidencias`](docs/evidencias)):

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/evidencias/01-login.jpg" alt="Inicio de sesión con usuarios de prueba"><br><sub>Inicio de sesión con usuarios de prueba</sub></td>
    <td align="center" width="50%"><img src="docs/evidencias/02-panel-admin-oscuro.jpg" alt="Panel del administrador (tema oscuro)"><br><sub>Panel del administrador (tema oscuro)</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/evidencias/03-reservas.jpg" alt="Reservas con filtros por estado"><br><sub>Reservas con filtros por estado</sub></td>
    <td align="center" width="50%"><img src="docs/evidencias/04-detalle-reserva.jpg" alt="Detalle de reserva con servicios y política de cancelación"><br><sub>Detalle de reserva con servicios y política de cancelación</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/evidencias/05-buscar-salas.jpg" alt="Búsqueda de salas libres en tres pasos"><br><sub>Búsqueda de salas libres en tres pasos</sub></td>
    <td align="center" width="50%"><img src="docs/evidencias/06-confirmar-reserva.jpg" alt="Confirmación con servicios y total en vivo"><br><sub>Confirmación con servicios y total en vivo</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/evidencias/07-reserva-creada.jpg" alt="Reserva creada con su costo"><br><sub>Reserva creada con su costo</sub></td>
    <td align="center" width="50%"><img src="docs/evidencias/08-panel-miembro.jpg" alt="Panel de un miembro con sus horas del mes"><br><sub>Panel de un miembro con sus horas del mes</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/evidencias/09-consumo.jpg" alt="Consumo mensual de horas"><br><sub>Consumo mensual de horas</sub></td>
    <td align="center" width="50%"><img src="docs/evidencias/10-movil.jpg" alt="Vista móvil: tabla como tarjetas"><br><sub>Vista móvil: tabla como tarjetas</sub></td>
  </tr>
</table>

Las pruebas de la API se verifican ejecutando la colección Postman descrita arriba.
