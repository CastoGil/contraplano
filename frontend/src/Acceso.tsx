import { useEffect, useState, type SubmitEvent } from 'react'
import App from './App'
import Equipo from './components/Equipo'
import { api, leerSesion, type Sesion } from './api'

export default function Acceso() {
  const [sesion, setSesion] = useState<Sesion | null>(null)
  const [equipoAbierto, setEquipoAbierto] = useState(false)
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
      const inicial = await leerSesion()
      if (sesion?.pendiente) {
        if (!inicial.pendiente) { setSesion(inicial); throw new Error('El proyecto ya está configurado. Iniciá sesión.') }
        const clave = String(form.get('clave'))
        if (clave !== form.get('confirmacion')) throw new Error('Las contraseñas no coinciden.')
        const alta = await api('/api/activacion', {method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({usuario:form.get('usuario'), clave, codigo:String(form.get('codigo')).trim()})})
        if (!alta.ok) throw new Error(alta.status === 403 ? 'Verificá el código de activación.' : 'No se pudo crear la cuenta. Revisá el usuario y la contraseña.')
        setSesion(await leerSesion())
      }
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
      {sesion.administra && <button aria-expanded={equipoAbierto} onClick={()=>setEquipoAbierto(!equipoAbierto)}>Administrar equipo</button>}
      <button disabled={ocupado} onClick={salir}>Cerrar sesión</button>{error && <span role="alert">{error}</span>}
    </div>{sesion.administra && equipoAbierto && <Equipo sesion={sesion} actualizar={async()=>setSesion(await leerSesion())}/>}<App sesion={sesion}/></>
  if (!sesion) return <main className="acceso"><p>Contraplano</p><p role="status">{error || "Cargando acceso…"}</p></main>
  return <main className="acceso"><p>Contraplano</p><h1>{sesion?.pendiente ? 'Configurar proyecto' : 'Acceso a obra'}</h1>
    {sesion?.pendiente && <p>Creá tu cuenta de responsable. El código de activación aparece en la terminal del backend.</p>}
    <form key={String(sesion?.pendiente)} onSubmit={entrar}>
      {sesion?.pendiente && <label>Código de activación<input name="codigo" required autoComplete="off" /></label>}
      <label>Usuario<input name="usuario" autoComplete="username" required pattern={sesion?.pendiente ? '[a-zA-Z0-9._\\x2D]{2,60}' : undefined} /></label>
      <label>Contraseña<input name="clave" type="password" autoComplete={sesion?.pendiente ? "new-password" : "current-password"} minLength={sesion?.pendiente ? 12 : undefined} required /></label>
      {sesion?.pendiente && <><label>Confirmar contraseña<input name="confirmacion" type="password" autoComplete="new-password" required /></label><small>Elegí al menos 12 caracteres y hasta 72 bytes.</small></>}
      <button className="guardar" disabled={!sesion || ocupado}>{sesion?.pendiente ? 'Crear proyecto y entrar' : 'Entrar'}</button>
      {error && <p role="alert">{error}</p>}
    </form></main>
}
