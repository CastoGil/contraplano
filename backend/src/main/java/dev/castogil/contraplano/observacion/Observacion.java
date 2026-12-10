package dev.castogil.contraplano.observacion;

import jakarta.persistence.CascadeType;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Version;
import jakarta.persistence.Column;
import jakarta.persistence.FetchType;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@org.hibernate.annotations.SQLRestriction("eliminada = false")
@Table(name = "observaciones")
public class Observacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false, length = 40)
    private String revision;

    @Column(nullable = false)
    private double x;

    @Column(nullable = false)
    private double y;

    @Column(nullable = false, length = 300)
    private String descripcion;

    @Enumerated(EnumType.STRING)
    private Seguimiento.Estado estado;

    @Enumerated(EnumType.STRING)
    private Seguimiento.Prioridad prioridad;

    @Column(length = 80)
    private String responsable;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean eliminada;

    void eliminar() { eliminada = true; }

    @Version
    @Column(nullable = false, columnDefinition = "BIGINT DEFAULT 0")
    private long version;

    public Seguimiento.Estado getEstado() {
        return estado == null ? Seguimiento.Estado.ABIERTA : estado;
    }

    public Seguimiento.Prioridad getPrioridad() {
        return prioridad == null ? Seguimiento.Prioridad.MEDIA : prioridad;
    }

    public String getResponsable() { return responsable; }
    @Column(updatable=false)
    private String autor;
    void creadoPor(String usuario) { autor = usuario; }
    public String getAutor() { return autor; }
    public long getVersion() { return version; }

    void actualizar(Seguimiento datos) {
        estado = datos.estado();
        prioridad = datos.prioridad();
        responsable = datos.responsable() == null || datos.responsable().isBlank()
                ? null : datos.responsable().strip();
    }

    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.PERSIST)
    private Foto foto;

    public boolean isTieneFoto() {
        return foto != null;
    }

    void adjuntar(Foto foto) {
        this.foto = foto;
    }

    byte[] contenidoFoto() {
        return foto.getContenido();
    }

    protected Observacion() {
        // JPA utiliza este constructor al recuperar una fila.
    }

    public Observacion(String revision, CrearObservacion datos) {
        this.revision = revision;
        editar(datos);
    }

    void editar(CrearObservacion datos) {
        this.x = datos.x();
        this.y = datos.y();
        this.descripcion = datos.descripcion().strip();
    }

    public Long getId() {
        return id;
    }

    public String getRevision() {
        return revision;
    }

    public double getX() {
        return x;
    }

    public double getY() {
        return y;
    }

    public String getDescripcion() {
        return descripcion;
    }
}