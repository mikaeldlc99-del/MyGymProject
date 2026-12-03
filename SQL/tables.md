/*
1. Tabla Socios

• IdSocio — int — PK (Primary Key) + Is Identity = Yes (No permitir nulos)
• Nombres — varchar(100) — No permitir nulos
• Apellidos — varchar(100) — No permitir nulos
• DNI — varchar(15) — No permitir nulos
• Telefono — varchar(20) — Permitir nulos
• Correo — varchar(100) — Permitir nulos
• FechaRegistro — date — No permitir nulos
• Estado — bit — No permitir nulos (1 = Activo, 0 = Inactivo)

2. Tabla Planes

• IdPlan — int — PK + Is Identity = Yes (No permitir nulos)
• NombrePlan — varchar(50) — No permitir nulos (Ej: Mensual, Trimestral, VIP)
• Descripcion — varchar(200) — Permitir nulos
• DuracionDias — int — No permitir nulos (Ej: 30, 90, 365)
• Precio — decimal(10, 2) — No permitir nulos
• Activo — bit — No permitir nulos

3. Tabla Usuarios

• IdUsuario — int — PK + Is Identity = Yes (No permitir nulos)
• NombreUsuario — varchar(50) — No permitir nulos
• ClaveHash — varchar(255) — No permitir nulos
• Rol — varchar(20) — No permitir nulos (Ej: Admin, Recepcion)

4. Tabla Suscripciones

• IdSuscripcion — int — PK + Is Identity = Yes (No permitir nulos)
• IdSocio — int — FK (Conecta con Socios.IdSocio) — No permitir nulos
• IdPlan — int — FK (Conecta con Planes.IdPlan) — No permitir nulos
• IdUsuario — int — FK (Conecta con Usuarios.IdUsuario) — No permitir nulos
• FechaInicio — date — No permitir nulos
• FechaFin — date — No permitir nulos
• Estado — varchar(20) — No permitir nulos (Ej: Vigente, Vencida)

5. Tabla Pagos

• IdPago — int — PK + Is Identity = Yes (No permitir nulos)
• IdSuscripcion — int — FK (Conecta con Suscripciones.IdSuscripcion) — No permitir nulos
• Monto — decimal(10, 2) — No permitir nulos
• FechaPago — datetime — No permitir nulos
• MetodoPago — varchar(30) — No permitir nulos (Ej: Efectivo, Yape, Plin, Tarjeta)

6. Tabla Asistencias

• IdAsistencia — int — PK + Is Identity = Yes (No permitir nulos)
• IdSocio — int — FK (Conecta con Socios.IdSocio) — No permitir nulos
• FechaHoraEntrada — datetime — No permitir nulos

7. Tabla Entrenadores

• IdEntrenador — int — PK + Is Identity = Yes (No permitir nulos)
• Nombres — varchar(100) — No permitir nulos
• Apellidos — varchar(100) — No permitir nulos
• Especialidad — varchar(100) — Permitir nulos (Ej: Musculación, CrossFit, Funcional)
• Telefono — varchar(20) — Permitir nulos
• Activo — bit — No permitir nulos (1 = Activo, 0 = Inactivo)

8. Tabla EvaluacionesFisicas

• IdEvaluacion — int — PK + Is Identity = Yes (No permitir nulos)
• IdSocio — int — FK (Conecta con Socios.IdSocio) — No permitir nulos
• IdEntrenador — int — FK (Conecta con Entrenadores.IdEntrenador) — No permitir nulos
• Fecha — date — No permitir nulos
• PesoKg — decimal(5, 2) — No permitir nulos
• AlturaCm — decimal(5, 2) — No permitir nulos
• PorcentajeGrasa — decimal(5, 2) — Permitir nulos
• Observaciones — varchar(250) — Permitir nulos

9. Tabla Rutinas

• IdRutina — int — PK + Is Identity = Yes (No permitir nulos)
• IdSocio — int — FK (Conecta con Socios.IdSocio) — No permitir nulos
• IdEntrenador — int — FK (Conecta con Entrenadores.IdEntrenador) — No permitir nulos
• NombreRutina — varchar(100) — No permitir nulos (Ej: Hipertrofia, Pérdida de peso)
• Descripcion — varchar(max) — No permitir nulos
• FechaAsignacion — date — No permitir nulos
• Activa — bit — No permitir nulos (1 = Activa, 0 = Inactiva)

10. Tabla Productos

• IdProducto — int — PK + Is Identity = Yes (No permitir nulos)
• NombreProducto — varchar(100) — No permitir nulos
• Categoria — varchar(50) — No permitir nulos (Ej: Suplementos, Bebidas, Ropa)
• PrecioVenta — decimal(10, 2) — No permitir nulos
• StockActual — int — No permitir nulos
• StockMinimo — int — No permitir nulos
• Activo — bit — No permitir nulos (1 = Activo, 0 = Inactivo)

11. Tabla Ventas

• IdVenta — int — PK + Is Identity = Yes (No permitir nulos)
• IdSocio — int — FK (Conecta con Socios.IdSocio) — Permitir nulos (Por si compra alguien externo)
• IdUsuario — int — FK (Conecta con Usuarios.IdUsuario) — No permitir nulos
• FechaVenta — datetime — No permitir nulos
• Total — decimal(10, 2) — No permitir nulos
• MetodoPago — varchar(30) — No permitir nulos (Ej: Efectivo, Yape, Plin, Tarjeta)

12. Tabla DetalleVentas

• IdDetalle — int — PK + Is Identity = Yes (No permitir nulos)
• IdVenta — int — FK (Conecta con Ventas.IdVenta) — No permitir nulos
• IdProducto — int — FK (Conecta con Productos.IdProducto) — No permitir nulos
• Cantidad — int — No permitir nulos
• PrecioUnitario — decimal(10, 2) — No permitir nulos
• Subtotal — decimal(10, 2) — No permitir nulos


13. Tabla Equipamiento

• IdEquipo — int — PK + Is Identity = Yes (No permitir nulos)
• Nombre — varchar(100) — No permitir nulos (Ej: Prensa de piernas, Disco olímpico, Mancuerna)
• Tipo — varchar(30) — No permitir nulos (Ej: Maquina, Disco, Mancuerna, Barra)
• PesoKg — decimal(5, 2) — Permitir nulos (Ej: 20.00 para discos/mancuernas; NULL si es una máquina con poleas o cardio)
• Cantidad — int — No permitir nulos (Ej: 1 para una máquina, 12 para discos de 20 kg)
• ImagenUrl — varchar(255) — Permitir nulos (Ruta o enlace de la foto, ej: /img/equipos/disco20.png)
• Estado — varchar(30) — No permitir nulos (Ej: Operativo, Mantenimiento, Baja)
• FechaAdquisicion — date — Permitir nulos

14. Tabla Maquinas

• IdMaquina — int — PK + Is Identity = Yes (No permitir nulos)
• Nombre — varchar(100) — No permitir nulos (Ej: Prensa de piernas, Polea alta, Caminadora)
• Marca — varchar(50) — Permitir nulos (Ej: Life Fitness, Technogym)
• NumeroSerie — varchar(50) — Permitir nulos
• Zona — varchar(50) — Permitir nulos (Ej: Cardio, Piernas, Tren superior)
• ImagenUrl — varchar(255) — Permitir nulos (Ruta o enlace de la foto)
• Estado — varchar(30) — No permitir nulos (Ej: Operativa, En Mantenimiento, Fuera de Servicio)
• FechaAdquisicion — date — Permitir nulos
• UltimoMantenimiento — date — Permitir nulos

15. Tabla DiscosPesas

• IdImplemento — int — PK + Is Identity = Yes (No permitir nulos)
• Tipo — varchar(30) — No permitir nulos (Ej: Disco Olímpico, Disco Estándar, Mancuerna, Barra, Pesa Rusa)
• Material — varchar(30) — Permitir nulos (Ej: Hierro fundido, Caucho, Cromado)
• PesoKg — decimal(5, 2) — No permitir nulos (Ej: 2.50, 5.00, 10.00, 20.00)
• Cantidad — int — No permitir nulos (Ej: 12 unidades de ese peso)
• ImagenUrl — varchar(255) — Permitir nulos (Ruta o enlace de la foto)
• Estado — varchar(30) — No permitir nulos (Ej: Disponible, Desgastado, Baja)

--------------------------------------------------------------------------
--------------------------------------------------------------------------
Insertar datos de prueba (INSERT INTO):
--------------------------------------------------------------------------
--------------------------------------------------------------------------
Llenar las tablas independientes (Usuarios, Planes, Socios, Entrenadores, Productos, Maquinas, DiscosPesas) y luego las dependientes (Suscripciones, Pagos, Asistencias) para probar las relaciones.
-- 1. Usuarios del sistema
INSERT INTO Usuarios (NombreUsuario, ClaveHash, Rol) VALUES
('admin', '$2b$10$hashRealDeEjemploAdmin123456', 'Admin'),
('recepcion1', '$2b$10$hashRealDeEjemploRecep123456', 'Recepcion');

*en caso de duplicar se puede eliminar con:
DELETE FROM Usuarios WHERE IdUsuario IN (3, 4);
DBCC CHECKIDENT ('Usuarios', RESEED, 2);

• DELETE ... borra las filas duplicadas 3 y 4.
• DBCC CHECKIDENT ... reinicia el contador automático (IDENTITY) en 2 para que el próximo usuario que registres en el futuro tome el ID 3 y no salte al 5.


USE MyGymProject;
GO

-- 1. Limpia los pagos de prueba anteriores y reinicia el ID a 1
TRUNCATE TABLE Pagos;
GO

-- 2. Inserta los pagos jalando el precio real de cada plan
INSERT INTO Pagos (IdSuscripcion, Monto, FechaPago, MetodoPago)
SELECT 
    s.IdSuscripcion,
    p.Precio,
    GETDATE(),
    CASE s.IdSuscripcion 
        WHEN 1 THEN 'Yape'
        WHEN 2 THEN 'Efectivo'
        WHEN 3 THEN 'Tarjeta'
    END
FROM Suscripciones s
INNER JOIN Planes p ON s.IdPlan = p.IdPlan;
GO

-- 3. Verifica el resultado
SELECT * FROM Pagos;

(Nota: TRUNCATE TABLE Pagos; borra las filas y reinicia el IDENTITY automáticamente sin necesidad de usar DBCC CHECKIDENT).


Conceptos clave que aparecen dentro del código

• SET NOCOUNT ON;: Evita que SQL Server envíe mensajes innecesarios de "1 row affected" por cada paso interno, haciendo que la respuesta hacia Node.js sea más rápida y limpia.
• SCOPE_IDENTITY(): Captura el número IDENTITY (autoincremental) exacto que se acaba de crear en el INSERT inmediatamente anterior (por ejemplo, el nuevo IdSuscripcion o IdVenta) para poder usarlo en la siguiente tabla (Pagos o DetalleVentas).
• BEGIN TRY ... BEGIN CATCH y ROLLBACK: Es el escudo de seguridad. Si ocurre un error a mitad del proceso (por ejemplo, se va la luz o falla un dato), ROLLBACK deshace todo lo anterior para que tu base de datos nunca quede con información a medias.

COMMIT TRANSACTION; es la orden que guarda y confirma de forma definitiva todos los cambios realizados dentro de una transacción.
Piensa en una transacción como un carrito de compras en SQL Server:
1. BEGIN TRANSACTION; (Abrir carrito): Le avisas a SQL Server que vas a empezar una operación delicada de varios pasos (por ejemplo: crear la suscripción y registrar el pago). Mientras estás aquí, los cambios están en memoria "en borrador".
2. Los INSERT / UPDATE: Pones los cambios dentro del carrito.
3. COMMIT TRANSACTION; (Pagar y confirmar): Como todos los pasos salieron bien sin errores, le dices a SQL Server "todo está correcto, graba permanentemente ambos cambios en el disco duro".
4. ROLLBACK TRANSACTION; (Cancelar y vaciar carrito): Si ocurre algún error antes de llegar al COMMIT (por ejemplo, se inserta la suscripción pero falla el pago), el código salta al bloque CATCH y ROLLBACK deshace absolutamente todo lo que se hizo después del BEGIN TRANSACTION.

En resumen

Sin COMMIT TRANSACTION;, los cambios hechos después de BEGIN TRANSACTION; nunca se confirman ni se hacen visibles para el resto de usuarios; es el botón final de "Guardar todo o nada".
*/