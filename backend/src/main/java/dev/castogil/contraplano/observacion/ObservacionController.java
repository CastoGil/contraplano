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

    public ObservacionController(
            ObservacionRepository repositorio,
            RevisionPlanoRepository revisiones
    ) {
        this.repositorio = repositorio;
        this.revisiones = revisiones;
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
            @Valid @RequestBody CrearObservacion datos
    ) {
       bloquearRevision(revision);

        Observacion observacion =
                new Observacion(revision, datos);

        return repositorio.save(observacion);
    }
    @Transactional
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Observacion crearConFoto(
            @PathVariable String revision,
            @Valid @RequestPart("datos") CrearObservacion datos,
            @RequestPart("foto") MultipartFile archivo
    ) {
        bloquearRevision(revision);

        Observacion observacion =
                new Observacion(revision, datos);

        observacion.adjuntar(FotoJpeg.leer(archivo));

        return repositorio.save(observacion);
    }

    @Transactional
    @PutMapping("/{id}/seguimiento")
    public Observacion actualizar(
            @PathVariable String revision,
            @PathVariable Long id,
            @Valid @RequestBody Seguimiento datos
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

        observacion.actualizar(datos);

        return repositorio.saveAndFlush(observacion);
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
