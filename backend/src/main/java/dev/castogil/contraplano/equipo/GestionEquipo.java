package dev.castogil.contraplano.equipo;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import jakarta.persistence.EntityManager;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class GestionEquipo implements ApplicationRunner {
    private final EntityManager em;
    private final Cuentas cuentas;
    private final BCryptPasswordEncoder encoder;
    private final String codigo = UUID.randomUUID().toString();

    public GestionEquipo(EntityManager em, Cuentas cuentas, BCryptPasswordEncoder encoder) {
        this.em = em;
        this.cuentas = cuentas;
        this.encoder = encoder;
    }

    @Override @Transactional
    public void run(ApplicationArguments args) {
        if (!pendiente()) return;
        var anterior = cuentas.findById("Arquitecta").filter(c -> "ARQUITECTA".equals(c.rol()));
        if (anterior.isPresent()) em.persist(new Titular(anterior.get().getUsuario()));
        else LoggerFactory.getLogger(GestionEquipo.class).info("Código de activación inicial del proyecto: {}", codigo);
    }

    public boolean pendiente() { return em.find(Titular.class, 1) == null; }

    public boolean administra(String nombre) {
        Titular titular = em.find(Titular.class, 1);
        return titular != null && titular.usuario().equals(nombre);
    }

    @Transactional
    public void activar(String verificacion, String usuario, String clave) {
        if (!pendiente()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        if (!MessageDigest.isEqual(codigo.getBytes(StandardCharsets.UTF_8), verificacion.getBytes(StandardCharsets.UTF_8)))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        em.persist(new Titular(usuario));
        crear(usuario, clave, "ARQUITECTA");
    }

    @Transactional
    public void crear(String usuario, String clave, String rol) {
        if (cuentas.existsById(usuario)) throw new ResponseStatusException(HttpStatus.CONFLICT);
        em.persist(new Cuenta(usuario, hash(clave), rol));
        em.flush();
    }

    @Transactional
    public void cambiarClave(String usuario, String clave) {
        integrante(usuario).cambiarClave(hash(clave));
    }

    @Transactional
    public void editar(String usuario, String nombre, String rol) {
        integrante(usuario).editar(nombre.strip(), rol);
    }

    @Transactional
    public void retirar(String usuario) {
        integrante(usuario).retirar();
    }

    private Cuenta integrante(String usuario) {
        var cuenta = em.find(Cuenta.class, usuario, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);
        if (cuenta == null || cuenta.retirada()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (administra(cuenta.getUsuario())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return cuenta;
    }

    private String hash(String clave) {
        if (clave == null || clave.isBlank() || clave.length() < 12 || clave.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return encoder.encode(clave);
    }
}
