
package dev.castogil.contraplano.plano;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "archivos_plano")
public class ArchivoPlano {

    @Id
    @Column(length = 40)
    private String revision;

    @Column(nullable = false, length = 255)
    private String nombreArchivo;

    @Column(nullable = false, length = 50)
    private String tipoContenido;

    @Column(nullable = false)
    private int ancho;

    @Column(nullable = false)
    private int alto;

    @Column(nullable = false)
    private long tamanio;

    @Column(nullable = false)
    private LocalDateTime fechaCarga;

    @Lob
    @Column(nullable = false, columnDefinition = "LONGBLOB")
    private byte[] contenido;

    protected ArchivoPlano() {
    }

    public ArchivoPlano(
            String revision,
            String nombreArchivo,
            String tipoContenido,
            int ancho,
            int alto,
            byte[] contenido
    ) {
        this.revision = revision;
        this.nombreArchivo = nombreArchivo;
        this.tipoContenido = tipoContenido;
        this.ancho = ancho;
        this.alto = alto;
        this.contenido = contenido.clone();
        this.tamanio = contenido.length;
        this.fechaCarga = LocalDateTime.now();
    }

    public String getRevision() {
        return revision;
    }

    public String getNombreArchivo() {
        return nombreArchivo;
    }

    public String getTipoContenido() {
        return tipoContenido;
    }

    public int getAncho() {
        return ancho;
    }

    public int getAlto() {
        return alto;
    }

    public long getTamanio() {
        return tamanio;
    }

    public LocalDateTime getFechaCarga() {
        return fechaCarga;
    }

    public byte[] getContenido() {
        return contenido.clone();
    }
}
