package dev.castogil.contraplano.observacion;

import dev.castogil.contraplano.revision.RevisionPlanoRepository;

import jakarta.validation.Valid;
import java.util.List;

import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/revisiones/{revision}/observaciones")
public class ObservacionController {

    private final ObservacionRepository repositorio;
    private final RevisionPlanoRepository revisiones;

    private final Eventos eventos;
    private final dev.castogil.contraplano.equipo.Cuentas cuentas;

    public ObservacionController(
            ObservacionRepository repositorio,
            RevisionPlanoRepository revisiones, Eventos eventos, dev.castogil.contraplano.equipo.Cuentas cuentas
    ) {
        this.repositorio = repositorio;
        this.revisiones = revisiones;
        this.eventos = eventos;
        this.cuentas = cuentas;
    }

    private void validarRevision(String revision) {
        if (!revisiones.existsById(revision)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Revision no encontrada"
            );
        }
    }

    @GetMapping
    public List<Observacion> listar(
            @PathVariable String revision
    ) {
        validarRevision(revision);

        return repositorio
                .findByRevisionOrderByIdAsc(revision);
    }
    @Transactional
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Observacion crear(
            @PathVariable String revision,
            @Valid @RequestBody CrearObservacion datos, java.security.Principal usuario
    ) {
       bloquearRevision(revision);

        Observacion observacion =
                new Observacion(revision, datos);

        return registrar(observacion, usuario.getName());
    }
    @Transactional
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Observacion crearConFoto(
            @PathVariable String revision,
            @Valid @RequestPart("datos") CrearObservacion datos,
            @RequestPart("foto") MultipartFile archivo, java.security.Principal usuario
    ) {
        bloquearRevision(revision);

        Observacion observacion =
                new Observacion(revision, datos);

        observacion.adjuntar(FotoJpeg.leer(archivo));

        return registrar(observacion, usuario.getName());
    }

    @Transactional
    @PutMapping("/{id}/seguimiento")
    public Observacion actualizar(
            @PathVariable String revision,
            @PathVariable Long id,
            @Valid @RequestBody Seguimiento datos, java.security.Principal usuario
    ) {
        validarRevision(revision);

        Observacion observacion = repositorio.findById(id)
                .filter(o -> revision.equals(o.getRevision()))
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND
                        )
                );

        if (observacion.getVersion() != datos.version()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT
            );
        }

        String anterior = seguimiento(observacion);
        String persona = datos.responsable() == null ? "" : datos.responsable().strip();
        if (!persona.isEmpty() && !persona.equals(observacion.getResponsable()) && cuentas.findByUsuarioAndRetiradaFalse(persona).isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Elegí un integrante del equipo");
        observacion.actualizar(datos);
        String nuevo = seguimiento(observacion);
        if (!anterior.equals(nuevo)) eventos.save(new Evento(id, usuario.getName(), "SEGUIMIENTO", anterior + " → " + nuevo));

        return repositorio.saveAndFlush(observacion);
    }

    private Observacion paraEdicion(String revision, Long id, long version,
                                    org.springframework.security.core.Authentication usuario) {
        Observacion observacion = repositorio.findById(id).filter(o -> revision.equals(o.getRevision()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        boolean arquitecta = usuario.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ARQUITECTA"));
        if (!arquitecta && !usuario.getName().equals(observacion.getAutor()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (version != observacion.getVersion()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return observacion;
    }

    @Transactional
    @PutMapping("/{id}")
    public Observacion editar(@PathVariable String revision, @PathVariable Long id, @RequestParam long version,
            @Valid @RequestBody CrearObservacion datos, org.springframework.security.core.Authentication usuario) {
        Observacion observacion = paraEdicion(revision, id, version, usuario);
        observacion.editar(datos);
        eventos.save(new Evento(id, usuario.getName(), "EDICION", "Editó los datos de la marca"));
        return repositorio.saveAndFlush(observacion);
    }

    @Transactional
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable String revision, @PathVariable Long id, @RequestParam long version,
            org.springframework.security.core.Authentication usuario) {
        paraEdicion(revision, id, version, usuario).eliminar();
        eventos.save(new Evento(id, usuario.getName(), "BAJA", "Eliminó la observación del plano"));
        repositorio.flush();
    }

    private Observacion registrar(Observacion observacion, String autor) {
        observacion.creadoPor(autor);
        Observacion guardada = repositorio.save(observacion);
        eventos.save(new Evento(guardada.getId(), autor, "ALTA", "Registró la observación"));
        return guardada;
    }

    private String seguimiento(Observacion o) {
        return o.getEstado() + " · " + o.getPrioridad() + " · " +
                (o.getResponsable() == null ? "Sin asignar" : o.getResponsable());
    }

    private void verificarObservacion(String revision, Long id) {
        if (!repositorio.existsByIdAndRevision(id, revision)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    public record Comentario(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=1000) String texto) {}

    @GetMapping("/{id}/historial")
    public List<Evento> historial(@PathVariable String revision, @PathVariable Long id) {
        verificarObservacion(revision, id);
        return eventos.findByObservacionIdOrderByIdAsc(id);
    }

    @Transactional
    @PostMapping("/{id}/comentarios")
    @ResponseStatus(HttpStatus.CREATED)
    public Evento comentar(@PathVariable String revision, @PathVariable Long id,
                           @Valid @RequestBody Comentario comentario, java.security.Principal usuario) {
        verificarObservacion(revision, id);
        return eventos.save(new Evento(id, usuario.getName(), "COMENTARIO", comentario.texto().strip()));
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public void edicionConcurrente() {
    }

    @Transactional(readOnly = true)
    @GetMapping(
            value = "/{id}/foto",
            produces = MediaType.IMAGE_JPEG_VALUE
    )
    public byte[] verFoto(
            @PathVariable String revision,
            @PathVariable Long id
    ) {
        validarRevision(revision);

        return repositorio.findById(id)
                .filter(o ->
                        revision.equals(o.getRevision())
                        && o.isTieneFoto()
                )
                .map(Observacion::contenidoFoto)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND
                        )
                );
    }
    private void bloquearRevision(String revision) {
    revisiones.bloquearPorCodigo(revision)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Revision no encontrada"
                )
            );
}
}
