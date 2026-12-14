-- =====================================================================
-- CoWorkHub - migration.sql
-- Esquema completo de la base de datos + datos de prueba.
-- Alternativa a ddl-auto=create: permite crear la BD a mano con
--   mysql -u coworkhub -p < src/main/resources/migration.sql
-- y arrancar la app con DDL_AUTO=none (o validate).
-- Los datos son los mismos de import.sql (fechas relativas a NOW()).
-- =====================================================================
CREATE DATABASE IF NOT EXISTS coworkhub CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE coworkhub;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS booking_items, bookings, room_equipment, rooms, equipment, locations,
    user_accounts, members, membership_plans, additional_services;

-- ---------------------------------------------------------------- esquema
CREATE TABLE `additional_services` (
  `unit_price` decimal(12,2) NOT NULL,
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKf7cdh07s4bs1qavhcdtiftbv4` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `booking_items` (
  `applied_unit_price` decimal(12,2) NOT NULL,
  `quantity` int NOT NULL,
  `booking_id` bigint NOT NULL,
  `id` bigint NOT NULL AUTO_INCREMENT,
  `service_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_item_booking_service` (`booking_id`,`service_id`),
  KEY `FKq2m1rsv5kb7464rmpliamu490` (`service_id`),
  CONSTRAINT `FKq2m1rsv5kb7464rmpliamu490` FOREIGN KEY (`service_id`) REFERENCES `additional_services` (`id`),
  CONSTRAINT `FKrw74irmyat5c39cnjkn02u99m` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `bookings` (
  `attendees` int NOT NULL,
  `cancellation_fee` decimal(12,2) NOT NULL,
  `room_cost` decimal(12,2) NOT NULL,
  `services_cost` decimal(12,2) NOT NULL,
  `total_cost` decimal(12,2) NOT NULL,
  `end_time` datetime(6) NOT NULL,
  `id` bigint NOT NULL AUTO_INCREMENT,
  `member_id` bigint NOT NULL,
  `room_id` bigint NOT NULL,
  `start_time` datetime(6) NOT NULL,
  `version` bigint NOT NULL,
  `status` enum('CANCELLED','COMPLETED','CONFIRMED','PENDING') NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_booking_room_time` (`room_id`,`start_time`,`end_time`),
  KEY `idx_booking_member_time` (`member_id`,`start_time`),
  CONSTRAINT `FK2hu43b2w26um1gql30wbf0173` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`),
  CONSTRAINT `FKrgoycol97o21kpjodw1qox4nc` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `equipment` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKm6whtgwe6ya84f59coio1j1wh` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `locations` (
  `closing_time` time NOT NULL,
  `opening_time` time NOT NULL,
  `id` bigint NOT NULL AUTO_INCREMENT,
  `city` varchar(80) NOT NULL,
  `name` varchar(100) NOT NULL,
  `address` varchar(150) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `members` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `plan_id` bigint NOT NULL,
  `document_number` varchar(30) NOT NULL,
  `email` varchar(120) NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `status` enum('ACTIVE','SUSPENDED') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKd5c97lgxv17hn0p5c4ttbxxqk` (`document_number`),
  UNIQUE KEY `UK9d30a9u1qpg8eou0otgkwrp5d` (`email`),
  KEY `FKjuwy40aicmdogitnkjj38s78k` (`plan_id`),
  CONSTRAINT `FKjuwy40aicmdogitnkjj38s78k` FOREIGN KEY (`plan_id`) REFERENCES `membership_plans` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `membership_plans` (
  `included_hours_per_month` int NOT NULL,
  `max_active_bookings` int NOT NULL,
  `overage_discount` decimal(5,2) NOT NULL,
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKnconflq2x1uvxvs7sc0mnmh4` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `room_equipment` (
  `equipment_id` bigint NOT NULL,
  `room_id` bigint NOT NULL,
  PRIMARY KEY (`equipment_id`,`room_id`),
  KEY `FKiyhaivc7it7c8go6ursatnvte` (`room_id`),
  CONSTRAINT `FKiyhaivc7it7c8go6ursatnvte` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`),
  CONSTRAINT `FKrmdm2ihfq0rjieivqjmnty6hq` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `rooms` (
  `active` bit(1) NOT NULL,
  `capacity` int NOT NULL,
  `hourly_rate` decimal(12,2) NOT NULL,
  `id` bigint NOT NULL AUTO_INCREMENT,
  `location_id` bigint NOT NULL,
  `name` varchar(100) NOT NULL,
  `type` enum('DESK','MEETING_ROOM','PRIVATE_OFFICE') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_room_location_name` (`location_id`,`name`),
  CONSTRAINT `FKn44nnd0bt5f0gwkdtw5ub1esg` FOREIGN KEY (`location_id`) REFERENCES `locations` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE `user_accounts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `member_id` bigint DEFAULT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(100) NOT NULL,
  `role` enum('ADMIN','MEMBER','RECEPTIONIST') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKlxwlgwuy2yrbye2vgs9w9x7mr` (`username`),
  UNIQUE KEY `UKr3au8txwg06sajwqs7ccpmk6j` (`member_id`),
  CONSTRAINT `FKi5xgh0k33trcuvdqc0dhokec` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------- datos de prueba
-- CoWorkHub: datos de prueba. Hibernate ejecuta este archivo al arrancar, justo despues de crear las tablas (ddl-auto=create).
-- Cada sentencia va en una sola linea. Las fechas se calculan a partir de hoy con funciones de MySQL.
-- Sedes
INSERT INTO locations (id, name, city, address, opening_time, closing_time) VALUES (1, 'Sede Centro', 'Cúcuta', 'Av. 0 # 10-25, Centro', '07:00:00', '21:00:00');
INSERT INTO locations (id, name, city, address, opening_time, closing_time) VALUES (2, 'Sede Caobos', 'Cúcuta', 'Calle 12N # 5-40, Caobos', '08:00:00', '20:00:00');
-- Equipamiento
INSERT INTO equipment (id, name) VALUES (1, 'Proyector');
INSERT INTO equipment (id, name) VALUES (2, 'Pizarra');
INSERT INTO equipment (id, name) VALUES (3, 'Sistema de videoconferencia');
INSERT INTO equipment (id, name) VALUES (4, 'Monitor externo');
-- Salas (la 6 esta inactiva)
INSERT INTO rooms (id, name, type, capacity, hourly_rate, active, location_id) VALUES (1, 'Sala Andes', 'MEETING_ROOM', 10, 50000.00, true, 1);
INSERT INTO rooms (id, name, type, capacity, hourly_rate, active, location_id) VALUES (2, 'Oficina Roble', 'PRIVATE_OFFICE', 4, 35000.00, true, 1);
INSERT INTO rooms (id, name, type, capacity, hourly_rate, active, location_id) VALUES (3, 'Escritorio A1', 'DESK', 1, 12000.00, true, 1);
INSERT INTO rooms (id, name, type, capacity, hourly_rate, active, location_id) VALUES (4, 'Sala Pacífico', 'MEETING_ROOM', 8, 45000.00, true, 2);
INSERT INTO rooms (id, name, type, capacity, hourly_rate, active, location_id) VALUES (5, 'Oficina Ceiba', 'PRIVATE_OFFICE', 3, 30000.00, true, 2);
INSERT INTO rooms (id, name, type, capacity, hourly_rate, active, location_id) VALUES (6, 'Sala Caribe', 'MEETING_ROOM', 12, 55000.00, false, 2);
-- Equipamiento de cada sala
INSERT INTO room_equipment (room_id, equipment_id) VALUES (1, 1);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (1, 2);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (1, 3);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (2, 4);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (4, 1);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (4, 2);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (5, 3);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (5, 4);
INSERT INTO room_equipment (room_id, equipment_id) VALUES (6, 1);
-- Servicios adicionales
INSERT INTO additional_services (id, name, unit_price) VALUES (1, 'Café ilimitado', 8000.00);
INSERT INTO additional_services (id, name, unit_price) VALUES (2, 'Refrigerio', 15000.00);
INSERT INTO additional_services (id, name, unit_price) VALUES (3, 'Paquete de 20 impresiones', 5000.00);
-- Planes de membresia
INSERT INTO membership_plans (id, name, included_hours_per_month, overage_discount, max_active_bookings) VALUES (1, 'Básico', 10, 10.00, 3);
INSERT INTO membership_plans (id, name, included_hours_per_month, overage_discount, max_active_bookings) VALUES (2, 'Profesional', 30, 15.00, 5);
INSERT INTO membership_plans (id, name, included_hours_per_month, overage_discount, max_active_bookings) VALUES (3, 'Empresarial', 80, 25.00, 10);
-- Miembros (Jorge esta suspendido; Laura, Jorge y Sofia no tienen cuenta)
INSERT INTO members (id, document_number, full_name, email, status, plan_id) VALUES (1, '1090000001', 'Ana Gómez', 'ana.gomez@correo.com', 'ACTIVE', 1);
INSERT INTO members (id, document_number, full_name, email, status, plan_id) VALUES (2, '1090000002', 'Carlos Pérez', 'carlos.perez@correo.com', 'ACTIVE', 2);
INSERT INTO members (id, document_number, full_name, email, status, plan_id) VALUES (3, '1090000003', 'Laura Méndez', 'laura.mendez@correo.com', 'ACTIVE', 3);
INSERT INTO members (id, document_number, full_name, email, status, plan_id) VALUES (4, '1090000004', 'Jorge Ruiz', 'jorge.ruiz@correo.com', 'SUSPENDED', 1);
INSERT INTO members (id, document_number, full_name, email, status, plan_id) VALUES (5, '1090000005', 'Sofía Castro', 'sofia.castro@correo.com', 'ACTIVE', 2);
-- Cuentas (contrasenas en BCrypt): admin/admin123, recepcion/recep123, ana/ana123, carlos/carlos123
INSERT INTO user_accounts (id, username, password, role, member_id) VALUES (1, 'admin', '$2a$10$/DjEoFPm5.ZFCwqUslwUmOT.ZbFVa.ZKeXpo.2rAYJtLE2Chhtshm', 'ADMIN', NULL);
INSERT INTO user_accounts (id, username, password, role, member_id) VALUES (2, 'recepcion', '$2a$10$jnz9ZNEVVNliMDxIgGDQbexskL3sQH1uSEs5hL6FSHXzNXz5M3ULm', 'RECEPTIONIST', NULL);
INSERT INTO user_accounts (id, username, password, role, member_id) VALUES (3, 'ana', '$2a$10$JXbP6PR16zOAZHH4symCWOyOznC0US4K2WGnnLQUIAFW49sk3wzgm', 'MEMBER', 1);
INSERT INTO user_accounts (id, username, password, role, member_id) VALUES (4, 'carlos', '$2a$10$g3KYx.y/8Is8kNjqP/MZBeFgEUeqQBJCPBxwW.QrTyct51kGfYyJa', 'MEMBER', 2);
-- Reservas (15, en distintos estados). Las 11, 12 y 13 empiezan dentro de unas 30 h, 5 h y 1 h para probar la regla de cancelacion (RN-08).
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (1, TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '09:00:00'), TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '11:00:00'), 4, 'CONFIRMED', 0.00, 32000.00, 32000.00, 0.00, 1, 1, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (2, TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '08:00:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:00:00'), 1, 'COMPLETED', 0.00, 0.00, 0.00, 0.00, 3, 1, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (3, TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '14:00:00'), TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '16:00:00'), 3, 'PENDING', 0.00, 30000.00, 30000.00, 0.00, 2, 2, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (4, TIMESTAMP(CURDATE() + INTERVAL 5 DAY, '10:00:00'), TIMESTAMP(CURDATE() + INTERVAL 5 DAY, '12:00:00'), 6, 'CONFIRMED', 0.00, 0.00, 0.00, 0.00, 4, 2, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (5, TIMESTAMP(CURDATE() + INTERVAL 4 DAY, '15:00:00'), TIMESTAMP(CURDATE() + INTERVAL 4 DAY, '18:00:00'), 8, 'PENDING', 0.00, 74000.00, 74000.00, 0.00, 1, 3, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (6, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '09:00:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '10:00:00'), 2, 'COMPLETED', 0.00, 0.00, 0.00, 0.00, 5, 3, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (7, TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '08:00:00'), TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '09:00:00'), 1, 'CANCELLED', 0.00, 0.00, 0.00, 0.00, 3, 5, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (8, TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '13:00:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '15:00:00'), 2, 'COMPLETED', 0.00, 0.00, 0.00, 0.00, 2, 5, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (9, TIMESTAMP(CURDATE() - INTERVAL 5 DAY, '10:00:00'), TIMESTAMP(CURDATE() - INTERVAL 5 DAY, '11:00:00'), 3, 'CANCELLED', 0.00, 0.00, 0.00, 0.00, 4, 1, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (10, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '16:00:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '17:00:00'), 5, 'COMPLETED', 0.00, 16000.00, 16000.00, 0.00, 1, 2, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (11, DATE_FORMAT(NOW() + INTERVAL 30 HOUR, '%Y-%m-%d %H:00:00'), DATE_FORMAT(NOW() + INTERVAL 31 HOUR, '%Y-%m-%d %H:00:00'), 2, 'PENDING', 0.00, 0.00, 0.00, 0.00, 2, 3, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (12, DATE_FORMAT(NOW() + INTERVAL 5 HOUR, '%Y-%m-%d %H:00:00'), DATE_FORMAT(NOW() + INTERVAL 6 HOUR, '%Y-%m-%d %H:00:00'), 4, 'CONFIRMED', 38250.00, 15000.00, 53250.00, 0.00, 4, 5, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (13, DATE_FORMAT(NOW() + INTERVAL 1 HOUR, '%Y-%m-%d %H:00:00'), DATE_FORMAT(NOW() + INTERVAL 2 HOUR, '%Y-%m-%d %H:00:00'), 2, 'PENDING', 0.00, 0.00, 0.00, 0.00, 5, 2, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (14, TIMESTAMP(CURDATE() + INTERVAL 7 DAY, '10:00:00'), TIMESTAMP(CURDATE() + INTERVAL 7 DAY, '12:00:00'), 2, 'PENDING', 0.00, 0.00, 0.00, 0.00, 2, 1, 0);
INSERT INTO bookings (id, start_time, end_time, attendees, status, room_cost, services_cost, total_cost, cancellation_fee, room_id, member_id, version) VALUES (15, TIMESTAMP(CURDATE() + INTERVAL 10 DAY, '09:00:00'), TIMESTAMP(CURDATE() + INTERVAL 10 DAY, '10:00:00'), 6, 'CANCELLED', 50000.00, 0.00, 25000.00, 25000.00, 1, 3, 0);
-- Detalle de servicios de las reservas
INSERT INTO booking_items (id, booking_id, service_id, quantity, applied_unit_price) VALUES (1, 1, 1, 4, 8000.00);
INSERT INTO booking_items (id, booking_id, service_id, quantity, applied_unit_price) VALUES (2, 3, 2, 2, 15000.00);
INSERT INTO booking_items (id, booking_id, service_id, quantity, applied_unit_price) VALUES (3, 5, 1, 8, 8000.00);
INSERT INTO booking_items (id, booking_id, service_id, quantity, applied_unit_price) VALUES (4, 5, 3, 2, 5000.00);
INSERT INTO booking_items (id, booking_id, service_id, quantity, applied_unit_price) VALUES (5, 10, 1, 2, 8000.00);
INSERT INTO booking_items (id, booking_id, service_id, quantity, applied_unit_price) VALUES (6, 12, 2, 1, 15000.00);
