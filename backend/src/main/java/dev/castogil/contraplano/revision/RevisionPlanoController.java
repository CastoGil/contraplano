
package dev.castogil.contraplano.revision;

import jakarta.validation.Valid;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/revisiones")
public class RevisionPlanoController {

    private final RevisionPlanoRepository repositorio;

    public RevisionPlanoController(
            RevisionPlanoRepository repositorio
    ) {
        this.repositorio = repositorio;
    }

    @GetMapping
    public List<RevisionPlano> listar() {
        return repositorio.findAll();
    }

    @GetMapping("/{codigo}")
    public RevisionPlano buscar(
            @PathVariable String codigo
    ) {
        return repositorio.findById(codigo)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Revisión no encontrada"
                    )
                );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RevisionPlano crear(
            @Valid @RequestBody CrearRevision datos
    ) {

        if (repositorio.existsById(datos.codigo())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "La revisión ya existe"
            );
        }

        RevisionPlano revision = new RevisionPlano(
            datos.codigo(),
            datos.nombre().strip(),
            datos.obra().strip()
        );

        return repositorio.save(revision);
    }
}
