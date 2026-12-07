# Contraplano

Contraplano es una aplicación web en desarrollo para encargados de obra y profesionales que necesitan registrar observaciones sobre planos.

## El problema

Cuando un encargado envía por chat la foto de una abertura desplazada, la arquitecta necesita saber dónde está esa abertura y qué versión del plano estaba usando la cuadrilla. Si después se publica una revisión, reconstruir ese contexto puede llevar tiempo.

## Recorrido de la aplicación

1. Creá una revisión con su obra, nombre de plano y código único (por ejemplo, `PB-01-R3`).
2. Cargá un plano PNG o JPEG de hasta 3 MiB y 16 megapíxeles. Usá el zoom y el modo de navegación para encontrar la abertura.
3. En modo **Observación**, seleccioná el punto y registrá el problema. Podés adjuntar una foto JPEG. Con teclado, activá el plano y ajustá las coordenadas con las flechas.
4. Abrí la marca, asignale responsable, prioridad y estado. El tablero resume las observaciones de la revisión y los filtros permiten encontrar pendientes.
5. Recargá o cambiá de revisión. Cada marca conserva sus coordenadas y su plano de origen. La dirección del visor incluye el código de revisión para poder volver a abrirla.

### Demo de equipo

La persona responsable elige su usuario y su contraseña desde **Configurar proyecto** al primer arranque. Usa el código de activación que Spring imprime en la consola (con Compose, `docker compose logs app`). Una vez configurado, solo esa cuenta puede abrir **Administrar equipo** para crear integrantes, asignarles rol y contraseña o restablecer la clave de un integrante. Cada contraseña requiere al menos 12 caracteres y hasta 72 bytes y se almacena como hash BCrypt. Si actualizás una instalación anterior, la cuenta original **Arquitecta** asume la administración con su contraseña actual.

| Acción | Encargado | Arquitecta |
| --- | --- | --- |
| Consultar obra → plano → revisión | Sí | Sí |
| Registrar una marca, adjuntar foto y comentar | Sí | Sí |
| Crear revisiones, cargar planos y cambiar el seguimiento | — | Sí |

En esta versión las cuentas comparten un único equipo y sus obras. Cada combinación de obra y nombre de plano agrupa las revisiones existentes. Para crear otra versión del mismo plano, usá los mismos nombres y un código nuevo. Las observaciones anteriores al inicio de sesión se muestran con *Autor sin registrar*. La actividad nueva registra altas, comentarios y cambios de seguimiento con su autor y fecha.

#### Ejecutar la demo con Docker

Desde la raíz, copiá `.env.example` a `.env` y completá la contraseña de MySQL. En PowerShell ejecutá `docker compose up --build -d` y abrí `http://localhost:8080`. La imagen incluye React y Spring. Compose crea una base MySQL 8.4 independiente y conserva los datos en un volumen.

Para cargar los dos planos de práctica, ejecutá `python demo/cargar.py` con Python 3 y las credenciales de una persona con rol Arquitecta. También podés crear una revisión desde la pantalla y subir `demo/planta-baja.png` manualmente. Desde Administrar equipo creá, por ejemplo, a Ricardo y Carlos con el rol Encargado de obra. Entrá como Ricardo para marcar la abertura. Desde otra sesión, entrá como Arquitecta y asignásela a Carlos. Volvé a entrar como Carlos y agregá un comentario. Cerrá la marca como Arquitecta y revisá la actividad.

Para un despliegue en hosting, construí el Dockerfile en la raíz y conectá el contenedor a un MySQL persistente mediante `SPRING_DATASOURCE_URL`, `DB_USER` y `DB_PASSWORD`. Entregá el código de activación inicial a la persona responsable por un canal privado. El servidor escucha en 8080; el dominio público requiere HTTPS y `SERVER_SERVLET_SESSION_COOKIE_SECURE=true`. Para una demo pública usá una base dedicada, cuentas de demostración y planos ficticios.

### Entorno local en Windows

Necesitás un JDK 25, Node.js 24 con npm y un servidor MySQL en ejecución. Creá la base `contraplano` si es una instalación nueva y asigná a tu usuario permisos sobre esa base para crear y actualizar tablas, leer e insertar filas.

