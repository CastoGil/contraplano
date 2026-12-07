package dev.castogil.contraplano.equipo;

import jakarta.persistence.*;

@Entity
public class Cuenta {
    @Id private String usuario;
    @Column(nullable=false) private String claveHash;
    @Column(nullable=false) private String rol;

    protected Cuenta() {}
    Cuenta(String usuario, String claveHash, String rol) {
        this.usuario = usuario;
        this.claveHash = claveHash;
        this.rol = rol;
    }
    public String getUsuario() { return usuario; }
    String claveHash() { return claveHash; }
    void cambiarClave(String hash) { claveHash = hash; }
    String rol() { return rol; }
}
