
package dev.castogil.contraplano.plano;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Locale;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

public final class ValidadorPlano {

    private static final long MAX_BYTES =
            3L * 1024 * 1024;

    private static final long MAX_PIXELES =
            16_000_000L;

    private ValidadorPlano() {
    }

    public record ImagenValidada(
            String nombre,
            String tipoContenido,
            int ancho,
            int alto,
            byte[] contenido
    ) {}

    public static ImagenValidada validar(
            MultipartFile archivo
    ) {
        if (archivo.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El archivo esta vacio"
            );
        }

        if (archivo.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(
                    HttpStatus.CONTENT_TOO_LARGE,
                    "El plano supera los 3 MB"
            );
        }

        try {
            byte[] contenido = archivo.getBytes();

            try (ImageInputStream entrada =
                    ImageIO.createImageInputStream(
                        new ByteArrayInputStream(contenido)
                    )) {

                if (entrada == null) {
                    throw imagenInvalida();
                }

                Iterator<ImageReader> lectores =
                        ImageIO.getImageReaders(entrada);

                if (!lectores.hasNext()) {
                    throw imagenInvalida();
                }

                ImageReader lector = lectores.next();

                try {
                    lector.setInput(entrada, true, true);

                    String formato = lector
                            .getFormatName()
                            .toLowerCase(Locale.ROOT);

                    String tipoContenido = switch (formato) {
                        case "jpeg", "jpg" -> "image/jpeg";
                        case "png" -> "image/png";
                        default -> throw imagenInvalida();
                    };

                    int ancho = lector.getWidth(0);
                    int alto = lector.getHeight(0);

                    if (ancho <= 0 || alto <= 0
                            || (long) ancho * alto > MAX_PIXELES) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Maximo 16 megapixeles"
                        );
                    }

                    // Comprueba que la imagen pueda decodificarse.
                    var imagen = lector.read(0);

                    if (imagen == null) {
                        throw imagenInvalida();
                    }

                    imagen.flush();

                    String nombre =
                            archivo.getOriginalFilename();

                    if (nombre == null || nombre.isBlank()) {
                        nombre = "plano." +
                                (formato.equals("png")
                                    ? "png" : "jpg");
                    }

                    nombre = nombre.replace('\\', '/');
                    nombre = nombre.substring(
                            nombre.lastIndexOf('/') + 1
                    );

                    nombre = nombre.replaceAll(
                            "[\\p{Cntrl}]", "_"
                    );

                    if (nombre.isBlank()
                            || nombre.length() > 255) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Nombre de archivo invalido"
                        );
                    }

                    return new ImagenValidada(
                            nombre,
                            tipoContenido,
                            ancho,
                            alto,
                            contenido
                    );

                } finally {
                    lector.dispose();
                }
            }

        } catch (IOException e) {
            throw imagenInvalida();
        }
    }

    private static ResponseStatusException imagenInvalida() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Solo se admiten imagenes PNG o JPEG validas"
        );
    }
}

