
package dev.castogil.contraplano.revision;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "revisiones_plano")
public class RevisionPlano {

    @Id
    @Column(length = 40)
    private String codigo;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, length = 120)
    private String obra;

    @Column(nullable = false)
    private LocalDateTime fechaCreacion;

    protected RevisionPlano() {
    }

    public RevisionPlano(
            String codigo,
            String nombre,
            String obra
    ) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.obra = obra;
        this.fechaCreacion = LocalDateTime.now();
    }

    public String getCodigo() {
        return codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public String getObra() {
        return obra;
    }

    public LocalDateTime getFechaCreacion() {
        return fechaCreacion;
    }
}
