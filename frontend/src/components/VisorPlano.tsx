import { useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import type { Observacion, Punto } from "../types/observacion";
import "./VisorPlano.css";

type VisorPlanoProps = {
  editando: boolean;
  imagenUrl: string;
  nombrePlano: string;
  observaciones: Observacion[];
  punto: Punto | null;
  seleccion: Observacion | null;
  guardando: boolean;
  onSeleccionarPunto: (punto: Punto) => void;
  onAbrirObservacion: (observacion: Observacion) => void;
};

export default function VisorPlano({
  observaciones,
  punto,
  seleccion,
  guardando,
  onSeleccionarPunto,
  onAbrirObservacion,
  editando,
  imagenUrl,
  nombrePlano,
}: VisorPlanoProps) {
  const [zoom, setZoom] = useState(1);
  const [modo, setModo] = useState<"navegar" | "marcar">("marcar");
  const [arrastrando, setArrastrando] = useState(false);

  const viewport = useRef<HTMLDivElement>(null);

  const arrastre = useRef({
    activo: false,
    x: 0,
    y: 0,
    scrollX: 0,
    scrollY: 0,
  });

  function cambiarZoom(valor: number) {
    setZoom(Math.min(3, Math.max(1, valor)));
  }

  function restablecer() {
    setZoom(1);

    if (viewport.current) {
      viewport.current.scrollLeft = 0;
      viewport.current.scrollTop = 0;
    }
  }

  function iniciarArrastre(evento: PointerEvent<HTMLDivElement>) {
    if (modo !== "navegar" || !viewport.current) return;
    if (evento.button !== 0 || guardando) return;

    if (evento.target instanceof Element && evento.target.closest(".marca"))
      return;

    arrastre.current = {
      activo: true,
      x: evento.clientX,
      y: evento.clientY,
      scrollX: viewport.current.scrollLeft,
      scrollY: viewport.current.scrollTop,
    };

    evento.currentTarget.setPointerCapture(evento.pointerId);
    setArrastrando(true);
  }

  function moverPlano(evento: PointerEvent<HTMLDivElement>) {
    if (!arrastre.current.activo || !viewport.current) return;

    viewport.current.scrollLeft =
      arrastre.current.scrollX - (evento.clientX - arrastre.current.x);

    viewport.current.scrollTop =
      arrastre.current.scrollY - (evento.clientY - arrastre.current.y);
  }

  function finalizarArrastre() {
    arrastre.current.activo = false;
    setArrastrando(false);
  }

  function seleccionarPunto(evento: MouseEvent<HTMLButtonElement>) {
    if (modo !== "marcar" || guardando) return;

    if (evento.detail === 0) {
      onSeleccionarPunto({ x: 0.5, y: 0.5 });
      return;
    }

    const rect = evento.currentTarget.getBoundingClientRect();

    onSeleccionarPunto({
      x: Math.max(0, Math.min(1, (evento.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (evento.clientY - rect.top) / rect.height)),
    });
  }

  return (
    <section className="visor-profesional">
      <div className="visor-cabecera">
        <div>
          <h2>Visor de planos</h2>
          <span>{nombrePlano}</span>
        </div>

        <span className="visor-zoom">{Math.round(zoom * 100)}%</span>
      </div>

      <div className="visor-herramientas">
        <div className="visor-grupo">
          <button
            type="button"
            disabled={guardando}
            aria-pressed={modo === "navegar"}
            onClick={() => setModo("navegar")}
          >
            Navegar
          </button>

          <button
            type="button"
            disabled={guardando}
            aria-pressed={modo === "marcar"}
            onClick={() => setModo("marcar")}
          >
            + Observación
          </button>
        </div>

        <div className="visor-grupo">
          <button
            type="button"
            aria-label="Alejar plano"
            disabled={zoom <= 1}
            onClick={() => cambiarZoom(zoom - 0.25)}
          >
            −
          </button>

          <button
            type="button"
            aria-label="Acercar plano"
            disabled={zoom >= 3}
            onClick={() => cambiarZoom(zoom + 0.25)}
          >
            +
          </button>

          <button type="button" onClick={restablecer}>
            Restablecer
          </button>
        </div>
      </div>

      <div
        ref={viewport}
        className={`visor-viewport ${modo} ${arrastrando ? "arrastrando" : ""}`}
        onPointerDown={iniciarArrastre}
        onPointerMove={moverPlano}
        onPointerUp={finalizarArrastre}
        onPointerCancel={finalizarArrastre}
        onLostPointerCapture={finalizarArrastre}
      >
        <div className="visor-lienzo" style={{ width: `${zoom * 100}%` }}>
          <button
            type="button"
            className="plano"
            disabled={guardando}
            onClick={seleccionarPunto}
            aria-label="Seleccionar ubicación en el plano"
            aria-describedby="ayuda-visor"
          >
            <img
              src={imagenUrl}
              alt={`Plano arquitectónico: ${nombrePlano}`}
              draggable={false}
            />
          </button>

          {observaciones.map((observacion) => (
            <button
              key={observacion.id}
              type="button"
              disabled={guardando}
              className={`marca prioridad-${observacion.prioridad.toLowerCase()}`}
              aria-label={`Abrir observación ${observacion.id}`}
              aria-pressed={seleccion?.id === observacion.id}
              onClick={() => onAbrirObservacion(observacion)}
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
              style={{
                left: `${punto.x * 100}%`,
                top: `${punto.y * 100}%`,
              }}
            >
              +
            </span>
          )}
        </div>
      </div>

      <div className="visor-leyenda">
        <span>
          <i className="punto-alta" /> Alta
        </span>
        <span>
          <i className="punto-media" /> Media
        </span>
        <span>
          <i className="punto-baja" /> Baja
        </span>
      </div>

      <p id="ayuda-visor">
        {modo === "navegar"
          ? "Arrastrá el plano para desplazarte."
          : editando ? "Seleccioná la nueva ubicación de la marca y guardá la observación."
          : "Seleccioná un punto libre para registrar una observación."}
      </p>
    </section>
  );
}
