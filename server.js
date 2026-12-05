const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { sql, poolPromise } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Sirve tus archivos HTML, CSS y JS

app.get('/', (req, res) => {
  res.redirect('/socios');
});


// 1. Listar todos los socios
app.get('/api/socios', async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query('SELECT * FROM Socios ORDER BY IdSocio DESC');
        res.json(result.recordset);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener los socios' });
    }
});

// 2. Registrar un nuevo socio
app.post('/api/socios', async (req, res) => {
    const { Nombres, Apellidos, DNI, Telefono, Correo } = req.body;

    if (!Nombres || !Apellidos || !DNI) {
        return res.status(400).json({ error: 'Nombres, Apellidos y DNI son obligatorios.' });
    }

    try {
        const pool = await poolPromise;
        await pool.request()
            .input('Nombres', sql.VarChar(100), Nombres)
            .input('Apellidos', sql.VarChar(100), Apellidos)
            .input('DNI', sql.VarChar(15), DNI)
            .input('Telefono', sql.VarChar(20), Telefono || null)
            .input('Correo', sql.VarChar(100), Correo || null)
            .query(`
                INSERT INTO Socios (Nombres, Apellidos, DNI, Telefono, Correo, FechaRegistro, Estado)
                VALUES (@Nombres, @Apellidos, @DNI, @Telefono, @Correo, CAST(GETDATE() AS DATE), 1)
            `);

        res.status(201).json({ mensaje: 'Socio registrado correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al registrar el socio' });
    }
});

// 3. Editar datos de un socio existente
app.put('/api/socios/:id', async (req, res) => {
    const { id } = req.params;
    const { Nombres, Apellidos, DNI, Telefono, Correo } = req.body;

    if (!Nombres || !Apellidos || !DNI) {
        return res.status(400).json({ error: 'Nombres, Apellidos y DNI son obligatorios.' });
    }

    try {
        const pool = await poolPromise;
        await pool.request()
            .input('IdSocio', sql.Int, id)
            .input('Nombres', sql.VarChar(100), Nombres)
            .input('Apellidos', sql.VarChar(100), Apellidos)
            .input('DNI', sql.VarChar(15), DNI)
            .input('Telefono', sql.VarChar(20), Telefono || null)
            .input('Correo', sql.VarChar(100), Correo || null)
            .query(`
                UPDATE Socios
                SET Nombres = @Nombres,
                    Apellidos = @Apellidos,
                    DNI = @DNI,
                    Telefono = @Telefono,
                    Correo = @Correo
                WHERE IdSocio = @IdSocio
            `);

        res.json({ mensaje: 'Socio actualizado correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al actualizar el socio' });
    }
});

// 4. Cambiar estado del socio (Activo <-> Inactivo)
app.patch('/api/socios/:id/estado', async (req, res) => {
    const { id } = req.params;

    try {
        const pool = await poolPromise;
        // El operador ^ 1 invierte el BIT en SQL Server (1 pasa a 0, y 0 pasa a 1)
        await pool.request()
            .input('IdSocio', sql.Int, id)
            .query('UPDATE Socios SET Estado = Estado ^ 1 WHERE IdSocio = @IdSocio');

        res.json({ mensaje: 'Estado del socio actualizado' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al cambiar el estado del socio' });
    }
});



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor de MyGymProject corriendo en http://localhost:${PORT}`);
});
