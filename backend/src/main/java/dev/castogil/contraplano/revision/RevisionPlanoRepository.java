
package dev.castogil.contraplano.revision;

import java.util.Optional;
import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RevisionPlanoRepository
        extends JpaRepository<RevisionPlano, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT r FROM RevisionPlano r
        WHERE r.codigo = :codigo
    """)
    Optional<RevisionPlano> bloquearPorCodigo(
            @Param("codigo") String codigo
    );
}
