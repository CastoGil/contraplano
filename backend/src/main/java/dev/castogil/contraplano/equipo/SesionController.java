package dev.castogil.contraplano.equipo;

import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class SesionController {
    private final Cuentas cuentas;
    private final GestionEquipo gestion;
    public SesionController(Cuentas cuentas, GestionEquipo gestion) {
        this.cuentas = cuentas;
        this.gestion = gestion;
    }

    public record Integrante(String usuario, String nombre, String rol) {}
    public record Sesion(String usuario, boolean arquitecta, boolean administra, boolean pendiente, String csrf, List<String> equipo, List<Integrante> integrantes) {}
    @GetMapping("/sesion")
    public Sesion sesion(Authentication auth, CsrfToken token) {
        if (auth == null) return new Sesion(null,false,false,gestion.pendiente(),token.getToken(),List.of(),List.of());
        boolean arquitecta = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ARQUITECTA"));
        var cuentasActivas = cuentas.findAllByRetiradaFalseOrderByUsuarioAsc();
        boolean administra = gestion.administra(auth.getName());
        return new Sesion(auth.getName(), arquitecta, administra, false, token.getToken(),
                cuentasActivas.stream().map(Cuenta::getUsuario).toList(),
                administra ? cuentasActivas.stream().map(c -> new Integrante(c.getUsuario(), c.nombreVisible(), c.rol())).toList() : List.of());
    }
}
