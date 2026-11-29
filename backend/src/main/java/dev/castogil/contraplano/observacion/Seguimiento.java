package dev.castogil.contraplano.observacion;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record Seguimiento(@NotNull Estado estado, @NotNull Prioridad prioridad,
                          @Size(max = 80) String responsable,
                          @NotNull @PositiveOrZero Long version) {
    public enum Estado { ABIERTA, EN_CURSO, RESUELTA }
    public enum Prioridad { BAJA, MEDIA, ALTA }
}
