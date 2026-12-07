export type Integrante = { usuario: string; nombre: string; rol: 'ARQUITECTA' | 'ENCARGADO' }
export type Sesion = { usuario: string | null; arquitecta: boolean; administra: boolean; pendiente: boolean; equipo: string[]; integrantes: Integrante[]; csrf: string }
let token = ''

export async function leerSesion(): Promise<Sesion> {
  const consultar = () => fetch('/api/sesion', { cache: 'no-store' })
  let r = await consultar()
  // Una sesión revocada se invalida en el primer pedido. Recuperá el token anónimo.
  if (r.status === 401) r = await consultar()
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
