/*
1. Validación previa

• IF NOT EXISTS (...): Consulta la tabla del sistema (sys.databases) para verificar si ya existe una base de datos llamada MyGymProject. Si ya existe, omite el bloque BEGIN ... END para evitar errores.


2. Archivo de datos (ON PRIMARY)

Define el archivo principal (.mdf) donde se almacenarán todas tus tablas, vistas y registros:
• NAME: Es el nombre lógico que SQL Server usa internamente para identificar el archivo.
• FILENAME: Es la ruta física exacta en tu disco duro donde se guardará el archivo.
• SIZE: El espacio inicial que reserva en el disco al crearse (10MB).
• MAXSIZE: El límite máximo que puede alcanzar (UNLIMITED significa sin límite, hasta llenar el disco).
• FILEGROWTH: Cuánto espacio extra pedirá automáticamente cada vez que se llene (5MB).

3. Archivo de registro (LOG ON)

Configura el archivo de transacciones (.ldf), indispensable para deshacer cambios o recuperar información si ocurre un fallo:
• Funciona con los mismos parámetros de tamaño y ruta, pero limita el registro a 2GB para evitar que el historial de cambios consuma todo tu almacenamiento.

4. Reglas de idioma (COLLATE)

• Modern_Spanish_CI_AS: Establece el alfabeto español moderno.
	• CI (Case Insensitive): No distingue entre mayúsculas y minúsculas (trata igual a "Juan" y "juan").
	• AS (Accent Sensitive): Sí distingue entre letras con tilde y sin tilde (diferencia "año" de "ano").

5. Ejecución y selección

• GO: No es un comando SQL, sino una instrucción para la herramienta (SSMS) que indica que debe ejecutar todo el bloque anterior antes de pasar a la siguiente línea.
• USE MyGymProject: Cambia el contexto actual para que las próximas consultas o creación de tablas se apliquen directamente dentro de esta base de datos.

*/


/*Creacion de database MyGymProject*/
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'MyGymProject')
BEGIN
    CREATE DATABASE MyGymProject
    COLLATE Modern_Spanish_CI_AS;
END
GO

USE MyGymProject;
GO

/*Creacion de tabla Socios*/
IF OBJECT_ID('Socios', 'U') IS NULL
BEGIN
    CREATE TABLE Socios (
        IdSocio INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        Nombres VARCHAR(100) NOT NULL,
        Apellidos VARCHAR(100) NOT NULL,
        DNI VARCHAR(15) NOT NULL,
        Telefono VARCHAR(20) NULL,
        Correo VARCHAR(100) NULL,
        FechaRegistro DATE NOT NULL,
        Estado BIT NOT NULL
    );
END
GO
/*Creacion de tabla Planes*/
IF OBJECT_ID('Planes', 'U') IS NULL
BEGIN
    CREATE TABLE Planes (
        IdPlan INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        NombrePlan VARCHAR(50) NOT NULL,
        Descripcion VARCHAR(200) NULL,
        DuracionDias INT NOT NULL,
        Precio DECIMAL(10,2) NOT NULL,
        Activo BIT NOT NULL
    );
END
GO
/*Creacion de tabla Usuarios*/
IF OBJECT_ID('Usuarios', 'U') IS NULL
BEGIN
    CREATE TABLE Usuarios (
    IdUsuario INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
    NombreUsuario VARCHAR(50) NOT NULL,
    ClaveHash varchar(255) NOT NULL,
    Rol VARCHAR(20) NOT NULL
    );
END
GO
/*Creacion de tabla Suscripciones*/
IF OBJECT_ID('Suscripciones', 'U') IS NULL
BEGIN
    CREATE TABLE Suscripciones (
    IdSuscripcion INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        IdSocio INT FOREIGN KEY REFERENCES Socios(IdSocio) NOT NULL,
        IdPlan INT FOREIGN KEY REFERENCES Planes(IdPlan) NOT NULL,
        IdUsuario INT FOREIGN KEY REFERENCES Usuarios(IdUsuario) NOT NULL,
        FechaInicio DATE NOT NULL,
        FechaFin DATE NOT NULL,
        Estado VARCHAR(20) NOT NULL
    );
END
GO
/*Creacion de tabla Pagos*/
IF OBJECT_ID('Pagos', 'U') IS NULL
BEGIN
    CREATE TABLE Pagos (
        IdPago INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        IdSuscripcion INT FOREIGN KEY REFERENCES Suscripciones(IdSuscripcion) NOT NULL,
        Monto DECIMAL(10,2) NOT NULL,
        FechaPago DATE NOT NULL,
        MetodoPago VARCHAR(30) NOT NULL
    );
END
GO
/*Creacion de tabla Asistencias*/
IF OBJECT_ID('Asistencias', 'U') IS NULL
BEGIN
    CREATE TABLE Asistencias (
        IdAsistencia INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        IdSocio INT FOREIGN KEY REFERENCES Socios(IdSocio) NOT NULL,
        FechaHoraEntrada DATE NOT NULL
    );
END
GO
/*Creacion de tabla Entrenadores*/
IF OBJECT_ID('Entrenadores', 'U') IS NULL
BEGIN
    CREATE TABLE Entrenadores (
        IdEntrenador INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        Nombres VARCHAR(100) NOT NULL,
        Apellidos VARCHAR(100) NOT NULL,
        Especialidad VARCHAR(100) NOT NULL,
        Telefono VARCHAR(20) NULL,
        Estado BIT NOT NULL
    );
