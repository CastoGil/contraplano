
package dev.castogil.contraplano.plano;

import dev.castogil.contraplano.revision.RevisionPlanoRepository;
import dev.castogil.contraplano.observacion.ObservacionRepository;

import java.time.LocalDateTime;

import jakarta.persistence.EntityManager;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/revisiones/{revision}/plano")
public class ArchivoPlanoController {

    private final ArchivoPlanoRepository archivos;
    private final RevisionPlanoRepository revisiones;
    private final ObservacionRepository observaciones;
    private final EntityManager entityManager;

    public ArchivoPlanoController(
            ArchivoPlanoRepository archivos,
            RevisionPlanoRepository revisiones,
            ObservacionRepository observaciones,
            EntityManager entityManager
    ) {
        this.archivos = archivos;
        this.revisiones = revisiones;
        this.observaciones = observaciones;
        this.entityManager = entityManager;
    }

    public record PlanoInfo(
            String revision,
            String nombreArchivo,
            String tipoContenido,
            int ancho,
            int alto,
            long tamanio,
            LocalDateTime fechaCarga
    ) {}

    private PlanoInfo convertir(ArchivoPlano plano) {
        return new PlanoInfo(
                plano.getRevision(),
                plano.getNombreArchivo(),
                plano.getTipoContenido(),
                plano.getAncho(),
                plano.getAlto(),
                plano.getTamanio(),
                plano.getFechaCarga()
        );
    }

    @Transactional
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PlanoInfo cargar(
            @PathVariable String revision,
            @RequestPart("archivo") MultipartFile archivo
    ) {

        revisiones.bloquearPorCodigo(revision)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Revision no encontrada"
                    )
                );

        if (archivos.existsById(revision)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "La revision ya tiene un plano"
            );
        }

        if (!observaciones
                .findByRevisionOrderByIdAsc(revision)
                .isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cree una revision sin observaciones"
            );
        }

        var imagen = ValidadorPlano.validar(archivo);

        ArchivoPlano plano = new ArchivoPlano(
                revision,
                imagen.nombre(),
                imagen.tipoContenido(),
                imagen.ancho(),
                imagen.alto(),
                imagen.contenido()
        );

        entityManager.persist(plano);
        entityManager.flush();

        return convertir(plano);
    }

    @GetMapping
    public PlanoInfo consultar(
            @PathVariable String revision
    ) {
        return archivos.findById(revision)
                .map(this::convertir)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "La revision no tiene un plano"
                    )
                );
    }

    @GetMapping("/contenido")
    public ResponseEntity<byte[]> contenido(
            @PathVariable String revision
    ) {
        ArchivoPlano plano = archivos.findById(revision)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND
                    )
                );

        return ResponseEntity.ok()
                .contentType(
                    MediaType.parseMediaType(
                        plano.getTipoContenido()
                    )
                )
                .header(
                    "X-Content-Type-Options",
                    "nosniff"
                )
                .body(plano.getContenido());
    }
}
