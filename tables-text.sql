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


3. Tablas opcionales (Si quieres hacerlo más completo)

• Entrenadores y Rutinas: Si vas a asignar entrenadores personales y llevar el registro de ejercicios o medidas físicas (peso, altura, porcentaje de grasa) de cada socio.
• Productos y Ventas: Si el gimnasio también vende suplementos, agua o ropa en recepción.
*/