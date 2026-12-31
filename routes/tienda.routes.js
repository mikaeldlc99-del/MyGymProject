/*/api/productos y /api/ventas*/
const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../db");
const { verificarToken, soloAdmin } = require("../middlewares/auth.middleware");

///////////////////////////////////////////////////////////////////////////////////////
// PRODUCTOS (Tienda / Inventario de Venta)
///////////////////////////////////////////////////////////////////////////////////////

// 1. Listar todos los productos
router.get("/productos", verificarToken, soloAdmin, async (req, res) => {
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
router.post("/productos", verificarToken, soloAdmin, async (req, res) => {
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
router.put("/productos/:id", verificarToken, soloAdmin, async (req, res) => {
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
router.patch("/productos/:id/estado", verificarToken, soloAdmin, async (req, res) => {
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
router.get("/ventas", verificarToken, async (req, res) => {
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
router.post("/ventas", verificarToken, async (req, res) => {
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

module.exports = router;