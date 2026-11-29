package dev.castogil.contraplano.observacion;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ObservacionRepository
        extends JpaRepository<Observacion, Long> {

    List<Observacion> findByRevisionOrderByIdAsc(String revision);
}