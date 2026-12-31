const jwt = require("jsonwebtoken");

const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { sql, poolPromise } = require("./db");
const bcrypt = require("bcryptjs");
const { pool } = require("mssql");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public")); // Sirve tus archivos HTML, CSS y JS

app.get("/", (req, res) => {
  res.redirect("/login"); // Redirige a la página de login
});

// Guardia 1: Verifica que el usuario tenga un token válido
function verificarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extrae el token después de "Bearer "

  if (!token) {
    return res.status(401).json({ error: 'Acceso denegado: No se proporcionó token.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, usuarioDecodificado) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado. Inicia sesión nuevamente.' });
    }
    req.usuario = usuarioDecodificado; // Guardamos los datos reales del usuario en la petición
    next(); // Deja pasar a la ruta
  });
}

// Guardia 2: Verifica que el token pertenezca a un Administrador
function soloAdmin(req, res, next) {
  const rol = (req.usuario.Rol || '').toLowerCase();
  if (rol !== 'admin' && rol !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado: Se requiere rol de Administrador.' });
  }
  next();
}

///////////////////////////////////////////////////////////////////////////////////////
// LOGIN / USUARIOS (Con clave encriptada)
///////////////////////////////////////////////////////////////////////////////////////
// 1.Validar inicio de sesión con bcrypt
app.post("/api/login", async (req, res) => {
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

    // 1. Bloquear si la contraseña NO coincide
    if (!claveValida) {
      return res
        .status(401)
        .json({ ok: false, mensaje: "Usuario o contraseña incorrectos." });
    }

    // 2. Generar token con los datos reales de userDB
    const token = jwt.sign(
      {
        IdUsuario: userDB.IdUsuario,
        NombreUsuario: userDB.NombreUsuario,
        Rol: userDB.Rol,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    // 3. Responder con ok: true y el token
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


// 3. Editar datos de un usuario existente
app.put("/api/usuarios/:id", async (req, res) => {
  const { id } = req.params;
  const { NombreUsuario, Rol, Clave } = req.body;

  if (!NombreUsuario || !Rol) {
    return res
      .status(400)
      .json({ error: "Nombre de usuario y Rol son obligatorios." });
  }

  try {
    const pool = await poolPromise;

    // CASO 1: El usuario SÍ escribió una contraseña nueva
    if (Clave && Clave.trim() !== "") {
      const claveHash = await bcrypt.hash(Clave, 10);

      await pool
        .request()
        .input("IdUsuario", sql.Int, id)
        .input("NombreUsuario", sql.VarChar(50), NombreUsuario)
        .input("ClaveHash", sql.VarChar(255), claveHash)
        .input("Rol", sql.VarChar(20), Rol).query(`
                    UPDATE Usuarios
                    SET NombreUsuario = @NombreUsuario,
                        ClaveHash = @ClaveHash,
                        Rol = @Rol
                    WHERE IdUsuario = @IdUsuario
                `);
    }
    // CASO 2: El campo contraseña quedó vacío -> NO tocamos ClaveHash
    else {
      await pool
        .request()
        .input("IdUsuario", sql.Int, id)
        .input("NombreUsuario", sql.VarChar(50), NombreUsuario)
        .input("Rol", sql.VarChar(20), Rol).query(`
                UPDATE Usuarios
                SET NombreUsuario = @NombreUsuario,
                    Rol = @Rol
                WHERE IdUsuario = @IdUsuario
                `);
    }

    res.json({ mensaje: "Usuario actualizado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar el usuario" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
//SOCIOS
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar todos los socios
app.get("/api/socios", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .query("SELECT * FROM Socios ORDER BY IdSocio DESC");
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los socios" });
  }
});

// 2. Registrar un nuevo socio
app.post("/api/socios", verificarToken, async (req, res) => {
  // 1. Verificar si el DNI ya está registrado
  const existeDni = await pool
    .request()
    .input("DNI", sql.VarChar(15), DNI)
    .query("SELECT IdSocio FROM Socios WHERE DNI = @DNI");

  if (existeDni.recordset.length > 0) {
    return res
      .status(400)
      .json({ error: `El DNI ${DNI} ya pertenece a otro socio registrado.` });
  }

  const { Nombres, Apellidos, DNI, Telefono, Correo } = req.body;

  if (!Nombres || !Apellidos || !DNI) {
    return res
      .status(400)
      .json({ error: "Nombres, Apellidos y DNI son obligatorios." });
  }

  try {
    const pool = await poolPromise;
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

// 3. Editar datos de un socio existente
app.put("/api/socios/:id", verificarToken, async (req, res) => {
  // Verificar que otro socio distinto (IdSocio != @IdSocio) no tenga ese DNI
  const existeDni = await pool
    .request()
    .input("DNI", sql.VarChar(15), DNI)
    .input("IdSocio", sql.Int, id)
    .query(
      "SELECT IdSocio FROM Socios WHERE DNI = @DNI AND IdSocio != @IdSocio",
    );

  if (existeDni.recordset.length > 0) {
    return res
      .status(400)
      .json({ error: `El DNI ${DNI} ya está asignado a otro socio.` });
  }

  const { id } = req.params;
  const { Nombres, Apellidos, DNI, Telefono, Correo } = req.body;

  if (!Nombres || !Apellidos || !DNI) {
    return res
      .status(400)
      .json({ error: "Nombres, Apellidos y DNI son obligatorios." });
  }

  try {
    const pool = await poolPromise;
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
app.patch("/api/socios/:id/estado", verificarToken, async (req, res) => {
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
app.get("/api/suscripciones", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;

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
app.get("/api/planes", async (req, res) => {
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
app.post("/api/suscripciones", verificarToken, async (req, res) => {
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
app.get("/api/socios/:id/suscripcion-activa", async (req, res) => {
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
app.put("/api/socios/:id/desactivar", async (req, res) => {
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
app.post("/api/asistencias", async (req, res) => {
  const { dni, clase } = req.body;
  try {
    const pool = await poolPromise;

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
app.get("/api/asistencias/hoy", verificarToken,  async (req, res) => {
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
// USUARIOS
///////////////////////////////////////////////////////////////////////////////////////
// 1. Listar todos los usuarios
app.get("/api/usuarios", async (req, res) => {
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
app.post("/api/usuarios", async (req, res) => {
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
app.put("/api/usuarios/:id", async (req, res) => {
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
app.delete("/api/usuarios/:id", async (req, res) => {
  const rol = (req.headers["x-rol"] || "").toLowerCase();

  // Bloqueo de seguridad en el servidor
  if (rol !== "admin" && rol !== "administrador") {
    return res
      .status(403)
      .json({
        error:
          "Acceso denegado: Solo un Administrador puede eliminar usuarios.",
      });
  }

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

// 5.Activar/Desactivar Usuario
app.patch("/api/usuarios/:id/estado", async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdUsuario", sql.Int, id)
      .query(
        "UPDATE Usuarios SET Estado = Estado ^ 1 WHERE IdUsuario = @IdUsuario",
      );
    res.json({ mensaje: "Estado del usuario actualizado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al cambiar el estado del usuario" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// PLANES (CRUD completo)
///////////////////////////////////////////////////////////////////////////////////////

// Listar TODOS los planes (para la tabla de gestión de Planes)
app.get("/api/planes/todos", async (req, res) => {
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
app.post("/api/planes", async (req, res) => {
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
app.put("/api/planes/:id", async (req, res) => {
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
app.patch("/api/planes/:id/estado", async (req, res) => {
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
app.get("/api/pagos", verificarToken, async (req, res) => {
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
// ENTRENADORES Y ESPECIALIDADES
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar especialidades activas (para el <select>)
app.get("/api/especialidades", verificarToken, async (req, res) => {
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
app.get("/api/entrenadores", verificarToken, async (req, res) => {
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
app.post("/api/entrenadores", async (req, res) => {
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
app.put("/api/entrenadores/:id", async (req, res) => {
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
app.patch("/api/entrenadores/:id/estado", async (req, res) => {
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
app.get("/api/evaluaciones", verificarToken, async (req, res) => {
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
app.post("/api/evaluaciones", verificarToken, async (req, res) => {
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
app.put("/api/evaluaciones/:id", verificarToken, async (req, res) => {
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
app.delete("/api/evaluaciones/:id", verificarToken, async (req, res) => {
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
app.get("/api/rutinas", verificarToken, async (req, res) => {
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
app.post("/api/rutinas", verificarToken, async (req, res) => {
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
app.put("/api/rutinas/:id", verificarToken, async (req, res) => {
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
app.patch("/api/rutinas/:id/estado", verificarToken, async (req, res) => {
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

///////////////////////////////////////////////////////////////////////////////////////
// PRODUCTOS (Tienda / Inventario de Venta)
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar todos los productos
app.get("/api/productos", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT IdProducto, NombreProducto, Categoria, PrecioVenta, StockActual, StockMinimo, Estado
      FROM Productos
      ORDER BY IdProducto DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener los productos" });
  }
});

// 2. Registrar nuevo producto
app.post("/api/productos", async (req, res) => {
  const { NombreProducto, Categoria, PrecioVenta, StockActual, StockMinimo } =
    req.body;

  if (
    !NombreProducto ||
    !Categoria ||
    PrecioVenta == null ||
    StockActual == null ||
    StockMinimo == null
  ) {
    return res
      .status(400)
      .json({ error: "Todos los campos son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("NombreProducto", sql.VarChar(100), NombreProducto)
      .input("Categoria", sql.VarChar(50), Categoria)
      .input("PrecioVenta", sql.Decimal(10, 2), PrecioVenta)
      .input("StockActual", sql.Int, StockActual)
      .input("StockMinimo", sql.Int, StockMinimo).query(`
        INSERT INTO Productos (NombreProducto, Categoria, PrecioVenta, StockActual, StockMinimo, Estado)
        VALUES (@NombreProducto, @Categoria, @PrecioVenta, @StockActual, @StockMinimo, 1)
      `);

    res.status(201).json({ mensaje: "Producto registrado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al registrar el producto" });
  }
});

// 3. Editar producto existente
app.put("/api/productos/:id", async (req, res) => {
  const { id } = req.params;
  const { NombreProducto, Categoria, PrecioVenta, StockActual, StockMinimo } =
    req.body;

  if (
    !NombreProducto ||
    !Categoria ||
    PrecioVenta == null ||
    StockActual == null ||
    StockMinimo == null
  ) {
    return res
      .status(400)
      .json({ error: "Todos los campos son obligatorios." });
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdProducto", sql.Int, id)
      .input("NombreProducto", sql.VarChar(100), NombreProducto)
      .input("Categoria", sql.VarChar(50), Categoria)
      .input("PrecioVenta", sql.Decimal(10, 2), PrecioVenta)
      .input("StockActual", sql.Int, StockActual)
      .input("StockMinimo", sql.Int, StockMinimo).query(`
        UPDATE Productos
        SET NombreProducto = @NombreProducto,
            Categoria = @Categoria,
            PrecioVenta = @PrecioVenta,
            StockActual = @StockActual,
            StockMinimo = @StockMinimo
        WHERE IdProducto = @IdProducto
      `);

    res.json({ mensaje: "Producto actualizado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al actualizar el producto" });
  }
});

// 4. Activar / Desactivar producto
app.patch("/api/productos/:id/estado", async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input("IdProducto", sql.Int, id)
      .query(
        "UPDATE Productos SET Estado = Estado ^ 1 WHERE IdProducto = @IdProducto",
      );

    res.json({ mensaje: "Estado del producto actualizado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al cambiar el estado del producto" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// PUNTO DE VENTA (Ventas y DetalleVentas con descuento de stock)
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar historial de ventas con el resumen de productos vendidos
app.get("/api/ventas", verificarToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        v.IdVenta,
        ISNULL(so.Nombres + ' ' + so.Apellidos, 'Cliente Mostrador') AS Cliente,
        u.NombreUsuario AS Vendedor,
        v.FechaVenta,
        v.MetodoPago,
        v.Total,
        STUFF((
          SELECT ', ' + p.NombreProducto + ' (x' + CAST(dv.Cantidad AS VARCHAR) + ')'
          FROM DetalleVentas dv
          INNER JOIN Productos p ON dv.IdProducto = p.IdProducto
          WHERE dv.IdVenta = v.IdVenta
          FOR XML PATH('')
        ), 1, 2, '') AS ResumenProductos
      FROM Ventas v
      LEFT JOIN Socios so ON v.IdSocio = so.IdSocio
      INNER JOIN Usuarios u ON v.IdUsuario = u.IdUsuario
      ORDER BY v.IdVenta DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener el historial de ventas" });
  }
});

// 2. Registrar venta completa (Transacción: Venta + Detalles + Descuento de Stock)
app.post("/api/ventas", verificarToken, async (req, res) => {
  const { IdSocio, IdUsuario, MetodoPago, Total, Items } = req.body;

  if (!IdUsuario || !MetodoPago || !Items || Items.length === 0) {
    return res
      .status(400)
      .json({ error: "Faltan datos o el carrito está vacío." });
  }

  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // A) Insertar cabecera en Ventas y recuperar IdVenta
    const reqVenta = new sql.Request(transaction);
    const resVenta = await reqVenta
      .input("IdSocio", sql.Int, IdSocio || null)
      .input("IdUsuario", sql.Int, IdUsuario)
      .input("Total", sql.Decimal(10, 2), Total)
      .input("MetodoPago", sql.VarChar(30), MetodoPago).query(`
        INSERT INTO Ventas (IdSocio, IdUsuario, FechaVenta, Total, MetodoPago)
        OUTPUT INSERTED.IdVenta
        VALUES (@IdSocio, @IdUsuario, CAST(GETDATE() AS DATE), @Total, @MetodoPago)
      `);

    const idVenta = resVenta.recordset[0].IdVenta;

    // B) Insertar cada producto en DetalleVentas y descontar StockActual
    for (const item of Items) {
      const reqStock = new sql.Request(transaction);
      const checkStock = await reqStock
        .input("IdProducto", sql.Int, item.IdProducto)
        .query(
          "SELECT NombreProducto, StockActual FROM Productos WHERE IdProducto = @IdProducto",
        );

      const prod = checkStock.recordset[0];
      if (!prod || prod.StockActual < item.Cantidad) {
        throw new Error(
          `Stock insuficiente para ${prod ? prod.NombreProducto : "el producto"}.`,
        );
      }

      const reqDetalle = new sql.Request(transaction);
      await reqDetalle
        .input("IdVenta", sql.Int, idVenta)
        .input("IdProducto", sql.Int, item.IdProducto)
        .input("Cantidad", sql.Int, item.Cantidad)
        .input("PrecioUnitario", sql.Decimal(10, 2), item.PrecioUnitario)
        .input("Subtotal", sql.Decimal(10, 2), item.Subtotal).query(`
          INSERT INTO DetalleVentas (IdVenta, IdProducto, Cantidad, PrecioUnitario, Subtotal)
          VALUES (@IdVenta, @IdProducto, @Cantidad, @PrecioUnitario, @Subtotal)
        `);

      const reqUpdate = new sql.Request(transaction);
      await reqUpdate
        .input("IdProducto", sql.Int, item.IdProducto)
        .input("Cantidad", sql.Int, item.Cantidad)
        .query(
          "UPDATE Productos SET StockActual = StockActual - @Cantidad WHERE IdProducto = @IdProducto",
        );
    }

    await transaction.commit();
    res
      .status(201)
      .json({ mensaje: "Venta registrada con éxito", IdVenta: idVenta });
  } catch (error) {
    await transaction.rollback();
    console.error("Error en transacción de venta:", error);
    res
      .status(400)
      .json({ error: error.message || "Error al procesar la venta" });
  }
});

///////////////////////////////////////////////////////////////////////////////////////
// INVENTARIO DEL GIMNASIO (Máquinas y Discos/Pesas)
///////////////////////////////////////////////////////////////////////////////////////

// --- MÁQUINAS ---
app.get("/api/maquinas", async (req, res) => {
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

app.post("/api/maquinas", async (req, res) => {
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

app.put("/api/maquinas/:id", async (req, res) => {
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

app.delete("/api/maquinas/:id", async (req, res) => {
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

// 1. Listar todos los discos y pesas
app.get("/api/discos", async (req, res) => {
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

// 2. Registrar nuevo lote de discos o pesas
app.post("/api/discos", async (req, res) => {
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

// 3. Actualizar discos o pesas
app.put("/api/discos/:id", async (req, res) => {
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

// 4. Eliminar registro
app.delete("/api/discos/:id", async (req, res) => {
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

///////////////////////////////////////////////////////////////////////////////////////
// INICIAR SERVIDOR
///////////////////////////////////////////////////////////////////////////////////////
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor MyGymProject corriendo en http://localhost:${PORT}`);
});
