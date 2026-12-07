package dev.castogil.contraplano.equipo;

import jakarta.persistence.*;

@Entity
public class Cuenta {
    @Id private String usuario;
    @Column(nullable=false) private String claveHash;
    @Column(nullable=false) private String rol;

    @Column(length=100) private String nombre;
    @Column(nullable=false, columnDefinition="boolean default false") private boolean retirada;

    String nombreVisible() { return nombre == null ? usuario : nombre; }
    void editar(String nombre, String rol) { this.nombre = nombre; this.rol = rol; }
    boolean retirada() { return retirada; }
    void retirar() { retirada = true; }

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
