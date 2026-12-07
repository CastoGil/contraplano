import { api } from "../api"

import { useEffect, useEffectEvent, useState, type SubmitEvent } from 'react'

export type RevisionPlano = {
  codigo: string
  nombre: string
  obra: string
  fechaCreacion: string
}

type Props = {
  arquitecta: boolean
  revision: string
  onCambiar: (codigo: string) => void
  deshabilitado?: boolean
}

export default function SelectorRevision({
  revision,
  onCambiar,
  arquitecta,
  deshabilitado = false,
}: Props) {
  const [revisiones, setRevisiones] =
    useState<RevisionPlano[]>([])

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const [creando, setCreando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorAlta, setErrorAlta] = useState('')
  const seleccionarInicial = useEffectEvent((datos: RevisionPlano[]) => {
    const solicitado = new URLSearchParams(window.location.search).get('revision')
    const inicial = datos.find(r => r.codigo === solicitado) ??
      datos.find(r => r.codigo === 'PB-01-R1') ?? datos[0]
    if (inicial) onCambiar(inicial.codigo)
  })

  async function crear(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando || deshabilitado) return
    const campos = new FormData(evento.currentTarget)
    setEnviando(true)
    setErrorAlta('')
    try {
      const respuesta = await api('/api/revisiones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(campos)),
      })
      if (!respuesta.ok) {
        throw new Error(respuesta.status === 409 ? 'Ese código ya existe.' : 'No se pudo crear la revisión.')
      }
      const nueva: RevisionPlano = await respuesta.json()
      setRevisiones(previas => [...previas, nueva])
      setCreando(false)
      onCambiar(nueva.codigo)
    } catch (e) {
      setErrorAlta(e instanceof Error ? e.message : 'Error de conexión')
    } finally {
      setEnviando(false)
    }
  }

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarRevisiones() {
      try {
        const respuesta = await api('/api/revisiones', {
          signal: controlador.signal,
        })

        if (!respuesta.ok) {
          throw new Error('No se pudieron cargar las revisiones')
        }

        const datos: RevisionPlano[] = await respuesta.json()

        if (controlador.signal.aborted) return
        setRevisiones(datos)
        seleccionarInicial(datos)
      } catch (e) {
        if (!controlador.signal.aborted) {
          setError(
            e instanceof Error
              ? e.message
              : 'Error de conexión'
          )
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false)
        }
      }
    }

    void cargarRevisiones()

    return () => controlador.abort()
  }, [])

  const seleccionada = revisiones.find(
    item => item.codigo === revision
  )

  const obras = [...new Set(revisiones.map(r => r.obra))].sort()
  const deObra = revisiones.filter(r => r.obra === seleccionada?.obra)
  const planos = [...new Set(deObra.map(r => r.nombre))].sort()
  const dePlano = deObra.filter(r => r.nombre === seleccionada?.nombre)
  return (
    <section className="selector-revision">
      <div>
        <span className="revision-etiqueta">
          OBRA ACTUAL
        </span>

        <h3>
          {seleccionada?.obra ?? 'Contraplano'}
        </h3>

        <p>{seleccionada?.nombre ?? 'Seleccioná una revisión'}</p>
        {seleccionada && <a className="abrir-visor" href="#planos">Abrir visor <span aria-hidden="true">↗</span></a>}
      </div>

      <div className="revision-control">
        <label>Obra activa<select value={seleccionada?.obra ?? ''} disabled={deshabilitado || enviando || !obras.length}
          onChange={e=>{const r=revisiones.find(r=>r.obra === e.target.value); if(r) onCambiar(r.codigo)}}>
          {obras.map(obra=><option key={obra}>{obra}</option>)}</select></label>
        <label>Plano activo<select value={seleccionada?.nombre ?? ''} disabled={deshabilitado || enviando || !planos.length}
          onChange={e=>{const r=deObra.find(r=>r.nombre === e.target.value); if(r) onCambiar(r.codigo)}}>
          {planos.map(plano=><option key={plano}>{plano}</option>)}</select></label>
        <label htmlFor="revision-activa">
          Revisión activa
        </label>

        <select
          id="revision-activa"
          value={revision}
          disabled={
            enviando || cargando ||
            Boolean(error) ||
            revisiones.length === 0 ||
            deshabilitado
          }
          onChange={e => onCambiar(e.target.value)}
        >
          {cargando && (
            <option value={revision}>
              Cargando revisiones...
            </option>
          )}

          {!cargando && !seleccionada && (
            <option value={revision} disabled>
              Seleccionar revisión
            </option>
          )}

          {dePlano.map(item => (
            <option
              key={item.codigo}
              value={item.codigo}
            >
              {item.codigo} - {item.nombre}
            </option>
          ))}
        </select>

        {arquitecta && <button type="button" disabled={cargando || !!error || enviando || deshabilitado}
          aria-expanded={creando} onClick={() => { setCreando(!creando); setErrorAlta('') }}>
          {creando ? 'Cancelar alta' : 'Nueva revisión'}
        </button>}
        {creando && (
          <form onSubmit={crear}>
            <label>Código<input name="codigo" required maxLength={40} pattern="[A-Z0-9\x2D]+" placeholder="PB-01-R3" /></label>
            <label>Nombre del plano<input name="nombre" required maxLength={120} placeholder="Planta baja" /></label>
            <label>Obra<input name="obra" required maxLength={120} defaultValue={seleccionada?.obra ?? ''} /></label>
            <button disabled={enviando || deshabilitado}>{enviando ? 'Creando…' : 'Crear revisión'}</button>
            {errorAlta && <p role="alert">{errorAlta}</p>}
          </form>
        )}
        {error && <p role="alert">{error}</p>}

        {!cargando && !error && revisiones.length === 0 && (
          <p>No hay revisiones registradas.</p>
        )}
      </div>
    </section>
  )
}
