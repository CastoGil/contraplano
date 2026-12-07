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

    public record Sesion(String usuario, boolean arquitecta, boolean administra, boolean pendiente, String csrf, List<String> equipo) {}
    @GetMapping("/sesion")
    public Sesion sesion(Authentication auth, CsrfToken token) {
        if (auth == null) return new Sesion(null,false,false,gestion.pendiente(),token.getToken(),List.of());
        boolean arquitecta = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ARQUITECTA"));
        return new Sesion(auth.getName(), arquitecta, gestion.administra(auth.getName()), false, token.getToken(),
                cuentas.findAll().stream().map(Cuenta::getUsuario).sorted().toList());
    }
}
