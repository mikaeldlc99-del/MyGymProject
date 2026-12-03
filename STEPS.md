Paso 1: Crear la carpeta del proyecto e inicializar Node.js

1. Crea una carpeta nueva en tu computadora llamada my-gym-project (por ejemplo, en el mismo directorio donde guardas pc_store_web).
2. Ábrela en Visual Studio Code (File → Open Folder...).
3. Abre la terminal integrada (Ctrl + ñ o Terminal → New Terminal) y ejecuta estos dos comandos:

npm init -y
npm install express mssql dotenv cors

• express: El framework para crear tu servidor y rutas API.
• mssql: El conector oficial para comunicarse con SQL Server.
• dotenv: Para guardar tus credenciales (sa y contraseña) de forma segura.
• cors: Para permitir peticiones desde tu frontend sin bloqueos.


Paso 2: Crear el archivo de variables de entorno (.env)

En la raíz de tu carpeta my-gym-project, crea un archivo llamado .env y pega lo siguiente (reemplazando TU_CONTRASEÑA_SA por la clave que le pusiste al usuario sa):

PORT=3000
DB_USER=sa
DB_PASSWORD=Mikael99
DB_SERVER=localhost
DB_DATABASE=MyGymProject

(Tip: Crea también un archivo .gitignore y escribe node_modules y .env adentro para cuando lo subas a GitHub).


Paso 3: Crear el archivo de conexión (db.js)

Crea un archivo llamado db.js para centralizar la conexión a SQL Server:


Paso 4: Crear tu servidor principal (server.js) y probar la primera ruta

Crea un archivo llamado server.js con una ruta de prueba que lea tus socios desde SQL Server:
