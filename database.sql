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

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'MyGymProject')
BEGIN
    CREATE DATABASE MyGymProject
    /*ON PRIMARY 
    (
        NAME = N'MyGymProject_Data',
        FILENAME = N'C:\SQLData\MyGymProject_Data.mdf',
        SIZE = 10MB,
        MAXSIZE = UNLIMITED,
        FILEGROWTH = 5MB
    )
    LOG ON 
    (
        NAME = N'MyGymProject_Log',
        FILENAME = N'C:\SQLData\MyGymProject_Log.ldf',
        SIZE = 5MB,
        MAXSIZE = 2GB,
        FILEGROWTH = 5MB
    )*/
    COLLATE Modern_Spanish_CI_AS;
END
GO

USE MyGymProject;
GO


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
