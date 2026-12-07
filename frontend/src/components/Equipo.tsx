import { useState, type SubmitEvent } from 'react'
import { api, type Integrante, type Sesion } from '../api'

export default function Equipo({ sesion, actualizar }: { sesion: Sesion; actualizar: () => Promise<void> }) {
  const [modo, setModo] = useState<'alta' | 'clave'>('alta')
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const integrantes = sesion.equipo.filter(u => u !== sesion.usuario)

  const [accion, setAccion] = useState<'editar' | 'retirar' | null>(null)
  const [persona, setPersona] = useState<Integrante | null>(null)

  function seleccionar(integrante: Integrante, tarea: 'editar' | 'retirar') {
    setPersona(integrante)
    setAccion(tarea)
    setMensaje('')
  }

  async function modificar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!persona || !accion || ocupado) return
    const retirar = accion === 'retirar'
    const datos = new FormData(e.currentTarget)
    setOcupado(true)
    setMensaje('')
    try {
      const r = await api('/api/equipo/' + encodeURIComponent(persona.usuario), retirar
        ? { method: 'DELETE' }
        : { method: 'PUT', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ nombre: datos.get('nombre'), rol: datos.get('rol') }) })
      if (!r.ok) throw new Error('No se pudo actualizar el integrante. Revisá los datos y tu sesión.')
      setAccion(null)
      await actualizar()
      setMensaje(retirar ? persona.usuario + ' ya no tiene acceso al proyecto.' : 'Datos del integrante actualizados.')
    } catch (e) { setMensaje(e instanceof Error ? e.message : 'Error de conexión.') }
    finally { setOcupado(false) }
  }

  async function guardar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const formulario = e.currentTarget
    const datos = new FormData(formulario)
    const clave = String(datos.get('clave'))
    if (clave !== datos.get('confirmacion')) { setMensaje('Las contraseñas no coinciden.'); return }
    if (new TextEncoder().encode(clave).length > 72) { setMensaje('La contraseña supera los 72 bytes.'); return }
    const usuario = String(datos.get('usuario'))
    const alta = modo === 'alta'
    setOcupado(true)
    setMensaje('')
    try {
      const r = await api(alta ? '/api/equipo' : '/api/equipo/'+encodeURIComponent(usuario)+'/clave', {
        method: alta ? 'POST' : 'PUT', headers: {'Content-Type':'application/json'},
        body: JSON.stringify(alta ? { usuario, clave, rol: datos.get('rol') } : {clave})
      })
      if (!r.ok) throw new Error(r.status === 409 ? 'Ese usuario ya existe.' : 'No se pudo guardar. Revisá los datos y tu sesión.')
      formulario.reset()
      setMensaje(alta ? 'Cuenta creada. Ya podés asignarle observaciones.' : 'Contraseña actualizada. El integrante deberá volver a entrar.')
      await actualizar()
    } catch (e) { setMensaje(e instanceof Error ? e.message : 'Error de conexión.') }
    finally { setOcupado(false) }
  }
  return <div className="equipo-grid">
    <section className="directorio"><h2>Integrantes <small>{sesion.equipo.length}</small></h2>
      <ul>{sesion.integrantes.map(i => <li key={i.usuario} className="fila-integrante">
        <div><strong>{i.nombre}</strong>{i.usuario === sesion.usuario && <small> · Vos</small>}
          <small className="identificacion">{i.usuario} · {i.rol === 'ARQUITECTA' ? 'Arquitecta' : 'Encargado de obra'}</small>
        </div>
        {i.usuario !== sesion.usuario && <div className="acciones-cuenta">
          <button disabled={ocupado} aria-label={'Editar a ' + i.usuario} onClick={() => seleccionar(i, 'editar')}>Editar</button>
          <button disabled={ocupado} aria-label={'Quitar a ' + i.usuario} onClick={() => seleccionar(i, 'retirar')}>Quitar</button>
        </div>}
      </li>)}</ul>
    </section>
    <section className="gestion-equipo">
    {accion && persona ? <form key={accion + persona.usuario} onSubmit={modificar}>
      <h2>{accion === 'editar' ? 'Editar integrante' : 'Quitar integrante'}</h2>
      {accion === 'editar' ? <>
        <p>Usuario de acceso · <strong>{persona.usuario}</strong></p>
        <label>Nombre visible<input name="nombre" required maxLength={100} defaultValue={persona.nombre} /></label>
        <label>Rol<select name="rol" defaultValue={persona.rol}><option value="ENCARGADO">Encargado de obra</option><option value="ARQUITECTA">Arquitecta</option></select></label>
      </> : <p><strong>{persona.usuario}</strong> perderá el acceso a la obra. Sus observaciones, comentarios y asignaciones quedarán en el historial.</p>}
      <button className="guardar" disabled={ocupado}>{accion === 'editar' ? 'Guardar cambios' : 'Confirmar baja'}</button>
      <button className="secundario" type="button" disabled={ocupado} onClick={() => {setAccion(null); setMensaje('')}}>Cancelar</button>
    </form> : <><h2>Administrar equipo</h2>
    <label>Acción<select value={modo} disabled={ocupado} onChange={e=>{setModo(e.target.value === 'clave' ? 'clave' : 'alta');setMensaje('')}}>
      <option value="alta">Crear usuario</option><option value="clave" disabled={!integrantes.length}>Cambiar contraseña de un integrante</option>
    </select></label>
    <form key={modo} onSubmit={guardar}>
      {modo === 'alta' ? <>
        <label>Nombre de usuario<input name="usuario" autoComplete="off" required pattern="[a-zA-Z0-9._\x2D]{2,60}" title="Entre 2 y 60 letras sin acentos, números, puntos, guiones o guiones bajos" /></label>
        <label>Rol<select name="rol" defaultValue="ENCARGADO"><option value="ENCARGADO">Encargado de obra</option><option value="ARQUITECTA">Arquitecta</option></select></label>
      </> : <label>Integrante<select name="usuario">{integrantes.map(u=><option key={u}>{u}</option>)}</select></label>}
      <label>Contraseña asignada<input name="clave" autoComplete="new-password" type="password" required minLength={12} /></label>
      <label>Confirmar contraseña<input name="confirmacion" autoComplete="new-password" type="password" required /></label>
      <small>Al menos 12 caracteres y hasta 72 bytes.</small>
      <button className="guardar" disabled={ocupado}>{modo === 'alta' ? 'Crear usuario' : 'Guardar contraseña'}</button>
    </form></>}<p role="status">{mensaje}</p>
  </section></div>
}
