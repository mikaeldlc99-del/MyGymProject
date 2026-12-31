/*/api/especialidades, /api/entrenadores, /api/evaluaciones y /api/rutinas*/
const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../db");
const { verificarToken, soloAdmin } = require("../middlewares/auth.middleware");

///////////////////////////////////////////////////////////////////////////////////////
// ENTRENADORES Y ESPECIALIDADES
///////////////////////////////////////////////////////////////////////////////////////
// 1. Listar especialidades activas (para el <select>)
router.get("/especialidades", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT IdEspecialidad, NombreEspecialidad 
      FROM Especialidades 
      WHERE Estado = 1
      ORDER BY NombreEspecialidad ASC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener las especialidades" });
  }
});

// 2. Listar todos los entrenadores con su especialidad
router.get("/entrenadores", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        ent.IdEntrenador,
        ent.Nombres,
        ent.Apellidos,
        ent.IdEspecialidad,
        esp.NombreEspecialidad AS Especialidad,
        ent.Telefono,
        ent.Estado
      FROM Entrenadores ent
      INNER JOIN Especialidades esp ON ent.IdEspecialidad = esp.IdEspecialidad
      ORDER BY ent.IdEntrenador DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los entrenadores" });
  }
});

// 3. Registrar nuevo entrenador
router.post("/entrenadores", async (req, res) => {
  const { Nombres, Apellidos, IdEspecialidad, Telefono } = req.body;

  if (!Nombres || !Apellidos || !IdEspecialidad) {
    return res
      .status(400)
      .json({ error: "Nombres, Apellidos y Especialidad son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("Nombres", sql.VarChar(100), Nombres)
      .input("Apellidos", sql.VarChar(100), Apellidos)
      .input("IdEspecialidad", sql.Int, IdEspecialidad)
      .input("Telefono", sql.VarChar(20), Telefono || null).query(`
        INSERT INTO Entrenadores (Nombres, Apellidos, IdEspecialidad, Telefono, Estado)
        VALUES (@Nombres, @Apellidos, @IdEspecialidad, @Telefono, 1)
      `);

    res.status(201).json({ mensaje: "Entrenador registrado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar el entrenador" });
  }
});

// 4. Editar entrenador existente
router.put("/entrenadores/:id", async (req, res) => {
  const { id } = req.params;
  const { Nombres, Apellidos, IdEspecialidad, Telefono } = req.body;

  if (!Nombres || !Apellidos || !IdEspecialidad) {
    return res
      .status(400)
      .json({ error: "Nombres, Apellidos y Especialidad son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdEntrenador", sql.Int, id)
      .input("Nombres", sql.VarChar(100), Nombres)
      .input("Apellidos", sql.VarChar(100), Apellidos)
      .input("IdEspecialidad", sql.Int, IdEspecialidad)
      .input("Telefono", sql.VarChar(20), Telefono || null).query(`
        UPDATE Entrenadores
        SET Nombres = @Nombres,
            Apellidos = @Apellidos,
            IdEspecialidad = @IdEspecialidad,
            Telefono = @Telefono
        WHERE IdEntrenador = @IdEntrenador
      `);

    res.json({ mensaje: "Entrenador actualizado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar el entrenador" });
  }
});

// 5. Activar / Desactivar entrenador
router.patch("/entrenadores/:id/estado", async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdEntrenador", sql.Int, id)
      .query(
        "UPDATE Entrenadores SET Estado  = Estado ^ 1 WHERE IdEntrenador = @IdEntrenador",
      );

    res.json({ mensaje: "Estado del entrenador actualizado" });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ error: "Error al cambiar el estado del entrenador" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// EVALUACIONES FÍSICAS
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar evaluaciones con JOIN a Socios y Entrenadores
router.get("/evaluaciones", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        ev.IdEvaluacion,
        ev.IdSocio,
        so.Nombres + ' ' + so.Apellidos AS Socio,
        ev.IdEntrenador,
        ent.Nombres + ' ' + ent.Apellidos AS Entrenador,
        ev.PesoKg,
        ev.AlturaCm,
        ev.PorcentajeGrasa,
        ev.Observaciones,
        ev.FechaEvaluacion
      FROM EvaluacionesFisicas ev
      INNER JOIN Socios so ON ev.IdSocio = so.IdSocio
      INNER JOIN Entrenadores ent ON ev.IdEntrenador = ent.IdEntrenador
      ORDER BY ev.IdEvaluacion DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ error: "Error al obtener las evaluaciones físicas" });
  }
});

