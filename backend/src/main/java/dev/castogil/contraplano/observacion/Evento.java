package dev.castogil.contraplano.observacion;

import java.time.Instant;
import jakarta.persistence.*;

@Entity
@Table(indexes = @Index(columnList = "observacionId,id"))
public class Evento {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,name="observacionId") private Long observacionId;
    @Column(nullable=false) private String autor;
    @Column(nullable=false) private Instant fecha;
    @Column(nullable=false) private String tipo;
    @Column(nullable=false,length=1000) private String texto;
    protected Evento() {}
    Evento(Long observacionId, String autor, String tipo, String texto) {
        this.observacionId = observacionId;
        this.autor = autor;
        this.fecha = Instant.now();
        this.tipo = tipo;
        this.texto = texto;
    }
    public Long getId() { return id; }
    public String getAutor() { return autor; }
    public String getTipo() { return tipo; }
    public Instant getFecha() { return fecha; }
    public String getTexto() { return texto; }
}
