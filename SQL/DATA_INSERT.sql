USE MyGymProject;
GO

/* ================= 1. TABLAS INDEPENDIENTES ================= */

-- 1. Usuarios
IF NOT EXISTS (SELECT 1 FROM Usuarios)
BEGIN
    INSERT INTO Usuarios (NombreUsuario, ClaveHash, Rol) VALUES
    ('admin', '$2b$10$hashRealDeEjemploAdmin123456', 'Admin'),
    ('recepcion1', '$2b$10$hashRealDeEjemploRecep123456', 'Recepcion');
END
GO

-- 2. Planes
IF NOT EXISTS (SELECT 1 FROM Planes)
BEGIN
    INSERT INTO Planes (NombrePlan, Descripcion, DuracionDias, Precio, Activo) VALUES
    ('Plan Mensual', 'Acceso libre a máquinas y pesas por 30 días', 30, 80.00, 1),
    ('Plan Trimestral', 'Acceso total + 1 evaluación física por 90 días', 90, 210.00, 1),
    ('Plan Anual VIP', 'Acceso ilimitado + rutina personalizada por 365 días', 365, 750.00, 1);
END
GO

-- 3. Socios
IF NOT EXISTS (SELECT 1 FROM Socios)
BEGIN
    INSERT INTO Socios (Nombres, Apellidos, DNI, Telefono, Correo, FechaRegistro, Estado) VALUES
    ('Luis Miguel', 'Torres Vargas', '74125896', '987654321', 'luis.torres@gmail.com', '2026-11-01', 1),
    ('Andrea Sofía', 'Rojas Mendoza', '75369841', '912345678', 'andrea.rojas@gmail.com', '2026-11-15', 1),
    ('Carlos Eduardo', 'Paredes Soto', '45896321', '945612378', 'carlos.paredes@hotmail.com', '2026-12-01', 1);
END
GO

-- 4. Entrenadores
IF NOT EXISTS (SELECT 1 FROM Entrenadores)
BEGIN
    INSERT INTO Entrenadores (Nombres, Apellidos, Especialidad, Telefono, Estado) VALUES
    ('Marco Antonio', 'Quispe Díaz', 'Musculación e Hipertrofia', '998877665', 1),
    ('Valeria', 'Gómez Cruz', 'Funcional y CrossFit', '966554433', 1);
END
GO


-- 5. Productos
IF NOT EXISTS (SELECT 1 FROM Productos)
BEGIN
    INSERT INTO Productos (NombreProducto, Categoria, PrecioVenta, StockActual, StockMinimo, Activo) VALUES
    ('Agua Mineral 600ml', 'Bebidas', 3.00, 50, 10, 1),
    ('Proteína Whey Scoop', 'Suplementos', 8.50, 30, 5, 1),
    ('Guantes de Entrenamiento', 'Accesorios', 35.00, 15, 3, 1);
END
GO
/*
-- 6. Equipamiento (Tabla unificada)
IF OBJECT_ID('Equipamiento', 'U') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM Equipamiento)
BEGIN
    INSERT INTO Equipamiento (Nombre, Tipo, PesoKg, Cantidad, ImagenUrl, Estado, FechaAdquisicion) VALUES
    ('Prensa de Piernas 45°', 'Maquina', NULL, 1, '/img/equipos/prensa.jpg', 'Operativo', '2025-05-10'),
    ('Disco Olímpico 20kg', 'Disco', 20.00, 10, '/img/equipos/disco20.jpg', 'Operativo', '2025-05-10'),
    ('Mancuerna Hexagonal 15kg', 'Mancuerna', 15.00, 6, '/img/equipos/mancuerna15.jpg', 'Operativo', '2025-06-15');
END
GO*/

-- 6. Maquinas
IF OBJECT_ID('Maquinas', 'U') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM Maquinas)
BEGIN
    INSERT INTO Maquinas (Nombre, Marca, NumeroSerie, Zona, ImagenUrl, Estado, FechaAdquisicion, UltimoMantenimiento) VALUES
    ('Prensa de Piernas 45°', 'Life Fitness', 'LF-99201', 'Piernas', '/img/maquinas/prensa.jpg', 'Operativa', '2025-05-10', '2026-10-15'),
    ('Caminadora Eléctrica Pro', 'Technogym', 'TG-44102', 'Cardio', '/img/maquinas/caminadora.jpg', 'Operativa', '2025-06-20', '2026-11-01');
