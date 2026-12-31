/*POST /api/login y CRUD de /api/usuarios*/
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { sql, poolPromise } = require("../db");
const { verificarToken, soloAdmin } = require("../middlewares/auth.middleware");

///////////////////////////////////////////////////////////////////////////////////////
// LOGIN (Público - genera el Token JWT)
///////////////////////////////////////////////////////////////////////////////////////
router.post("/login", async (req, res) => {
  const { usuario, clave } = req.body;

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("NombreUsuario", sql.VarChar(50), usuario).query(`
        SELECT IdUsuario, NombreUsuario, ClaveHash, Rol 
        FROM Usuarios 
        WHERE NombreUsuario = @NombreUsuario AND Estado = 1
      `);

    if (result.recordset.length === 0) {
      return res
        .status(401)
        .json({ ok: false, mensaje: "Usuario o contraseña incorrectos." });
    }

    const userDB = result.recordset[0];
    const claveValida = await bcrypt.compare(clave, userDB.ClaveHash);

    if (!claveValida) {
      return res
        .status(401)
        .json({ ok: false, mensaje: "Usuario o contraseña incorrectos." });
    }

    const token = jwt.sign(
      {
        IdUsuario: userDB.IdUsuario,
        NombreUsuario: userDB.NombreUsuario,
        Rol: userDB.Rol,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      ok: true,
      mensaje: "Inicio de sesión exitoso",
      token,
      usuario: {
        IdUsuario: userDB.IdUsuario,
        NombreUsuario: userDB.NombreUsuario,
        Rol: userDB.Rol,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// USUARIOS (Protegido: Solo Administrador con Token válido)
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar todos los usuarios
router.get("/usuarios", verificarToken, soloAdmin, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT IdUsuario, NombreUsuario, Rol, Estado
      FROM Usuarios 
      ORDER BY IdUsuario DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los usuarios" });
  }
});

// 2. Registrar un nuevo usuario (encriptando contraseña con bcrypt)
router.post("/usuarios", verificarToken, soloAdmin, async (req, res) => {
  const { NombreUsuario, Clave, Rol } = req.body;

  if (!NombreUsuario || !Clave || !Rol) {
    return res
      .status(400)
      .json({ error: "Todos los campos son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    const claveHash = await bcrypt.hash(Clave, 10);

    await pool
      .request()
      .input("NombreUsuario", sql.VarChar(50), NombreUsuario)
      .input("ClaveHash", sql.VarChar(255), claveHash)
      .input("Rol", sql.VarChar(20), Rol).query(`
        INSERT INTO Usuarios (NombreUsuario, ClaveHash, Rol)
        VALUES (@NombreUsuario, @ClaveHash, @Rol)
      `);

    res.status(201).json({ mensaje: "Usuario registrado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar el usuario" });
  }
});

// 3. Actualizar usuario existente
router.put("/usuarios/:id", verificarToken, soloAdmin, async (req, res) => {
  const { id } = req.params;
  const { NombreUsuario, Rol, Clave } = req.body;

  if (!NombreUsuario || !Rol) {
    return res
      .status(400)
      .json({ error: "Nombre de usuario y Rol son obligatorios." });
  }

  try {
    const pool = await poolPromise;

    if (Clave && Clave.trim() !== "") {
      const claveHash = await bcrypt.hash(Clave, 10);
      await pool
        .request()
        .input("IdUsuario", sql.Int, id)
        .input("NombreUsuario", sql.VarChar(50), NombreUsuario)
        .input("ClaveHash", sql.VarChar(255), claveHash)
        .input("Rol", sql.VarChar(20), Rol).query(`
          UPDATE Usuarios
          SET NombreUsuario = @NombreUsuario, ClaveHash = @ClaveHash, Rol = @Rol
          WHERE IdUsuario = @IdUsuario
        `);
    } else {
      await pool
        .request()
        .input("IdUsuario", sql.Int, id)
        .input("NombreUsuario", sql.VarChar(50), NombreUsuario)
        .input("Rol", sql.VarChar(20), Rol).query(`
          UPDATE Usuarios
          SET NombreUsuario = @NombreUsuario, Rol = @Rol
          WHERE IdUsuario = @IdUsuario
        `);
    }

    res.json({ mensaje: "Usuario actualizado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar el usuario" });
  }
});

// 4. Eliminar usuario
router.delete("/usuarios/:id", verificarToken, soloAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdUsuario", sql.Int, id)
      .query("DELETE FROM Usuarios WHERE IdUsuario = @IdUsuario");

    res.json({ mensaje: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error(error);
    if (error.number === 547) {
      return res.status(400).json({
        error:
          "No se puede eliminar este usuario porque tiene registros asociados. Usa la opción Desactivar.",
      });
    }
    res.status(500).json({ error: "Error al eliminar el usuario" });
  }
});

// 5. Activar / Desactivar Usuario
router.patch("/usuarios/:id/estado", verificarToken, soloAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdUsuario", sql.Int, id)
      .query(
        "UPDATE Usuarios SET Estado = Estado ^ 1 WHERE IdUsuario = @IdUsuario"
      );
    res.json({ mensaje: "Estado del usuario actualizado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al cambiar el estado del usuario" });
  }
});

module.exports = router;