END
GO
/*Creacion de tabla EvaluacionesFisicas*/
IF OBJECT_ID('EvaluacionesFisicas', 'U') IS NULL
BEGIN
    CREATE TABLE EvaluacionesFisicas (
        IdEvaluacion INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        IdSocio INT FOREIGN KEY REFERENCES Socios(IdSocio) NOT NULL,
        IdEntrenador INT FOREIGN KEY REFERENCES Entrenadores(IdEntrenador) NOT NULL,
        Fecha DATE NOT NULL,
        PesoKg DECIMAL(5,2) NOT NULL,
        AlturaCm DECIMAL(5,2) NOT NULL,
        PorcentajeGrasa DECIMAL(5,2)  NULL,
        Observaciones VARCHAR(250) NULL,
    );
END
GO
/*Creacion de tabla Rutinas*/
IF OBJECT_ID('Rutinas', 'U') IS NULL
BEGIN
    CREATE TABLE Rutinas (
        IdRutina INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        IdSocio INT FOREIGN KEY REFERENCES Socios(IdSocio) NOT NULL,
        IdEntrenador INT FOREIGN KEY REFERENCES Entrenadores(IdEntrenador) NOT NULL,
        NombreRutina VARCHAR(100) NOT NULL,
        Descripcion VARCHAR(MAX) NOT NULL,
        FechaAsignacion DATE NOT NULL,
        Activo BIT NOT NULL
    );
END
GO
/*Creacion de tabla Productos*/
IF OBJECT_ID('Productos', 'U') IS NULL
BEGIN
    CREATE TABLE Productos (
        IdProducto INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        NombreProducto VARCHAR(100) NOT NULL,
        Categoria VARCHAR(50) NOT NULL,
        PrecioVenta DECIMAL(5,2)  NULL,
        StockActual INT NOT NULL,
        StockMinimo INT NOT NULL,
        Activo BIT NOT NULL
    );
END
GO
/*Creacion de tabla Ventas*/
IF OBJECT_ID('Ventas', 'U') IS NULL
BEGIN
    CREATE TABLE Ventas (
        IdVenta INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        IdSocio INT FOREIGN KEY REFERENCES Socios(IdSocio) NOT NULL,
        IdUsuario INT FOREIGN KEY REFERENCES Usuarios(IdUsuario) NOT NULL,
        FechaVenta DATE NOT NULL,
        Total DECIMAL(10,2) NOT NULL,
        MetodoPago VARCHAR(30) NOT NULL
    );
END
GO
/*Creacion de tabla DetalleVentas*/
IF OBJECT_ID('DetalleVentas', 'U') IS NULL
BEGIN
    CREATE TABLE DetalleVentas (
        IdDetalle INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        IdVenta INT FOREIGN KEY REFERENCES Ventas(IdVenta) NOT NULL,
        IdProducto INT FOREIGN KEY REFERENCES Productos(IdProducto) NOT NULL,
        Cantidad INT NOT NULL,
        PrecioUnitario DECIMAL(10,2) NOT NULL,
        Subtotal DECIMAL(10,2) NOT NULL,
    );
END
GO
/*Creacion de tabla Equipamiento*/
IF OBJECT_ID('Equipamiento', 'U') IS NULL
BEGIN
    CREATE TABLE Equipamiento (
        IdEquipo INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        Nombre VARCHAR(100) NOT NULL,
        Tipo VARCHAR(30) NOT NULL,
        PesoKg DECIMAL(5,2) NULL,
        Cantidad INT NOT NULL,
        ImagenUrl VARCHAR(255) NULL,
        Estado VARCHAR(30) NOT NULL,
        FechaAdquisicion DATE NULL
    );
END
GO
/*Creacion de tabla Maquinas*/
IF OBJECT_ID('Maquinas', 'U') IS NULL
BEGIN
    CREATE TABLE Maquinas (
        IdMaquina INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        Nombre VARCHAR(100) NOT NULL,
        Marca VARCHAR(50) NULL,
        NumeroSerie VARCHAR(50) NULL,
        Zona VARCHAR(50) NULL,
        ImagenUrl VARCHAR(255) NULL,
        Estado VARCHAR(30) NOT NULL,
        FechaAdquisicion DATE NULL,
        UltimoMantenimiento DATE NULL
    );
END
GO
/*Creacion de tabla DiscosPesas*/
IF OBJECT_ID('DiscosPesas', 'U') IS NULL
BEGIN
    CREATE TABLE DiscosPesas (
        IdImplemento INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        Tipo VARCHAR(30) NOT NULL,
        Material VARCHAR(30) NULL,
        PesoKg DECIMAL(5,2) NOT NULL,
        Cantidad INT NOT NULL,
        ImagenUrl VARCHAR(255) NULL,
        Estado VARCHAR(30) NOT NULL
    );
END
GO



/*Creacion de tabla Especialidades*/
IF OBJECT_ID('dbo.Especialidades', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Especialidades (
        IdEspecialidad INT IDENTITY(1,1) PRIMARY KEY NOT NULL,
        NombreEspecialidad VARCHAR(100) NOT NULL UNIQUE,
        Estado BIT NOT NULL DEFAULT 1
    );
END
GO

















