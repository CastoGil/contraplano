export type Sesion = { usuario: string | null; arquitecta: boolean; equipo: string[]; csrf: string }
let token = ''

export async function leerSesion(): Promise<Sesion> {
  const r = await fetch('/api/sesion', { cache: 'no-store' })
  if (!r.ok) throw new Error('No se pudo consultar la sesión')
  const sesion: Sesion = await r.json()
  token = sesion.csrf
  return sesion
}

export async function api(url: string, opciones: RequestInit = {}) {
  const headers = new Headers(opciones.headers)
  if (opciones.method && opciones.method !== 'GET') headers.set('X-CSRF-TOKEN', token)
  const r = await fetch(url, { ...opciones, headers })
  if (r.status === 401 && url !== '/api/login') window.dispatchEvent(new Event('sesion-vencida'))
  return r
}
