package dev.castogil.contraplano.observacion;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

final class FotoJpeg {
    private FotoJpeg() {}

    static Foto leer(MultipartFile archivo) {
        if (archivo.getSize() > 3 * 1024 * 1024) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE);
        }
        try (var entrada = archivo.getInputStream();
             ImageInputStream imagen = ImageIO.createImageInputStream(entrada)) {
            Iterator<ImageReader> lectores = ImageIO.getImageReaders(imagen);
            if (!lectores.hasNext()) throw invalida();
            ImageReader lector = lectores.next();
            try {
                if (!"JPEG".equalsIgnoreCase(lector.getFormatName())) throw invalida();
                lector.setInput(imagen, true, true);
                int ancho = lector.getWidth(0);
                int alto = lector.getHeight(0);
                if ((long) ancho * alto > 16_000_000) throw invalida();
                BufferedImage original = lector.read(0);
                var rgb = new BufferedImage(ancho, alto, BufferedImage.TYPE_INT_RGB);
                var grafico = rgb.createGraphics();
                try {
                    grafico.drawImage(original, 0, 0, null);
                } finally {
                    grafico.dispose();
                }
                var salida = new ByteArrayOutputStream();
                ImageIO.write(rgb, "jpeg", salida);
                return new Foto(salida.toByteArray());
            } finally {
                lector.dispose();
            }
        } catch (IOException | IllegalArgumentException e) {
            throw invalida();
        }
    }

    private static ResponseStatusException invalida() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Se requiere un JPEG válido de hasta 16 megapíxeles");
    }
}
