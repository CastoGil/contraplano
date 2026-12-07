package dev.castogil.contraplano.equipo;

import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class SesionController {
    private final Cuentas cuentas;
    public SesionController(Cuentas cuentas) { this.cuentas = cuentas; }

    public record Sesion(String usuario, boolean arquitecta, String csrf, List<String> equipo) {}
    @GetMapping("/sesion")
    public Sesion sesion(Authentication auth, CsrfToken token) {
        if (auth == null) return new Sesion(null,false,token.getToken(),List.of());
        boolean arquitecta = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ARQUITECTA"));
        return new Sesion(auth.getName(), arquitecta, token.getToken(),
                cuentas.findAll().stream().map(Cuenta::getUsuario).sorted().toList());
    }
}
