package dev.castogil.contraplano.equipo;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class EquipoController {
    private final GestionEquipo gestion;
    private final SessionRegistry sesiones;

    public EquipoController(GestionEquipo gestion, SessionRegistry sesiones) {
        this.gestion = gestion;
        this.sesiones = sesiones;
    }

    public record Alta(@NotNull @Pattern(regexp="[a-zA-Z0-9._-]{2,60}") String usuario,
            String clave, @NotNull @Pattern(regexp="ARQUITECTA|ENCARGADO") String rol) {}
    public record Activacion(@NotNull @Pattern(regexp="[a-zA-Z0-9._-]{2,60}") String usuario,
            String clave, @NotNull String codigo) {}
    public record Clave(String clave) {}

    @PostMapping("/activacion") @ResponseStatus(HttpStatus.CREATED)
    public void activar(@Valid @RequestBody Activacion datos) {
        gestion.activar(datos.codigo(), datos.usuario(), datos.clave());
    }

    @PostMapping("/equipo") @ResponseStatus(HttpStatus.CREATED)
    public void crear(@Valid @RequestBody Alta datos) {
        gestion.crear(datos.usuario(), datos.clave(), datos.rol());
    }

    @PutMapping("/equipo/{usuario}/clave") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cambiar(@PathVariable String usuario, @RequestBody Clave datos) {
        gestion.cambiarClave(usuario, datos.clave());
        revocarSesiones(usuario);
    }

    public record Edicion(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=100) String nombre,
            @NotNull @Pattern(regexp="ARQUITECTA|ENCARGADO") String rol) {}

    @PutMapping("/equipo/{usuario}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void editar(@PathVariable String usuario, @Valid @RequestBody Edicion datos) {
        gestion.editar(usuario, datos.nombre(), datos.rol());
        revocarSesiones(usuario);
    }

    @DeleteMapping("/equipo/{usuario}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void retirar(@PathVariable String usuario) {
        gestion.retirar(usuario);
        revocarSesiones(usuario);
    }

    private void revocarSesiones(String usuario) {
        for (Object principal : sesiones.getAllPrincipals()) {
            if (principal instanceof UserDetails u && u.getUsername().equalsIgnoreCase(usuario))
                sesiones.getAllSessions(principal, false).forEach(s -> s.expireNow());
        }
    }
}
