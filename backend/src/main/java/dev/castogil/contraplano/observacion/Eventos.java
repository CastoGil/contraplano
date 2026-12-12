package dev.castogil.contraplano.observacion;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface Eventos extends JpaRepository<Evento,Long> {
    List<Evento> findByObservacionIdOrderByIdAsc(Long id);
}
