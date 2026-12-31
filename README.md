# 🏋️‍♂️ Mike's Gym — Sistema Integral de Gestión de Gimnasio (`MyGymProject`)

Sistema web full-stack diseñado para administrar de forma centralizada todas las operaciones diarias de un gimnasio: control de membresías, registro de asistencias por DNI, seguimiento físico de socios, rutinas de entrenamiento, punto de venta (tienda) e inventario de equipamiento.

---

## ✨ Características Principales

### 📊 Panel Ejecutivo (Dashboard)
* **Métricas en tiempo real (Solo Administrador):** Visualización instantánea de ingresos totales del mes (Membresías + Tienda), socios activos, asistencias del día y alertas de productos con stock bajo.
* **Modo Claro / Oscuro:** Interfaz adaptable con persistencia de tema mediante `localStorage`.

### 🔐 Seguridad y Control de Roles (RBAC)
* Autenticación segura mediante **JSON Web Tokens (JWT)** y encriptación de contraseñas con **bcryptjs**.
* **3 Perfiles de Usuario:**
  * **Administrador:** Acceso total a todos los módulos, estadísticas, gestión de usuarios e inventario.
  * **Recepción:** Gestión de socios, planes, suscripciones, pagos, asistencias, catálogo de productos y punto de venta.
  * **Entrenador:** Acceso a socios, asistencias, evaluaciones físicas (con cálculo automático de IMC) y asignación de rutinas.

### 🧩 Módulos del Sistema
1. **Gestión de Socios:** Registro con validación de DNI único, edición y control de estado activo/inactivo.
2. **Planes y Suscripciones:** Creación de membresías, cálculo automático de fechas de vencimiento y transacciones SQL para cobro y activación simultánea.
3. **Control de Asistencias:** Validación rápida por DNI verificando suscripción vigente en tiempo real y sincronización automática de planes caducados (`sp_ActualizarEstadosDiarios`).
4. **Área de Entrenamiento:** Gestión de entrenadores y especialidades, historial de evaluaciones físicas (Peso, Altura, % Grasa, IMC) y asignación de rutinas personalizadas.
5. **Tienda y Punto de Venta (POS):** Carrito de compras con descuento automático de stock mediante transacciones SQL y alertas de stock mínimo.
6. **Inventario del Gimnasio:** Control de máquinas (estado operativo, zona, fechas de mantenimiento) y registro de discos, barras y mancuernas con cálculo de peso total disponible.

---

## 🛠️ Tecnologías Utilizadas

* **Frontend:** HTML5, CSS3 (Diseño responsivo + Tema Oscuro/Claro), JavaScript Vanilla (ES6+), SweetAlert2.
* **Backend:** Node.js, Express.js (Arquitectura modularizada en `routes/` y `middlewares/`).
* **Base de Datos:** Microsoft SQL Server (Procedimientos almacenados, Transacciones ACID, Índices y Restricciones de integridad).
* **Seguridad:** `jsonwebtoken` (JWT), `bcryptjs`, `dotenv`, consultas SQL parametrizadas contra inyección SQL.

---

## 📂 Estructura del Proyecto

```text
MyGymProject/
├── middlewares/
│   └── auth.middleware.js      # Verificación de Token JWT y permisos de Administrador
├── routes/
│   ├── auth.routes.js          # Login y CRUD de Usuarios
│   ├── socios.routes.js        # Socios, Planes, Suscripciones, Pagos, Asistencias y Dashboard
│   ├── entrenamiento.routes.js # Entrenadores, Especialidades, Evaluaciones y Rutinas
│   ├── tienda.routes.js        # Productos y Punto de Venta
│   └── inventario.routes.js    # Máquinas, Discos y Pesas
├── public/
│   ├── login/                  # Pantalla de inicio de sesión
│   ├── menu/                   # Panel principal y tarjetas KPI
│   ├── socios/ ... /discos/    # Vistas de cada módulo (HTML, CSS, JS)
│   ├── auth.js                 # Interceptor JWT, control de vistas por rol, tema y alertas
│   └── general-styles.css      # Estilos globales
├── SQL/
│   └── script.sql              # Estructura completa de tablas, índices, SPs y datos iniciales
├── db.js                       # Configuración de conexión a SQL Server
├── server.js                   # Punto de entrada del servidor Express
└── package.json
```

---

## 🚀 Instalación y Puesta en Marcha

### 1. Clonar el repositorio e instalar dependencias
```bash
git clone https://github.com
cd MyGymProject
npm install
```

### 2. Configurar la Base de Datos (SQL Server)
1. Crea una base de datos llamada `MyGymProject` en SQL Server Management Studio (SSMS).
2. Ejecuta el script ubicado en la carpeta `SQL/` para crear las tablas, índices, procedimientos almacenados y datos iniciales.

### 3. Configurar Variables de Entorno
Crea un archivo `.env` en la raíz del proyecto con tus credenciales locales:
```env
DB_USER=tu_usuario_sql
DB_PASSWORD=tu_contraseña_sql
DB_SERVER=localhost
DB_DATABASE=MyGymProject
PORT=3000
JWT_SECRET=TuClaveSecretaSuperSegura
```

### 4. Iniciar el Servidor
```bash
npm run server
```
Abre tu navegador en **`http://localhost:3000`**.

---

## 📸 Capturas del Sistema

> *(Opcional: Crea una carpeta `screenshots/` en tu repositorio, guarda ahí tus capturas del Login, el Dashboard y el Punto de Venta, y enlázalas aquí)*:
> ```markdown
> ![Panel Principal](screenshots/dashboard.png)
> ![Punto de Venta](screenshots/ventas.png)
> ```
