import { useEffect, useState, type SubmitEvent } from 'react'
import App from './App'
import { api, leerSesion, type Sesion } from './api'

export default function Acceso() {
  const [sesion, setSesion] = useState<Sesion | null>(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    let activo = true
    async function consultar() {
      try { const nueva = await leerSesion(); if (activo) setSesion(nueva) }
      catch { if (activo) setError('No se pudo conectar con Contraplano. Recargá para reintentar.') }
    }
    void consultar()
    window.addEventListener('sesion-vencida', consultar)
    return () => { activo = false; window.removeEventListener('sesion-vencida', consultar) }
  }, [])

  async function entrar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setOcupado(true)
    setError('')
    try {
      await leerSesion()
      const body = new URLSearchParams({username: String(form.get('usuario')), password: String(form.get('clave'))})
      const r = await api('/api/login', { method: 'POST', body })
      if (!r.ok) throw new Error(r.status === 401 ? 'Usuario o contraseña incorrectos.' : 'No se pudo iniciar sesión.')
      setSesion(await leerSesion())
    } catch (e) { setError(e instanceof Error ? e.message : 'Error de conexión.') }
    finally { setOcupado(false) }
  }

  async function salir() {
    setOcupado(true)
    try {
      const r = await api('/api/logout', {method:'POST'})
      if (!r.ok) throw new Error()
      window.location.reload()
    } catch { setError('No se pudo cerrar la sesión. Reintentá.'); setOcupado(false) }
  }
  if (sesion?.usuario) return <>
    <div className="barra-equipo"><strong>{sesion.usuario}</strong> · {sesion.arquitecta ? 'Arquitecta' : 'Encargado'}
      <button disabled={ocupado} onClick={salir}>Cerrar sesión</button>{error && <span role="alert">{error}</span>}
    </div><App sesion={sesion}/></>
  return <main className="acceso"><p>Contraplano</p><h1>Acceso a obra</h1>
    <form onSubmit={entrar}>
      <label>Usuario<input name="usuario" autoComplete="username" required /></label>
      <label>Contraseña<input name="clave" type="password" autoComplete="current-password" required /></label>
      <button className="guardar" disabled={!sesion || ocupado}>Entrar</button>
      {error && <p role="alert">{error}</p>}
    </form></main>
}
