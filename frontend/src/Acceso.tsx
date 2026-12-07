import { useEffect, useState, type SubmitEvent } from 'react'
import App from './App'
import Equipo from './components/Equipo'
import { api, leerSesion, type Sesion } from './api'

import './workspace.css'

type Vista = 'inicio' | 'planos' | 'equipo'

function vistaActual(): Vista {
  const hash = window.location.hash
  if (hash === '#equipo') return 'equipo'
  if (hash === '#planos' || (!hash && new URLSearchParams(location.search).has('revision'))) return 'planos'
  return 'inicio'
}

function Marca() {
  return <span className="marca-app"><i aria-hidden="true" />Contraplano</span>
}

export default function Acceso() {
  const [sesion, setSesion] = useState<Sesion | null>(null)
  const [destino, setDestino] = useState(vistaActual)
  const vista = destino === 'equipo' && !sesion?.administra ? 'inicio' : destino
  useEffect(() => {
    function navegar() {
      setDestino(vistaActual())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navegar)
    return () => window.removeEventListener('hashchange', navegar)
  }, [])
  useEffect(() => {
    const titulo = sesion?.usuario ? {inicio: 'Inicio', planos: 'Planos', equipo: 'Equipo'}[vista] : 'Acceso'
    document.title = titulo + ' · Contraplano'
  }, [vista, sesion?.usuario])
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
  if (sesion?.usuario) return <div className="shell">
    <aside className="navegacion">
      <a href="#inicio" className="marca-link" aria-label="Contraplano, inicio"><Marca /></a>
      <nav aria-label="Navegación principal">
        <a href="#inicio" aria-current={vista === 'inicio' ? 'page' : undefined}>Inicio</a>
        <a href="#planos" aria-current={vista === 'planos' ? 'page' : undefined}>Planos</a>
        {sesion.administra && <a href="#equipo" aria-current={vista === 'equipo' ? 'page' : undefined}>Equipo</a>}
      </nav>
      <div className="cuenta"><strong>{sesion.usuario}</strong><small>{sesion.administra ? 'Administración' : sesion.arquitecta ? 'Arquitecta' : 'Encargado de obra'}</small>
        <button disabled={ocupado} onClick={salir}>Cerrar sesión</button>{error && <p role="alert">{error}</p>}
      </div>
    </aside>
    <div className="contenido">
      <div hidden={vista === 'equipo'}><App sesion={sesion} planos={vista === 'planos'} /></div>
      {vista === 'equipo' && <main><header className="cabecera"><h1>Equipo</h1><p>Administrá las cuentas de acceso al proyecto.</p></header>
        <div className="equipo-grid"><section className="directorio"><h2>Integrantes <small>{sesion.equipo.length}</small></h2>
          <ul>{sesion.equipo.map(nombre => <li key={nombre}><span aria-hidden="true">{nombre.slice(0, 1).toUpperCase()}</span>{nombre}{nombre === sesion.usuario && <small>Vos</small>}</li>)}</ul>
        </section><Equipo sesion={sesion} actualizar={async()=>setSesion(await leerSesion())}/></div>
      </main>}
    </div></div>
  if (!sesion) return <main className="acceso"><p>Contraplano</p><p role="status">{error || "Cargando acceso…"}</p></main>
  return <main className="entrada"><div className="portada"><Marca /><div className="dibujo" aria-hidden="true" /></div><section className="form-acceso"><h1>{sesion?.pendiente ? 'Configurar proyecto' : 'Ingresar a la obra'}</h1>
    {!sesion.pendiente && <p>Usá la cuenta que te asignó la persona responsable del proyecto.</p>}
    {sesion?.pendiente && <p>Creá tu cuenta de responsable. El código de activación aparece en la terminal del backend.</p>}
    <form key={String(sesion?.pendiente)} onSubmit={entrar}>
      {sesion?.pendiente && <label>Código de activación<input name="codigo" required autoComplete="off" /></label>}
      <label>Usuario<input name="usuario" autoComplete="username" required pattern={sesion?.pendiente ? '[a-zA-Z0-9._\\x2D]{2,60}' : undefined} /></label>
      <label>Contraseña<input name="clave" type="password" autoComplete={sesion?.pendiente ? "new-password" : "current-password"} minLength={sesion?.pendiente ? 12 : undefined} required /></label>
      {sesion?.pendiente && <><label>Confirmar contraseña<input name="confirmacion" type="password" autoComplete="new-password" required /></label><small>Elegí al menos 12 caracteres y hasta 72 bytes.</small></>}
      <button className="guardar" disabled={!sesion || ocupado}>{sesion?.pendiente ? 'Crear proyecto y entrar' : 'Entrar'}</button>
      {error && <p role="alert">{error}</p>}
    </form></section></main>
}
