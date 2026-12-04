# Iglesia Soldados de Jesucristo — Frontend

Página pública y panel administrativo en React + Vite.

## Iniciar

```sh
npm install
npm run dev
```

La página pública está en `/` y el acceso del equipo en `/admin`. El panel usa la API Laravel a través del proxy de Vite configurado en `vite.config.js`.

El frontend se sirve localmente con Vite y no forma parte del Compose del backend. Para el modo de desarrollo integrado, inicia la API y MySQL desde el repositorio `back` siguiendo su [README](../back/README.md). Luego ejecuta los comandos anteriores. Vite envía `/api` y `/sanctum` a `http://127.0.0.1:8000`, conservando el mismo origen en el navegador. Copia `.env.example` a `.env` si necesitas cambiar esos valores.

Configura `VITE_API_URL` con `/api` para desarrollo local. Si el sitio estático se aloja en otro dominio, define la URL pública de la API al compilar y permite el origen del sitio en `FRONTEND_URL` del backend. El proveedor de hosting y el dominio siguen pendientes de decisión.

## Módulos actuales

- Página pública existente de la iglesia.
- Inicio de sesión para el equipo autorizado.
- Directorio de integrantes, búsqueda, filtro y perfiles con datos de contacto, bautismo, discipulado, ministerio, cargo y diplomas.
- Resumen de integrantes y primera versión de orden del culto.
- Ministerios y configuración están identificados como módulos para una siguiente etapa.