En PowerShell, desde la raíz del proyecto:

```powershell
cd backend
$env:DB_USER = Read-Host "Usuario de MySQL"
$clave = Read-Host "Contraseña de MySQL" -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $clave).Password
.\mvnw.cmd spring-boot:run
```

Spring escucha en el puerto 8080 y se conecta a MySQL en localhost:3306. Para un puerto MySQL distinto, definí `$env:DB_PORT` antes de iniciar Spring. Hibernate actualiza el esquema al arrancar. Las observaciones anteriores siguen disponibles con la foto opcional vacía.

En otra terminal, desde la raíz:

```powershell
cd frontend
npm ci
npm run dev
```

Abrí la dirección que imprime Vite y dejá ambas terminales en ejecución. El proxy de desarrollo reenvía las solicitudes `/api` a Spring. En una instalación nueva, elegí **Nueva revisión** para empezar. Para la prueba de aislamiento, creá dos revisiones y cargá un plano en la segunda.

### Cómo funciona

React guarda la ubicación como dos proporciones entre 0 y 1. Spring toma la autoría de la sesión autenticada y asigna el ID y guarda el código de revisión indicado por la ruta. La carga del plano y el alta de observaciones bloquean la misma fila de revisión mientras dura la escritura. Una revisión que ya tiene plano u observaciones rechaza el reemplazo de la imagen para preservar la ubicación de las marcas. La foto se valida, se decodifica y se vuelve a codificar como JPEG. Se guarda en otra tabla dentro de la misma operación de persistencia. El listado indica si hay foto y el navegador descarga sus bytes al abrir el detalle.

| Método | Ruta | Uso |
| --- | --- | --- |
| GET / POST | `/api/revisiones` | Listar revisiones o crear una con código, nombre y obra |
| GET / POST | `/api/revisiones/{codigo}/plano` | Consultar metadatos o cargar una imagen mediante el campo multipart `archivo` |
| GET | `/api/revisiones/{codigo}/plano/contenido` | Recuperar la imagen de esa revisión |
| GET | `/api/revisiones/{codigo}/observaciones` | Consultar las marcas ordenadas por ID |
| POST | La misma ruta | Crear con un JSON que contiene `x`, `y` y `descripcion`, o mediante multipart con las partes `datos` (JSON) y `foto` (JPEG) |
| GET | `/api/revisiones/{codigo}/observaciones/{id}/foto` | Leer el JPEG o recibir 404 si no hay foto |

### Verificación

En `frontend`, ejecutá `npm run lint` y `npm run build`. En `backend`, ejecutá `.\mvnw.cmd test`. Las pruebas de la API utilizan una base H2 en memoria en modo MySQL, independiente de los datos de obra.

Para comprobar el recorrido con tu MySQL, registrá una observación con foto y otra sin foto. Recargá, abrí cada marca y verificá su descripción y ubicación. Al abrir la primera también debe aparecer la foto. Spring Security protege las rutas de la API con sesión HTTP y token CSRF. Las pruebas usan H2 en memoria; la configuración de ejecución usa MySQL.

### Seguimiento de observaciones

Al abrir una marca, el panel permite cambiar su estado (Abierta, En curso o Resuelta), su prioridad (Baja, Media o Alta) y el nombre del responsable. Guardá los cambios antes de cambiar de marca. Los filtros por estado y prioridad se combinan y se aplican al listado y al plano. El formulario de alta se abre al elegir un punto libre.

Al actualizar desde la primera versión, usá la misma base MySQL y reiniciá Spring para que Hibernate agregue las columnas. Las observaciones existentes se muestran como abiertas, con prioridad media y sin responsable. La revisión, la ubicación y la foto se conservan.

El endpoint `PUT /api/revisiones/{codigo}/observaciones/{id}/seguimiento` recibe `estado`, `prioridad`, `responsable` y la `version` del último GET. Spring devuelve la observación actualizada. Una edición basada en una versión anterior devuelve HTTP 409 para que el usuario recargue los datos. La arquitecta selecciona el responsable desde el directorio de cuentas. Las asignaciones anteriores siguen visibles.
