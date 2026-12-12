package dev.castogil.contraplano.equipo;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
class Titular {
    @Id private Integer id;
    private String usuario;

    protected Titular() {}
    Titular(String usuario) {
        this.id = 1;
        this.usuario = usuario;
    }
    String usuario() { return usuario; }
}
