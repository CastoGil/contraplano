package dev.castogil.contraplano.equipo;

import org.springframework.data.jpa.repository.JpaRepository;

public interface Cuentas extends JpaRepository<Cuenta,String> {
    java.util.Optional<Cuenta> findByUsuarioAndRetiradaFalse(String usuario);
    java.util.List<Cuenta> findAllByRetiradaFalseOrderByUsuarioAsc();
}
