# Plano interactivo de Contraplano

Desde esta carpeta, `npm ci` instala las dependencias y `npm run dev` inicia Vite. La aplicación espera que Spring esté disponible en el puerto 8080.

El componente `src/App.tsx` carga las observaciones de la revisión, guarda el borrador y pasa las marcas al visor. El visor usa la imagen de esa revisión; el SVG de práctica permite consultar marcas anteriores a la carga de planos. Las instrucciones de MySQL, la API y las pruebas están en el [README del proyecto](../README.md).
