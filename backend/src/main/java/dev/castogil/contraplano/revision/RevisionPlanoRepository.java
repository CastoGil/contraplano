
package dev.castogil.contraplano.revision;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RevisionPlanoRepository
        extends JpaRepository<RevisionPlano, String> {
}