END
GO

-- 7. DiscosPesas
IF OBJECT_ID('DiscosPesas', 'U') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM DiscosPesas)
BEGIN
    INSERT INTO DiscosPesas (Tipo, Material, PesoKg, Cantidad, ImagenUrl, Estado) VALUES
    ('Disco Olímpico', 'Caucho', 20.00, 10, '/img/pesas/disco20.jpg', 'Disponible'),
    ('Disco Olímpico', 'Caucho', 10.00, 12, '/img/pesas/disco10.jpg', 'Disponible'),
    ('Mancuerna Hexagonal', 'Hierro fundido', 15.00, 6, '/img/pesas/mancuerna15.jpg', 'Disponible');
END
GO



/* ================= 2. TABLAS DEPENDIENTES ================= */

-- 8. Suscripciones
IF NOT EXISTS (SELECT 1 FROM Suscripciones)
BEGIN
    INSERT INTO Pagos (IdSuscripcion, Monto, FechaPago, MetodoPago)
SELECT 
    s.IdSuscripcion,
    p.Precio, -- <-- Aquí SQL Server jala el precio directo de la tabla Planes
    GETDATE(),
    'Yape'
FROM Suscripciones s
INNER JOIN Planes p ON s.IdPlan = p.IdPlan
WHERE s.IdSuscripcion = 1;
END
GO

select * from Suscripciones;

-- 9. Pagos
IF NOT EXISTS (SELECT 1 FROM Pagos)
BEGIN
    INSERT INTO Pagos (IdSuscripcion, Monto, FechaPago, MetodoPago) VALUES
    (1, 210.00, '2026-11-01 09:30:00', 'Yape'),
    (2, 80.00, '2026-11-15 17:15:00', 'Efectivo'),
    (3, 750.00, '2026-12-01 10:00:00', 'Tarjeta');
END
GO

-- 10. Asistencias
IF NOT EXISTS (SELECT 1 FROM Asistencias)
BEGIN
    INSERT INTO Asistencias (IdSocio, FechaHoraEntrada) VALUES
    (1, '2026-12-03 07:15:00'),
    (2, '2026-12-03 08:40:00'),
    (1, '2026-12-02 18:20:00');
END
GO

-- 11. EvaluacionesFisicas
IF NOT EXISTS (SELECT 1 FROM EvaluacionesFisicas)
BEGIN
    INSERT INTO EvaluacionesFisicas (IdSocio, IdEntrenador, Fecha, PesoKg, AlturaCm, PorcentajeGrasa, Observaciones) VALUES
    (1, 1, '2026-11-02', 78.50, 175.00, 18.20, 'Objetivo: ganar masa muscular');
END
GO

-- 12. Rutinas
IF NOT EXISTS (SELECT 1 FROM Rutinas)
BEGIN
    INSERT INTO Rutinas (IdSocio, IdEntrenador, NombreRutina, Descripcion, FechaAsignacion, Activo) VALUES
    (1, 1, 'Hipertrofia Tren Superior/Inferior', 'Lunes y Jueves: Pecho/Espalda/Hombros. Martes y Viernes: Piernas/Core.', '2026-11-03', 1);
END
GO

-- 13. Ventas
IF NOT EXISTS (SELECT 1 FROM Ventas)
BEGIN
    INSERT INTO Ventas (IdSocio, IdUsuario, FechaVenta, Total, MetodoPago) VALUES
    (1, 2, '2026-12-03 08:30:00', 11.50, 'Yape');
END
GO

-- 14. DetalleVentas
IF NOT EXISTS (SELECT 1 FROM DetalleVentas)
BEGIN
    INSERT INTO DetalleVentas (IdVenta, IdProducto, Cantidad, PrecioUnitario, Subtotal) VALUES
    (1, 1, 1, 3.00, 3.00),
    (1, 2, 1, 8.50, 8.50);
END
GO

-- 15. Especialidades
INSERT INTO dbo.Especialidades (NombreEspecialidad)
SELECT v.Nombre
FROM (VALUES 
    ('Spinning y Cardio'),
    ('Powerlifting y Fuerza'),
    ('Yoga y Movilidad'),
    ('Boxeo y Artes Marciales')
) AS v(Nombre)
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.Especialidades e WHERE e.NombreEspecialidad = v.Nombre
);
GO