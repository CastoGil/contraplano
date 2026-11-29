import { useEffect, useState, type MouseEvent, type SubmitEvent } from "react";
import "./App.css";
import Dashboard from "./components/Dashboard";
type Punto = {
  x: number;
  y: number;
};

const estados = {
  ABIERTA: "Abierta",
  EN_CURSO: "En curso",
  RESUELTA: "Resuelta",
} as const;
const prioridades = { BAJA: "Baja", MEDIA: "Media", ALTA: "Alta" } as const;

type Observacion = Punto & {
  estado: keyof typeof estados;
  prioridad: keyof typeof prioridades;
  responsable: string | null;
  version: number;
  id: number;
  tieneFoto: boolean;
  revision: string;
  descripcion: string;
};

const REVISION = "PB-01-R1";
const RUTA = `/api/revisiones/${REVISION}/observaciones`;

function App() {
  const [punto, setPunto] = useState<Punto | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [observaciones, setObservaciones] = useState<Observacion[]>([]);

  const [carga, setCarga] = useState<"pendiente" | "lista" | "error">(
    "pendiente",
  );
  const [intento, setIntento] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [seleccion, setSeleccion] = useState<Observacion | null>(null);

  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroPrioridad, setFiltroPrioridad] = useState("");
  const [aviso, setAviso] = useState("");
  const [errorEdicion, setErrorEdicion] = useState("");
  const visibles = observaciones.filter(
    (o) =>
      (!filtroEstado || o.estado === filtroEstado) &&
      (!filtroPrioridad || o.prioridad === filtroPrioridad),
  );

  function abrir(observacion: Observacion) {
    setSeleccion(observacion);
    setErrorEdicion("");
    setAviso("");
  }

  async function actualizar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!seleccion || guardando) return;
    const campos = new FormData(evento.currentTarget);
    setGuardando(true);
    setErrorEdicion("");
    setAviso("");
    try {
      const respuesta = await fetch(`${RUTA}/${seleccion.id}/seguimiento`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(campos),
          version: seleccion.version,
        }),
      });
      if (respuesta.status === 409) {
        setErrorEdicion(
          "La observación cambió en otra sesión. Recargá la página para ver la última versión.",
        );
        return;
      }
      if (!respuesta.ok) throw new Error("Actualización fallida");
      const actualizada: Observacion = await respuesta.json();
      setObservaciones((previas) =>
        previas.map((o) => (o.id === actualizada.id ? actualizada : o)),
      );
      const coincide =
        (!filtroEstado || actualizada.estado === filtroEstado) &&
        (!filtroPrioridad || actualizada.prioridad === filtroPrioridad);
      setSeleccion(coincide ? actualizada : null);
      setAviso(
        coincide
          ? "Cambios guardados."
          : "Cambios guardados. La observación quedó fuera del filtro.",
      );
    } catch {
      setErrorEdicion(
        "No se pudo confirmar la actualización. Revisá la conexión.",
      );
    } finally {
      setGuardando(false);
    }
  }

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      try {
        const respuesta = await fetch(RUTA, {
          signal: controlador.signal,
          cache: "no-store",
        });
        if (!respuesta.ok) throw new Error("Consulta fallida");
        const datos: Observacion[] = await respuesta.json();
        if (!controlador.signal.aborted) {
          setObservaciones(datos);
          setCarga("lista");
        }
      } catch {
        if (!controlador.signal.aborted) setCarga("error");
      }
    }

    void cargar();
    return () => controlador.abort();
  }, [intento]);

  function seleccionarPunto(evento: MouseEvent<HTMLButtonElement>) {
    setSeleccion(null);
    setAviso("");
    const plano = evento.currentTarget.getBoundingClientRect();

    // El teclado permite empezar desde el centro y ajustar los porcentajes.
    if (evento.detail === 0) {
      setPunto({ x: 0.5, y: 0.5 });
      return;
    }

    setPunto({
      x: (evento.clientX - plano.left) / plano.width,
      y: (evento.clientY - plano.top) / plano.height,
    });
  }

  async function registrarObservacion(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const texto = descripcion.trim();
    if (!punto || !texto || guardando || carga !== "lista") return;

    if (foto && foto.size > 3 * 1024 * 1024) {
      setErrorGuardado("Elegí un JPEG de hasta 3 MB.");
      return;
    }
    setErrorGuardado("");
    setGuardando(true);
    try {
      const datos = JSON.stringify({ ...punto, descripcion: texto });
      let cuerpo: BodyInit = datos;
      if (foto) {
        const partes = new FormData();
        partes.append("datos", new Blob([datos], { type: "application/json" }));
        partes.append("foto", foto);
        cuerpo = partes;
      }
      const respuesta = await fetch(RUTA, {
        method: "POST",
        headers: foto ? undefined : { "Content-Type": "application/json" },
        body: cuerpo,
      });
      if (foto && [400, 413].includes(respuesta.status)) {
        setErrorGuardado(
          "Revisá la foto. Se admite un JPEG de hasta 3 MB y 16 megapíxeles.",
        );
        return;
      }
      if (!respuesta.ok) throw new Error("Registro fallido");
      const nueva: Observacion = await respuesta.json();
      setObservaciones((anteriores) => [...anteriores, nueva]);
      setDescripcion("");
      setPunto(null);
      setFoto(null);
      formulario.reset();
      setFiltroEstado("");
      setFiltroPrioridad("");
      abrir(nueva);
      setAviso("Observación registrada.");
    } catch {
      setErrorGuardado(
        "No se pudo confirmar el guardado. Conservamos tu borrador.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main>
      <header>
        <div className="identidad">Contraplano</div>
        <div className="titulo">
          <div>
            <p className="referencia">Obra de práctica</p>
            <h1>Planta baja</h1>
          </div>
          <span className="revision">Revisión {REVISION}</span>
        </div>
      </header>

      {carga === "lista" && <Dashboard observaciones={observaciones} />}

      <div className="espacio-trabajo">
        <section className="zona-plano" aria-label="Plano interactivo">
          <div className="barra-filtros">
            <label>
              Filtrar por estado
              <select
                disabled={guardando}
                value={filtroEstado}
                onChange={(e) => {
                  setFiltroEstado(e.target.value);
                  setSeleccion(null);
                  setAviso("");
                }}
              >
                <option value="">Todos los estados</option>
                {Object.entries(estados).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Filtrar por prioridad
              <select
                disabled={guardando}
                value={filtroPrioridad}
                onChange={(e) => {
                  setFiltroPrioridad(e.target.value);
                  setSeleccion(null);
                  setAviso("");
                }}
              >
                <option value="">Todas las prioridades</option>
                {Object.entries(prioridades).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="contenedor-plano">
            <button
              className="plano"
              disabled={guardando}
              type="button"
              onClick={seleccionarPunto}
              aria-label="Seleccionar ubicación en planta baja"
              aria-describedby="ayuda-plano"
            >
              <img src="/planta-baja.svg" alt="" draggable={false} />
            </button>
            {visibles.map((observacion) => (
              <button
                type="button"
                aria-label={`Abrir observación ${observacion.id}`}
                aria-pressed={seleccion?.id === observacion.id}
                disabled={guardando}
                onClick={() => abrir(observacion)}
                key={observacion.id}
                className={`marca ${observacion.estado}`}
                style={{
                  left: `${observacion.x * 100}%`,
                  top: `${observacion.y * 100}%`,
                }}
              >
                {observacion.id}
              </button>
            ))}

            {punto && !seleccion && (
              <span
                className="marca borrador"
                style={{ left: `${punto.x * 100}%`, top: `${punto.y * 100}%` }}
              >
                +
              </span>
            )}
          </div>
          <p id="ayuda-plano">
            Seleccioná una marca para ver su detalle o un punto libre para
            registrar una observación.
          </p>
          <div className="listado">
            <h2>
              Observaciones
              {carga === "lista" &&
                ` (${visibles.length} de ${observaciones.length})`}
            </h2>
            {carga === "pendiente" ? (
              <p role="status">Cargando observaciones…</p>
            ) : carga === "error" ? (
              <>
                <p role="alert">
                  No se pudieron cargar las observaciones de esta revisión.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCarga("pendiente");
                    setIntento((anterior) => anterior + 1);
                  }}
                >
                  Reintentar carga
                </button>
              </>
            ) : visibles.length === 0 ? (
              <p>
                {observaciones.length
                  ? "Ninguna observación coincide con estos filtros."
                  : "Todavía no hay observaciones en esta revisión."}
              </p>
            ) : (
              <ol>
                {visibles.map((observacion) => (
                  <li key={observacion.id} value={observacion.id}>
                    <button
                      type="button"
                      className="abrir"
                      disabled={guardando}
                      onClick={() => abrir(observacion)}
                    >
                      {observacion.descripcion}
                    </button>
                    <small>
                      {estados[observacion.estado]} · Prioridad{" "}
                      {prioridades[observacion.prioridad]} ·{" "}
                      {observacion.responsable || "Sin asignar"}
                    </small>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
        <aside className="panel" aria-label="Panel de observaciones">
          <p role="status" className="aviso">
            {aviso}
          </p>
          {seleccion && (
            <article className="detalle">
              <p className="referencia">{seleccion.revision}</p>
              <h2>Observación {seleccion.id}</h2>
              <p>{seleccion.descripcion}</p>
              <small>
                Horizontal {Math.round(seleccion.x * 100)} % · Vertical{" "}
                {Math.round(seleccion.y * 100)} %
              </small>
              {seleccion.tieneFoto && (
                <img
                  src={`${RUTA}/${seleccion.id}/foto`}
                  alt={`Foto de obra de la observación ${seleccion.id}`}
                />
              )}
              <form
                key={`${seleccion.id}-${seleccion.version}`}
                onSubmit={actualizar}
              >
                <div>
                  <label htmlFor="editar-estado">Estado</label>
                  <select
                    id="editar-estado"
                    name="estado"
                    defaultValue={seleccion.estado}
                    disabled={guardando}
                  >
                    {Object.entries(estados).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="editar-prioridad">Prioridad</label>
                  <select
                    id="editar-prioridad"
                    name="prioridad"
                    defaultValue={seleccion.prioridad}
                    disabled={guardando}
                  >
                    {Object.entries(prioridades).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <label>
                  Responsable
                  <input
                    name="responsable"
                    maxLength={80}
                    placeholder="Sin asignar"
                    defaultValue={seleccion.responsable ?? ""}
                    disabled={guardando}
                  />
                </label>
                <button className="guardar" disabled={guardando}>
                  {guardando ? "Guardando…" : "Guardar cambios"}
                </button>
                {errorEdicion && <p role="alert">{errorEdicion}</p>}
              </form>
              <button
                className="secundario"
                disabled={guardando}
                onClick={() => setSeleccion(null)}
              >
                Cerrar detalle
              </button>
            </article>
          )}
          <div hidden={!!seleccion}>
            <h2>Nueva observación</h2>
            {!punto && <p>Elegí su ubicación en el plano.</p>}
            <form hidden={!punto} onSubmit={registrarObservacion}>
              {punto && (
                <fieldset disabled={guardando}>
                  <legend>Ubicación en el plano</legend>
                  {(["x", "y"] as const).map((eje) => (
                    <label key={eje}>
                      {eje === "x" ? "Horizontal" : "Vertical"} ·{" "}
                      {Math.round(punto[eje] * 100)} %
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={Math.round(punto[eje] * 100)}
                        onChange={(evento) =>
                          setPunto({
                            ...punto,
                            [eje]: Number(evento.target.value) / 100,
                          })
                        }
                      />
                    </label>
                  ))}
                </fieldset>
              )}

              <label htmlFor="descripcion">¿Qué encontraste?</label>
              <textarea
                id="descripcion"
                disabled={guardando}
                rows={3}
                maxLength={300}
                placeholder="Ej. Verificar la ubicación de la abertura."
                value={descripcion}
                onChange={(evento) => setDescripcion(evento.target.value)}
              />

              <label htmlFor="foto">Foto de obra (opcional)</label>
              <input
                id="foto"
                type="file"
                accept="image/jpeg,.jpg,.jpeg"
                disabled={guardando}
                aria-describedby="ayuda-foto"
                onChange={(evento) => setFoto(evento.target.files?.[0] ?? null)}
              />
              <small id="ayuda-foto">
                JPEG de hasta 3 MB y 16 megapíxeles.
              </small>

              <button
                className="guardar"
                disabled={
                  carga !== "lista" ||
                  guardando ||
                  !punto ||
                  !descripcion.trim()
                }
              >
                {guardando ? "Guardando…" : "Registrar observación"}
              </button>
              {errorGuardado && <p role="alert">{errorGuardado}</p>}
            </form>
          </div>
        </aside>
      </div>
    </main>
  );
}

export default App;