// 2. Registrar nueva evaluación física
router.post("/evaluaciones", verificarToken, async (req, res) => {
  const {
    IdSocio,
    IdEntrenador,
    PesoKg,
    AlturaCm,
    PorcentajeGrasa,
    Observaciones,
  } = req.body;

  if (!IdSocio || !IdEntrenador || !PesoKg || !AlturaCm) {
    return res
      .status(400)
      .json({ error: "Socio, Entrenador, Peso y Altura son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdSocio", sql.Int, IdSocio)
      .input("IdEntrenador", sql.Int, IdEntrenador)
      .input("PesoKg", sql.Decimal(5, 2), PesoKg)
      .input("AlturaCm", sql.Decimal(5, 2), AlturaCm)
      .input("PorcentajeGrasa", sql.Decimal(4, 2), PorcentajeGrasa || null)
      .input("Observaciones", sql.VarChar(255), Observaciones || null).query(`
        INSERT INTO EvaluacionesFisicas (IdSocio, IdEntrenador, PesoKg, AlturaCm, PorcentajeGrasa, Observaciones, FechaEvaluacion)
        VALUES (@IdSocio, @IdEntrenador, @PesoKg, @AlturaCm, @PorcentajeGrasa, @Observaciones, GETDATE())
      `);

    res
      .status(201)
      .json({ mensaje: "Evaluación física registrada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar la evaluación física" });
  }
});

// 3. Actualizar evaluación física
router.put("/evaluaciones/:id", verificarToken, async (req, res) => {
  const { id } = req.params;
  const {
    IdSocio,
    IdEntrenador,
    PesoKg,
    AlturaCm,
    PorcentajeGrasa,
    Observaciones,
  } = req.body;

  if (!IdSocio || !IdEntrenador || !PesoKg || !AlturaCm) {
    return res
      .status(400)
      .json({ error: "Socio, Entrenador, Peso y Altura son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdEvaluacion", sql.Int, id)
      .input("IdSocio", sql.Int, IdSocio)
      .input("IdEntrenador", sql.Int, IdEntrenador)
      .input("PesoKg", sql.Decimal(5, 2), PesoKg)
      .input("AlturaCm", sql.Decimal(5, 2), AlturaCm)
      .input("PorcentajeGrasa", sql.Decimal(4, 2), PorcentajeGrasa || null)
      .input("Observaciones", sql.VarChar(255), Observaciones || null).query(`
        UPDATE EvaluacionesFisicas
        SET IdSocio = @IdSocio,
            IdEntrenador = @IdEntrenador,
            PesoKg = @PesoKg,
            AlturaCm = @AlturaCm,
            PorcentajeGrasa = @PorcentajeGrasa,
            Observaciones = @Observaciones
        WHERE IdEvaluacion = @IdEvaluacion
      `);

    res.json({ mensaje: "Evaluación actualizada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar la evaluación" });
  }
});

// 4. Eliminar evaluación física
router.delete("/evaluaciones/:id", verificarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdEvaluacion", sql.Int, id)
      .query(
        "DELETE FROM EvaluacionesFisicas WHERE IdEvaluacion = @IdEvaluacion",
      );

    res.json({ mensaje: "Evaluación eliminada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al eliminar la evaluación" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// RUTINAS DE ENTRENAMIENTO
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar rutinas con JOIN a Socios y Entrenadores
router.get("/rutinas", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        r.IdRutina,
        r.IdSocio,
        so.Nombres + ' ' + so.Apellidos AS Socio,
        r.IdEntrenador,
        ent.Nombres + ' ' + ent.Apellidos AS Entrenador,
        r.NombreRutina,
        r.Descripcion,
        r.FechaAsignacion,
        r.Estado
      FROM Rutinas r
      INNER JOIN Socios so ON r.IdSocio = so.IdSocio
      INNER JOIN Entrenadores ent ON r.IdEntrenador = ent.IdEntrenador
      ORDER BY r.IdRutina DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener las rutinas" });
  }
});

// 2. Registrar nueva rutina
router.post("/rutinas", verificarToken, async (req, res) => {
  const { IdSocio, IdEntrenador, NombreRutina, Descripcion } = req.body;

  if (!IdSocio || !IdEntrenador || !NombreRutina || !Descripcion) {
    return res
      .status(400)
      .json({ error: "Todos los campos son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdSocio", sql.Int, IdSocio)
      .input("IdEntrenador", sql.Int, IdEntrenador)
      .input("NombreRutina", sql.VarChar(100), NombreRutina)
      .input("Descripcion", sql.VarChar(sql.MAX), Descripcion).query(`
        INSERT INTO Rutinas (IdSocio, IdEntrenador, NombreRutina, Descripcion, FechaAsignacion, Estado)
        VALUES (@IdSocio, @IdEntrenador, @NombreRutina, @Descripcion, CAST(GETDATE() AS DATE), 1)
      `);

    res.status(201).json({ mensaje: "Rutina asignada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar la rutina" });
  }
});

// 3. Editar rutina existente
router.put("/rutinas/:id", verificarToken, async (req, res) => {
  const { id } = req.params;
  const { IdSocio, IdEntrenador, NombreRutina, Descripcion } = req.body;

  if (!IdSocio || !IdEntrenador || !NombreRutina || !Descripcion) {
    return res
      .status(400)
      .json({ error: "Todos los campos son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdRutina", sql.Int, id)
      .input("IdSocio", sql.Int, IdSocio)
      .input("IdEntrenador", sql.Int, IdEntrenador)
      .input("NombreRutina", sql.VarChar(100), NombreRutina)
      .input("Descripcion", sql.VarChar(sql.MAX), Descripcion).query(`
        UPDATE Rutinas
        SET IdSocio = @IdSocio,
            IdEntrenador = @IdEntrenador,
            NombreRutina = @NombreRutina,
            Descripcion = @Descripcion
        WHERE IdRutina = @IdRutina
      `);

    res.json({ mensaje: "Rutina actualizada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar la rutina" });
  }
});

// 4. Activar / Desactivar rutina
router.patch("/rutinas/:id/estado", verificarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdRutina", sql.Int, id)
      .query(
        "UPDATE Rutinas SET Estado = Estado ^ 1 WHERE IdRutina = @IdRutina",
      );

    res.json({ mensaje: "Estado de la rutina actualizado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al cambiar el estado de la rutina" });
  }
});

module.exports = router;