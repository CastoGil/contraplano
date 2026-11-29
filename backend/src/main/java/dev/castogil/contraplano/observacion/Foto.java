package dev.castogil.contraplano.observacion;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "fotos")
public class Foto {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "MEDIUMBLOB")
    private byte[] contenido;

    protected Foto() {}

    Foto(byte[] contenido) {
        this.contenido = contenido;
    }

    public byte[] getContenido() {
        return contenido;
    }
}
