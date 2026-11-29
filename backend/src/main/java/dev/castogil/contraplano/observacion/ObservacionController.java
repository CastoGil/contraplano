package dev.castogil.contraplano.observacion;

import jakarta.validation.Valid;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PutMapping;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/revisiones/" + ObservacionController.REVISION + "/observaciones")
public class ObservacionController {

    static final String REVISION = "PB-01-R1";

    private final ObservacionRepository repositorio;

    public ObservacionController(ObservacionRepository repositorio) {
        this.repositorio = repositorio;
    }

    @GetMapping
    public List<Observacion> listar() {
        return repositorio.findByRevisionOrderByIdAsc(REVISION);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Observacion crear(@Valid @RequestBody CrearObservacion datos) {
        Observacion observacion = new Observacion(REVISION, datos);
        return repositorio.save(observacion);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Observacion crearConFoto(@Valid @RequestPart("datos") CrearObservacion datos,
                                    @RequestPart("foto") MultipartFile archivo) {
        Observacion observacion = new Observacion(REVISION, datos);
        observacion.adjuntar(FotoJpeg.leer(archivo));
        return repositorio.save(observacion);
    }

    @Transactional
    @PutMapping("/{id}/seguimiento")
    public Observacion actualizar(@PathVariable Long id, @Valid @RequestBody Seguimiento datos) {
        Observacion observacion = repositorio.findById(id)
                .filter(o -> REVISION.equals(o.getRevision()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (observacion.getVersion() != datos.version()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        observacion.actualizar(datos);
        return repositorio.saveAndFlush(observacion);
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public void edicionConcurrente() {}

    @Transactional(readOnly = true)
    @GetMapping(value = "/{id}/foto", produces = MediaType.IMAGE_JPEG_VALUE)
    public byte[] verFoto(@PathVariable Long id) {
        return repositorio.findById(id)
                .filter(o -> REVISION.equals(o.getRevision()) && o.isTieneFoto())
                .map(Observacion::contenidoFoto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
