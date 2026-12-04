/*
1.Primer procedimiento: sp_RegistrarSuscripcionConPago

Este procedimiento recibe solo 4 datos (@IdSocio, @IdPlan, @IdUsuario, @MetodoPago) y hace todo lo demás solo:
1. Busca el precio y la duración en días en la tabla Planes.
2. Calcula la FechaInicio (hoy) y la FechaFin automáticamente.
3. Crea la fila en Suscripciones y captura su nuevo ID (SCOPE_IDENTITY()).
4. Registra el cobro en Pagos usando una transacción (BEGIN TRAN / COMMIT) para que, si algo falla a mitad de camino, no quede una suscripción sin pago.
*/

USE MyGymProject;
GO

CREATE OR ALTER PROCEDURE sp_RegistrarSuscripcionConPago
    @IdSocio INT,
    @IdPlan INT,
    @IdUsuario INT,
    @MetodoPago VARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;

    -- Variables internas para guardar los datos del plan
    DECLARE @Precio DECIMAL(10, 2);
    DECLARE @DuracionDias INT;
    DECLARE @NuevaSuscripcionId INT;

    -- 1. Obtener precio y duración desde la tabla Planes
    SELECT 
        @Precio = Precio,
        @DuracionDias = DuracionDias
    FROM Planes
    WHERE IdPlan = @IdPlan AND Activo = 1;

    -- Validar que el plan exista y esté activo
    IF @Precio IS NULL
    BEGIN
        RAISERROR('El plan seleccionado no existe o está inactivo.', 16, 1);
        RETURN;
    END

    -- 2. Iniciar transacción segura
    BEGIN TRY
        BEGIN TRANSACTION;

        -- Insertar en Suscripciones
        INSERT INTO Suscripciones (IdSocio, IdPlan, IdUsuario, FechaInicio, FechaFin, Estado)
        VALUES (
            @IdSocio,
            @IdPlan,
            @IdUsuario,
            CAST(GETDATE() AS DATE),
            DATEADD(DAY, @DuracionDias, CAST(GETDATE() AS DATE)),
            'Vigente'
        );

        -- Capturar el ID recién creado (ej. 4)
        SET @NuevaSuscripcionId = SCOPE_IDENTITY();

        -- Insertar en Pagos usando el precio real del plan
        INSERT INTO Pagos (IdSuscripcion, Monto, FechaPago, MetodoPago)
        VALUES (
            @NuevaSuscripcionId,
            @Precio,
            GETDATE(),
            @MetodoPago
        );

        COMMIT TRANSACTION;

        -- Devolver confirmación con el ID generado
        SELECT @NuevaSuscripcionId AS IdSuscripcionGenerada, @Precio AS MontoCobrado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        THROW; -- Devuelve el error exacto si algo falló
    END CATCH
END
GO

EXEC sp_RegistrarSuscripcionConPago 
    @IdSocio = 1, 
    @IdPlan = 1, 
    @IdUsuario = 2, 
    @MetodoPago = 'Yape';

/*2.Segundo procedimiento: sp_RegistrarAsistencia (Control de acceso en recepción)

Antes de registrar la entrada de un socio, verifica automáticamente si existe y si tiene al menos una suscripción Vigente cuya FechaFin sea hoy o mayor. 
Si su plan ya venció, bloquea el ingreso y devuelve un mensaje claro.
*/

USE MyGymProject;
GO

CREATE OR ALTER PROCEDURE sp_RegistrarAsistencia
    @IdSocio INT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Verificar que el socio exista y esté activo
    IF NOT EXISTS (SELECT 1 FROM Socios WHERE IdSocio = @IdSocio AND Estado = 1)
    BEGIN
        RAISERROR('El socio no existe o está inactivo.', 16, 1);
        RETURN;
    END

    -- 2. Verificar si tiene una suscripción vigente hasta hoy
    IF NOT EXISTS (
        SELECT 1 
        FROM Suscripciones 
        WHERE IdSocio = @IdSocio 
          AND Estado = 'Vigente' 
          AND FechaFin >= CAST(GETDATE() AS DATE)
    )
    BEGIN
        RAISERROR('Acceso denegado: El socio no tiene una membresía vigente.', 16, 1);
        RETURN;
    END

    -- 3. Registrar la asistencia
    INSERT INTO Asistencias (IdSocio, FechaHoraEntrada)
    VALUES (@IdSocio, GETDATE());

    SELECT 
        'Acceso permitido' AS Mensaje,
        s.Nombres + ' ' + s.Apellidos AS Socio,
        GETDATE() AS HoraEntrada
    FROM Socios s
    WHERE s.IdSocio = @IdSocio;
END
GO

EXEC sp_RegistrarAsistencia @IdSocio = 1;

/*3.Tercer procedimiento: sp_VenderProducto (Venta rápida con descuento de stock)

Registra una venta de un producto (por ejemplo, una botella de agua o scoop de proteína), jala su precio actual desde Productos, 
valida que haya stock suficiente y resta la cantidad vendida de StockActual.
*/

USE MyGymProject;
GO

CREATE OR ALTER PROCEDURE sp_VenderProducto
    @IdSocio INT = NULL, -- Puede ser NULL si compra alguien externo
    @IdUsuario INT,
    @IdProducto INT,
    @Cantidad INT,
    @MetodoPago VARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @PrecioUnitario DECIMAL(10, 2);
    DECLARE @StockActual INT;
    DECLARE @Total DECIMAL(10, 2);
    DECLARE @NuevaVentaId INT;

    -- 1. Obtener precio y stock del producto
    SELECT 
        @PrecioUnitario = PrecioVenta,
        @StockActual = StockActual
    FROM Productos
    WHERE IdProducto = @IdProducto AND Activo = 1;

    IF @PrecioUnitario IS NULL
    BEGIN
        RAISERROR('El producto no existe o está inactivo.', 16, 1);
        RETURN;
    END

    IF @StockActual < @Cantidad
    BEGIN
        RAISERROR('Stock insuficiente para realizar la venta.', 16, 1);
        RETURN;
    END

    SET @Total = @PrecioUnitario * @Cantidad;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- 2. Crear cabecera de Venta
        INSERT INTO Ventas (IdSocio, IdUsuario, FechaVenta, Total, MetodoPago)
        VALUES (@IdSocio, @IdUsuario, GETDATE(), @Total, @MetodoPago);

        SET @NuevaVentaId = SCOPE_IDENTITY();

        -- 3. Crear detalle de Venta
        INSERT INTO DetalleVentas (IdVenta, IdProducto, Cantidad, PrecioUnitario, Subtotal)
        VALUES (@NuevaVentaId, @IdProducto, @Cantidad, @PrecioUnitario, @Total);

        -- 4. Descontar stock en Productos
        UPDATE Productos
        SET StockActual = StockActual - @Cantidad
        WHERE IdProducto = @IdProducto;

        COMMIT TRANSACTION;

        SELECT @NuevaVentaId AS IdVentaGenerada, @Total AS TotalCobrado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

EXEC sp_VenderProducto @IdSocio = 1, @IdUsuario = 2, @IdProducto = 1, @Cantidad = 2, @MetodoPago = 'Efectivo';





