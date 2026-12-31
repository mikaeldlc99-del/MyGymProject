/*/api/maquinas y /api/discos*/

const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');
const { verificarToken, soloAdmin } = require('../middlewares/auth.middleware');

///////////////////////////////////////////////////////////////////////////////////////
// INVENTARIO DEL GIMNASIO (Máquinas y Discos/Pesas)
///////////////////////////////////////////////////////////////////////////////////////

// --- MÁQUINAS ---
router.get("/maquinas", verificarToken, soloAdmin, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT IdMaquina, Nombre, Marca, NumeroSerie, Zona, ImagenUrl, Estado, FechaAdquisicion, UltimoMantenimiento
      FROM Maquinas
      ORDER BY IdMaquina DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener las máquinas" });
  }
});

router.post("/maquinas", verificarToken, soloAdmin, async (req, res) => {
  const {
    Nombre,
    Marca,
    NumeroSerie,
    Zona,
    ImagenUrl,
    Estado,
    FechaAdquisicion,
    UltimoMantenimiento,
  } = req.body;

  if (!Nombre || !Zona || !Estado) {
    return res
      .status(400)
      .json({ error: "Nombre, Zona y Estado son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("Nombre", sql.VarChar(100), Nombre)
      .input("Marca", sql.VarChar(50), Marca || null)
      .input("NumeroSerie", sql.VarChar(50), NumeroSerie || null)
      .input("Zona", sql.VarChar(50), Zona)
      .input("ImagenUrl", sql.VarChar(255), ImagenUrl || null)
      .input("Estado", sql.VarChar(30), Estado)
      .input("FechaAdquisicion", sql.Date, FechaAdquisicion || null)
      .input("UltimoMantenimiento", sql.Date, UltimoMantenimiento || null)
      .query(`
        INSERT INTO Maquinas (Nombre, Marca, NumeroSerie, Zona, ImagenUrl, Estado, FechaAdquisicion, UltimoMantenimiento)
        VALUES (@Nombre, @Marca, @NumeroSerie, @Zona, @ImagenUrl, @Estado, @FechaAdquisicion, @UltimoMantenimiento)
      `);

    res.status(201).json({ mensaje: "Máquina registrada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar la máquina" });
  }
});

router.put("/maquinas/:id", verificarToken, soloAdmin, async (req, res) => {
  const { id } = req.params;
  const {
    Nombre,
    Marca,
    NumeroSerie,
    Zona,
    ImagenUrl,
    Estado,
    FechaAdquisicion,
    UltimoMantenimiento,
  } = req.body;

  if (!Nombre || !Zona || !Estado) {
    return res
      .status(400)
      .json({ error: "Nombre, Zona y Estado son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdMaquina", sql.Int, id)
      .input("Nombre", sql.VarChar(100), Nombre)
      .input("Marca", sql.VarChar(50), Marca || null)
      .input("NumeroSerie", sql.VarChar(50), NumeroSerie || null)
      .input("Zona", sql.VarChar(50), Zona)
      .input("ImagenUrl", sql.VarChar(255), ImagenUrl || null)
      .input("Estado", sql.VarChar(30), Estado)
      .input("FechaAdquisicion", sql.Date, FechaAdquisicion || null)
      .input("UltimoMantenimiento", sql.Date, UltimoMantenimiento || null)
      .query(`
        UPDATE Maquinas
        SET Nombre = @Nombre,
            Marca = @Marca,
            NumeroSerie = @NumeroSerie,
            Zona = @Zona,
            ImagenUrl = @ImagenUrl,
            Estado = @Estado,
            FechaAdquisicion = @FechaAdquisicion,
            UltimoMantenimiento = @UltimoMantenimiento
        WHERE IdMaquina = @IdMaquina
      `);

    res.json({ mensaje: "Máquina actualizada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar la máquina" });
  }
});

router.delete("/maquinas/:id", verificarToken, soloAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdMaquina", sql.Int, id)
      .query("DELETE FROM Maquinas WHERE IdMaquina = @IdMaquina");

    res.json({ mensaje: "Máquina eliminada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al eliminar la máquina" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// INVENTARIO DE DISCOS Y PESAS
///////////////////////////////////////////////////////////////////////////////////////

router.get("/discos", verificarToken, soloAdmin, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT IdDiscoPesa, Tipo, PesoKg, CantidadTotal, Material, Estado
      FROM DiscosPesas
      ORDER BY Tipo ASC, PesoKg ASC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los discos y pesas" });
  }
});

router.post("/discos", verificarToken, soloAdmin, async (req, res) => {
  const { Tipo, PesoKg, CantidadTotal, Material, Estado } = req.body;

  if (!Tipo || PesoKg == null || CantidadTotal == null || !Estado) {
    return res
      .status(400)
      .json({ error: "Tipo, Peso, Cantidad y Estado son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("Tipo", sql.VarChar(50), Tipo)
      .input("PesoKg", sql.Decimal(6, 2), PesoKg)
      .input("CantidadTotal", sql.Int, CantidadTotal)
      .input("Material", sql.VarChar(50), Material || null)
      .input("Estado", sql.VarChar(30), Estado).query(`
        INSERT INTO DiscosPesas (Tipo, PesoKg, CantidadTotal, Material, Estado)
        VALUES (@Tipo, @PesoKg, @CantidadTotal, @Material, @Estado)
      `);

    res.status(201).json({ mensaje: "Registro guardado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar discos o pesas" });
  }
});

router.put("/discos/:id", verificarToken, soloAdmin, async (req, res) => {
  const { id } = req.params;
  const { Tipo, PesoKg, CantidadTotal, Material, Estado } = req.body;

  if (!Tipo || PesoKg == null || CantidadTotal == null || !Estado) {
    return res
      .status(400)
      .json({ error: "Tipo, Peso, Cantidad y Estado son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdDiscoPesa", sql.Int, id)
      .input("Tipo", sql.VarChar(50), Tipo)
      .input("PesoKg", sql.Decimal(6, 2), PesoKg)
      .input("CantidadTotal", sql.Int, CantidadTotal)
      .input("Material", sql.VarChar(50), Material || null)
      .input("Estado", sql.VarChar(30), Estado).query(`
        UPDATE DiscosPesas
        SET Tipo = @Tipo,
            PesoKg = @PesoKg,
            CantidadTotal = @CantidadTotal,
            Material = @Material,
            Estado = @Estado
        WHERE IdDiscoPesa = @IdDiscoPesa
      `);

    res.json({ mensaje: "Registro actualizado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar discos o pesas" });
  }
});

router.delete("/discos/:id", verificarToken, soloAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdDiscoPesa", sql.Int, id)
      .query("DELETE FROM DiscosPesas WHERE IdDiscoPesa = @IdDiscoPesa");

    res.json({ mensaje: "Registro eliminado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al eliminar el registro" });
  }
});

module.exports = router;
