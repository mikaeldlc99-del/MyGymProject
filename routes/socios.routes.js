/*CRUD de /api/socios, /api/planes, /api/suscripciones, /api/pagos y /api/asistencias*/
const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../db");
const { verificarToken, soloAdmin } = require("../middlewares/auth.middleware");

///////////////////////////////////////////////////////////////////////////////////////
//SOCIOS
///////////////////////////////////////////////////////////////////////////////////////
// 1. Listar todos los socios (sin duplicar verificarToken)
router.get("/socios", verificarToken, async (req, res) => {
  
  try {
    const pool = await poolPromise;
    await pool.request().execute("sp_ActualizarEstadosDiarios");
    const result = await pool
      .request()
      .query("SELECT * FROM Socios ORDER BY IdSocio DESC");
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los socios" });
  }
});

// 2. Registrar un nuevo socio (declarando req.body y pool PRIMERO)
router.post("/socios", verificarToken, async (req, res) => {
  const { Nombres, Apellidos, DNI, Telefono, Correo } = req.body;

  if (!Nombres || !Apellidos || !DNI) {
    return res
      .status(400)
      .json({ error: "Nombres, Apellidos y DNI son obligatorios." });
  }

  try {
    const pool = await poolPromise;

    const existeDni = await pool
      .request()
      .input("DNI", sql.VarChar(15), DNI)
      .query("SELECT IdSocio FROM Socios WHERE DNI = @DNI");

    if (existeDni.recordset.length > 0) {
      return res
        .status(400)
        .json({ error: `El DNI ${DNI} ya pertenece a otro socio registrado.` });
    }

    const result = await pool
      .request()
      .input("Nombres", sql.VarChar(100), Nombres)
      .input("Apellidos", sql.VarChar(100), Apellidos)
      .input("DNI", sql.VarChar(15), DNI)
      .input("Telefono", sql.VarChar(20), Telefono || null)
      .input("Correo", sql.VarChar(100), Correo || null).query(`
        INSERT INTO Socios (Nombres, Apellidos, DNI, Telefono, Correo, FechaRegistro, Estado)
        OUTPUT INSERTED.IdSocio
        VALUES (@Nombres, @Apellidos, @DNI, @Telefono, @Correo, CAST(GETDATE() AS DATE), 0)
      `);

    const nuevoId = result.recordset[0].IdSocio;
    res
      .status(201)
      .json({ mensaje: "Socio registrado correctamente", IdSocio: nuevoId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar el socio" });
  }
});

// 3. Editar datos de un socio existente (declarando id, req.body y pool PRIMERO)
router.put("/socios/:id", verificarToken, async (req, res) => {
  const { id } = req.params;
  const { Nombres, Apellidos, DNI, Telefono, Correo } = req.body;

  if (!Nombres || !Apellidos || !DNI) {
    return res
      .status(400)
      .json({ error: "Nombres, Apellidos y DNI son obligatorios." });
  }

  try {
    const pool = await poolPromise;

    const existeDni = await pool
      .request()
      .input("DNI", sql.VarChar(15), DNI)
      .input("IdSocio", sql.Int, id)
      .query(
        "SELECT IdSocio FROM Socios WHERE DNI = @DNI AND IdSocio != @IdSocio"
      );

    if (existeDni.recordset.length > 0) {
      return res
        .status(400)
        .json({ error: `El DNI ${DNI} ya está asignado a otro socio.` });
    }

    await pool
      .request()
      .input("IdSocio", sql.Int, id)
      .input("Nombres", sql.VarChar(100), Nombres)
      .input("Apellidos", sql.VarChar(100), Apellidos)
      .input("DNI", sql.VarChar(15), DNI)
      .input("Telefono", sql.VarChar(20), Telefono || null)
      .input("Correo", sql.VarChar(100), Correo || null).query(`
        UPDATE Socios
        SET Nombres = @Nombres,
            Apellidos = @Apellidos,
            DNI = @DNI,
            Telefono = @Telefono,
            Correo = @Correo
        WHERE IdSocio = @IdSocio
      `);

    res.json({ mensaje: "Socio actualizado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar el socio" });
  }
});

// 4. Cambiar estado del socio (Activo <-> Inactivo)
router.patch("/socios/:id/estado", verificarToken, async (req, res) => {
  const { id } = req.params;

  try {
    const pool = await poolPromise;
    // El operador ^ 1 invierte el BIT en SQL Server (1 pasa a 0, y 0 pasa a 1)
    await pool
      .request()
      .input("IdSocio", sql.Int, id)
      .query("UPDATE Socios SET Estado = Estado ^ 1 WHERE IdSocio = @IdSocio");

    res.json({ mensaje: "Estado del socio actualizado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al cambiar el estado del socio" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
//SUSCRIPCIONES
///////////////////////////////////////////////////////////////////////////////////////
// 1. Listar todos las suscripciones
router.get("/suscripciones", verificarToken, async (req, res) => {
  
  try {
    const pool = await poolPromise;
    await pool.request().execute("sp_ActualizarEstadosDiarios");

    // Vencer automáticamente las suscripciones cuya FechaFin ya pasó
    await pool.request().query(`
            UPDATE Suscripciones 
            SET Estado = 'Vencida' 
            WHERE Estado = 'Vigente' AND FechaFin < CAST(GETDATE() AS DATE)
        `);

    const result = await pool.request().query(`
            SELECT 
                s.IdSuscripcion,
                so.Nombres + ' ' + so.Apellidos AS NombreSocio,
                p.NombrePlan,
                s.FechaInicio,
                s.FechaFin,
                ISNULL(pg.Monto, p.Precio) AS Monto,
                pg.MetodoPago,
                s.Estado
            FROM Suscripciones s
            INNER JOIN Socios so ON s.IdSocio = so.IdSocio
            INNER JOIN Planes p ON s.IdPlan = p.IdPlan
            LEFT JOIN Pagos pg ON s.IdSuscripcion = pg.IdSuscripcion
            ORDER BY s.IdSuscripcion DESC
            `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener las suscripciones" });
  }
});

// Obtener planes activos para el <select>
router.get("/planes", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
            SELECT IdPlan, NombrePlan, DuracionDias, Precio 
            FROM Planes 
            WHERE Estado = 1
        `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los planes" });
  }
});

// Registrar nueva suscripción y su pago en una transacción
router.post("/suscripciones", verificarToken, async (req, res) => {
  const { IdSocio, IdPlan, FechaInicio, FechaFin, Monto, MetodoPago } =
    req.body;
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // 1. Marcar como 'Vencida' cualquier suscripción vigente anterior de ese mismo socio
    await transaction.request().input("IdSocio", sql.Int, IdSocio).query(`
                UPDATE Suscripciones 
                SET Estado = 'Vencida' 
                WHERE IdSocio = @IdSocio AND Estado = 'Vigente'
            `);

    // 2. Insertar la nueva suscripción como 'Vigente'
    const resSus = await transaction
      .request()
      .input("IdSocio", sql.Int, IdSocio)
      .input("IdPlan", sql.Int, IdPlan)
      .input("IdUsuario", sql.Int, 1)
      .input("FechaInicio", sql.Date, FechaInicio)
      .input("FechaFin", sql.Date, FechaFin).query(`
                INSERT INTO Suscripciones (IdSocio, IdPlan, IdUsuario, FechaInicio, FechaFin, Estado)
                OUTPUT INSERTED.IdSuscripcion
                VALUES (@IdSocio, @IdPlan, @IdUsuario, @FechaInicio, @FechaFin, 'Vigente')
            `);

    const nuevoIdSuscripcion = resSus.recordset[0].IdSuscripcion;

    // 3. Insertar el pago asociado en Pagos
    await transaction
      .request()
      .input("IdSuscripcion", sql.Int, nuevoIdSuscripcion)
      .input("Monto", sql.Decimal(10, 2), Monto)
      .input("MetodoPago", sql.VarChar(30), MetodoPago).query(`
                INSERT INTO Pagos (IdSuscripcion, Monto, FechaPago, MetodoPago)
                VALUES (@IdSuscripcion, @Monto, GETDATE(), @MetodoPago)
            `);

    // 4. Activar al socio automáticamente (Estado = 1)
    await transaction.request().input("IdSocio", sql.Int, IdSocio).query(`
                UPDATE Socios SET Estado = 1 WHERE IdSocio = @IdSocio
            `);

    await transaction.commit();
    res
      .status(201)
      .json({ mensaje: "Suscripción y pago registrados correctamente" });
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    res.status(500).json({ error: "Error al registrar la suscripción" });
  }
});

// 1. Verificar si el socio tiene una suscripción 'Vigente' en SQL Server
router.get("/socios/:id/suscripcion-activa", verificarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("IdSocio", sql.Int, id)
      .query(
        "SELECT TOP 1 IdSuscripcion FROM Suscripciones WHERE IdSocio = @IdSocio AND Estado = 'Vigente'",
      );

    res.json({ tieneActiva: result.recordset.length > 0 });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al verificar suscripción" });
  }
});

// 2. Desactivar al socio (Estado = 0) y cancelar su suscripción vigente si existe (con transacción)
router.put("/socios/:id/desactivar", verificarToken, async (req, res) => {
  const { id } = req.params;
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // Pasar al socio a Inactivo (0)
    await transaction
      .request()
      .input("IdSocio", sql.Int, id)
      .query("UPDATE Socios SET Estado = 0 WHERE IdSocio = @IdSocio");

    // Cancelar cualquier suscripción 'Vigente' que tenga ese socio
    await transaction
      .request()
      .input("IdSocio", sql.Int, id)
      .query(
        "UPDATE Suscripciones SET Estado = 'Cancelada' WHERE IdSocio = @IdSocio AND Estado = 'Vigente'",
      );

    await transaction.commit();
    res.json({
      mensaje: "Socio desactivado y suscripción activa cancelada correctamente",
    });
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    res
      .status(500)
      .json({ error: "Error al desactivar socio y cancelar suscripción" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// ASISTENCIAS
///////////////////////////////////////////////////////////////////////////////////////

// 1. Registrar asistencia por DNI
router.post("/asistencias", verificarToken, async (req, res) => {
  
  const { dni, clase } = req.body;
  try {
    const pool = await poolPromise;
    await pool.request().execute("sp_ActualizarEstadosDiarios");

    // Vencer suscripciones cuya FechaFin ya pasó
    await pool.request().query(`
      UPDATE Suscripciones 
      SET Estado = 'Vencida' 
      WHERE Estado = 'Vigente' AND FechaFin < CAST(GETDATE() AS DATE)
    `);

    // Buscar al socio por DNI y verificar si tiene suscripción 'Vigente'
    const socioResult = await pool.request().input("dni", sql.VarChar(15), dni)
      .query(`
        SELECT s.IdSocio, s.Nombres, s.Apellidos, p.NombrePlan
        FROM Socios s
        LEFT JOIN Suscripciones sub ON s.IdSocio = sub.IdSocio AND sub.Estado = 'Vigente'
        LEFT JOIN Planes p ON sub.IdPlan = p.IdPlan
        WHERE s.DNI = @dni
      `);

    if (socioResult.recordset.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "No se encontró ningún socio con ese DNI.",
      });
    }

    const socio = socioResult.recordset[0];

    if (!socio.NombrePlan) {
      return res.status(400).json({
        ok: false,
        mensaje: `El socio ${socio.Nombres} ${socio.Apellidos} no tiene una suscripción vigente.`,
      });
    }

    // Insertar en Asistencias
    await pool
      .request()
      .input("IdSocio", sql.Int, socio.IdSocio)
      .input("Clase", sql.VarChar(100), clase || "Acceso General")
      .query(
        "INSERT INTO Asistencias (IdSocio, Clase, FechaHoraEntrada) VALUES (@IdSocio, @Clase, GETDATE())",
      );

    res.json({
      ok: true,
      socio: `${socio.Nombres} ${socio.Apellidos}`,
      plan: socio.NombrePlan,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      ok: false,
      mensaje: "Error en el servidor al registrar asistencia.",
    });
  }
});

// 2. Obtener asistencias de hoy
router.get("/asistencias/hoy", verificarToken,  async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        a.IdAsistencia, 
        s.Nombres + ' ' + s.Apellidos AS Socio, 
        a.Clase,
        a.FechaHoraEntrada
      FROM Asistencias a
      INNER JOIN Socios s ON a.IdSocio = s.IdSocio
      WHERE CAST(a.FechaHoraEntrada AS DATE) = CAST(GETDATE() AS DATE)
      ORDER BY a.IdAsistencia DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json([]);
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// PLANES (CRUD completo)
///////////////////////////////////////////////////////////////////////////////////////

// Listar TODOS los planes (para la tabla de gestión de Planes)
router.get("/planes/todos", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .query("SELECT * FROM Planes ORDER BY IdPlan DESC");
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los planes" });
  }
});

// Registrar un nuevo plan
router.post("/planes", verificarToken, async (req, res) => {
  const { NombrePlan, Descripcion, DuracionDias, Precio } = req.body;

  if (!NombrePlan || !DuracionDias || Precio == null) {
    return res
      .status(400)
      .json({ error: "Nombre, Duración y Precio son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("NombrePlan", sql.VarChar(50), NombrePlan)
      .input("Descripcion", sql.VarChar(200), Descripcion || null)
      .input("DuracionDias", sql.Int, DuracionDias)
      .input("Precio", sql.Decimal(10, 2), Precio).query(`
                INSERT INTO Planes (NombrePlan, Descripcion, DuracionDias, Precio, Estado)
                VALUES (@NombrePlan, @Descripcion, @DuracionDias, @Precio, 1)
            `);

    res.status(201).json({ mensaje: "Plan registrado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar el plan" });
  }
});

// Editar un plan existente
router.put("/planes/:id", verificarToken, async (req, res) => {
  const { id } = req.params;
  const { NombrePlan, Descripcion, DuracionDias, Precio } = req.body;

  if (!NombrePlan || !DuracionDias || Precio == null) {
    return res
      .status(400)
      .json({ error: "Nombre, Duración y Precio son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdPlan", sql.Int, id)
      .input("NombrePlan", sql.VarChar(50), NombrePlan)
      .input("Descripcion", sql.VarChar(200), Descripcion || null)
      .input("DuracionDias", sql.Int, DuracionDias)
      .input("Precio", sql.Decimal(10, 2), Precio).query(`
                UPDATE Planes
                SET NombrePlan = @NombrePlan,
                    Descripcion = @Descripcion,
                    DuracionDias = @DuracionDias,
                    Precio = @Precio
                WHERE IdPlan = @IdPlan
            `);

    res.json({ mensaje: "Plan actualizado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar el plan" });
  }
});

// Activar / Desactivar plan (invierte Estado 1 <-> 0)
router.patch("/planes/:id/estado", verificarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdPlan", sql.Int, id)
      .query("UPDATE Planes SET Estado = Estado ^ 1 WHERE IdPlan = @IdPlan");

    res.json({ mensaje: "Estado del plan actualizado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al cambiar estado del plan" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// PAGOS (Historial y Resumen)
///////////////////////////////////////////////////////////////////////////////////////
router.get("/pagos", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        pg.IdPago,
        so.Nombres + ' ' + so.Apellidos AS Socio,
        so.DNI,
        p.NombrePlan AS PlanAdquirido,
        pg.Monto,
        pg.MetodoPago,
        pg.FechaPago
      FROM Pagos pg
      INNER JOIN Suscripciones s ON pg.IdSuscripcion = s.IdSuscripcion
      INNER JOIN Socios so ON s.IdSocio = so.IdSocio
      INNER JOIN Planes p ON s.IdPlan = p.IdPlan
      ORDER BY pg.IdPago DESC
    `);

    res.json(result.recordset);
  } catch (error) {
    console.error("Error al obtener pagos:", error);
    res.status(500).json({ error: "Error al obtener el historial de pagos" });
  }
});
///////////////////////////////////////////////////////////////////////////////////////
// Dashboard de Estadísticas (Solo Admin)
///////////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////////////////////
// DASHBOARD EJECUTIVO (Solo Administrador)
///////////////////////////////////////////////////////////////////////////////////////

router.get("/dashboard", verificarToken, soloAdmin, async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request().execute("sp_ActualizarEstadosDiarios");

    const result = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM Socios WHERE Estado = 1) AS SociosActivos,
        (SELECT COUNT(*) FROM Asistencias WHERE CAST(FechaHoraEntrada AS DATE) = CAST(GETDATE() AS DATE)) AS AsistenciasHoy,
        (
          ISNULL((SELECT SUM(Monto) FROM Pagos WHERE MONTH(FechaPago) = MONTH(GETDATE()) AND YEAR(FechaPago) = YEAR(GETDATE())), 0) +
          ISNULL((SELECT SUM(Total) FROM Ventas WHERE MONTH(FechaVenta) = MONTH(GETDATE()) AND YEAR(FechaVenta) = YEAR(GETDATE())), 0)
        ) AS IngresosMes,
        (SELECT COUNT(*) FROM Productos WHERE Estado = 1 AND StockActual <= StockMinimo) AS AlertasStock
    `);
    res.json(result.recordset[0]);
  } catch (error) {
    console.error("Error en dashboard:", error);
    res.status(500).json({ error: "Error al cargar estadísticas" });
  }
});



module.exports = router;