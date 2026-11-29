
package dev.castogil.contraplano.revision;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CrearRevision(

    @NotBlank
    @Size(max = 40)
    @Pattern(regexp = "[A-Z0-9-]+")
    String codigo,

    @NotBlank
    @Size(max = 120)
    String nombre,

    @NotBlank
    @Size(max = 120)
    String obra

) {
}
