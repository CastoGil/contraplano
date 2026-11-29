# Contraplano

Contraplano es una aplicación web en desarrollo para encargados de obra y profesionales que necesitan registrar observaciones sobre planos.

## El problema

Cuando un encargado envía por chat la foto de una abertura desplazada, la arquitecta necesita saber dónde está esa abertura y qué versión del plano estaba usando la cuadrilla. Si después se publica una revisión, reconstruir ese contexto puede llevar tiempo.

## Objetivo de la primera versión

El encargado podrá marcar un punto del plano, describir lo que encontró y adjuntar una foto. La arquitecta podrá abrir esa observación y verla en su ubicación original, sobre la misma revisión del plano que consultó el encargado.

## Probar Contraplano

La demo usa la revisión `PB-01-R1`. Hacé clic en la planta, describí el problema y registrá la observación. Podés adjuntar un JPEG de hasta 3 MiB y 16 megapíxeles. Al recargar, el plano recupera las marcas desde la API. Cada número y cada descripción de la lista abren el detalle y resaltan el punto correspondiente. Con teclado, activá el plano y ajustá los porcentajes con las flechas.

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

Abrí la dirección que imprime Vite y dejá ambas terminales en ejecución. El proxy de desarrollo reenvía las solicitudes `/api` a Spring. En una instalación nueva la lista inicial está vacía.

### Cómo funciona

React guarda la ubicación como dos proporciones entre 0 y 1. Spring asigna el ID y la revisión al insertar. La foto se valida, se decodifica y se vuelve a codificar como JPEG. Se guarda en otra tabla dentro de la misma operación de persistencia. El listado indica si hay foto y el navegador descarga sus bytes al abrir el detalle.

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/api/revisiones/PB-01-R1/observaciones` | Consultar las marcas ordenadas por ID |
| POST | La misma ruta | Crear con un JSON que contiene `x`, `y` y `descripcion`, o mediante multipart con las partes `datos` (JSON) y `foto` (JPEG) |
| GET | `/api/revisiones/PB-01-R1/observaciones/{id}/foto` | Leer el JPEG o recibir 404 si no hay foto |

### Verificación

En `frontend`, ejecutá `npm run lint` y `npm run build`. En `backend`, ejecutá `.\mvnw.cmd test`. Las pruebas de la API utilizan una base H2 en memoria en modo MySQL, independiente de los datos de obra.

Para comprobar el recorrido con tu MySQL, registrá una observación con foto y otra sin foto. Recargá, abrí cada marca y verificá su descripción y ubicación. Al abrir la primera también debe aparecer la foto. Esta versión está pensada para ejecución local y trabaja con una revisión fija. La API carece de autenticación.

### Seguimiento de observaciones

Al abrir una marca, el panel permite cambiar su estado (Abierta, En curso o Resuelta), su prioridad (Baja, Media o Alta) y el nombre del responsable. Guardá los cambios antes de cambiar de marca. Los filtros por estado y prioridad se combinan y se aplican al listado y al plano. El formulario de alta se abre al elegir un punto libre.

Al actualizar desde la primera versión, usá la misma base MySQL y reiniciá Spring para que Hibernate agregue las columnas. Las observaciones existentes se muestran como abiertas, con prioridad media y sin responsable. La revisión, la ubicación y la foto se conservan.

El endpoint `PUT /api/revisiones/PB-01-R1/observaciones/{id}/seguimiento` recibe `estado`, `prioridad`, `responsable` y la `version` del último GET. Spring devuelve la observación actualizada. Una edición basada en una versión anterior devuelve HTTP 409 para que el usuario recargue los datos. El responsable es un nombre de texto libre.
