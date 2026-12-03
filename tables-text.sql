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

*/