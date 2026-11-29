
import { useEffect, useState } from 'react'

export type RevisionPlano = {
  codigo: string
  nombre: string
  obra: string
  fechaCreacion: string
}

type Props = {
  revision: string
  onCambiar: (codigo: string) => void
  deshabilitado?: boolean
}

export default function SelectorRevision({
  revision,
  onCambiar,
  deshabilitado = false,
}: Props) {
  const [revisiones, setRevisiones] =
    useState<RevisionPlano[]>([])

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarRevisiones() {
      try {
        const respuesta = await fetch('/api/revisiones', {
          signal: controlador.signal,
        })

        if (!respuesta.ok) {
          throw new Error('No se pudieron cargar las revisiones')
        }

        const datos: RevisionPlano[] = await respuesta.json()

        setRevisiones(datos)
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

  return (
    <section className="selector-revision">
      <div>
        <span className="revision-etiqueta">
          OBRA ACTUAL
        </span>

        <h3>
          {seleccionada?.obra ?? 'Contraplano'}
        </h3>

        <p>Gestión de planos y revisiones</p>
      </div>

      <div className="revision-control">
        <label htmlFor="revision-activa">
          Revisión activa
        </label>

        <select
          id="revision-activa"
          value={revision}
          disabled={
            cargando ||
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

          {revisiones.map(item => (
            <option
              key={item.codigo}
              value={item.codigo}
            >
              {item.codigo} - {item.nombre}
            </option>
          ))}
        </select>

        {error && <p role="alert">{error}</p>}

        {!cargando && !error && revisiones.length === 0 && (
          <p>No hay revisiones registradas.</p>
        )}
      </div>
    </section>
  )
}
