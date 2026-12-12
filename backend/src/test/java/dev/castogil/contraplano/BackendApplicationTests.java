package dev.castogil.contraplano;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import dev.castogil.contraplano.revision.RevisionPlano;
import dev.castogil.contraplano.revision.RevisionPlanoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
@SpringBootTest
class BackendApplicationTests {
    static final String RUTA = "/api/revisiones/PB-01-R1/observaciones";
    static final String DATOS = "{\"x\":0.52,\"y\":0.51,\"descripcion\":\"Verificar abertura\"}";

    @Autowired WebApplicationContext contexto;
    @Autowired ObjectMapper json;
    @Autowired dev.castogil.contraplano.equipo.Cuentas cuentas;
    @Autowired dev.castogil.contraplano.equipo.GestionEquipo equipo;

    MockMvc api;
        @Autowired
private RevisionPlanoRepository revisiones;

@BeforeEach
void prepararRevision() {
    if (!cuentas.existsById("Carlos")) equipo.crear("Carlos","fixture-carlos-test","ENCARGADO");
    if (!revisiones.existsById("PB-01-R1")) {
        revisiones.saveAndFlush(
            new RevisionPlano(
                "PB-01-R1",
                "Planta baja",
                "Obra de prueba"
            )
        );
    }
}
    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity())
                .defaultRequest(get("/").with(user("Arquitecta").roles("ARQUITECTA")).with(csrf())).build();
    }

    @Test
    void conservaElContratoSinFoto() throws Exception {
        var resultado = api.perform(post(RUTA).contentType("application/json").content(DATOS))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tieneFoto").value(false))
                .andExpect(jsonPath("$.revision").value("PB-01-R1")).andReturn();
        long id = json.readTree(resultado.getResponse().getContentAsByteArray()).get("id").asLong();
        api.perform(get(RUTA + "/" + id + "/foto")).andExpect(status().isNotFound());
    }

    @Test
    void guardaLaFotoYLaRecuperaPorId() throws Exception {
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(12, 8, BufferedImage.TYPE_INT_RGB), "jpeg", bytes);
        var resultado = api.perform(multipart(RUTA).file(datos()).file("foto", bytes.toByteArray()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.tieneFoto").value(true))
                .andReturn();
        long id = json.readTree(resultado.getResponse().getContentAsByteArray()).get("id").asLong();
        api.perform(get(RUTA)).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].tieneFoto").value(true));
        var foto = api.perform(get(RUTA + "/" + id + "/foto")).andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg")).andReturn().getResponse();
        var imagen = ImageIO.read(new java.io.ByteArrayInputStream(foto.getContentAsByteArray()));
        assertEquals(12, imagen.getWidth());
        assertEquals(8, imagen.getHeight());
    }

    @Test
    void rechazaUnaFotoInvalidaSinCrearLaObservacion() throws Exception {
        var antes = api.perform(get(RUTA)).andReturn().getResponse().getContentAsString();
        api.perform(multipart(RUTA).file(datos()).file("foto", new byte[]{1, 2, 3}))
                .andExpect(status().isBadRequest());
        api.perform(get(RUTA)).andExpect(content().string(antes));
    }

    @Test
    void guardaSeguimientoYRechazaUnaEdicionDesactualizada() throws Exception {
        var resultado = api.perform(post(RUTA).contentType("application/json").content(DATOS))
                .andExpect(jsonPath("$.estado").value("ABIERTA"))
                .andExpect(jsonPath("$.prioridad").value("MEDIA"))
                .andReturn();
        var creada = json.readTree(resultado.getResponse().getContentAsByteArray());
        long id = creada.get("id").asLong();
        String cambios = """
                {"estado":"EN_CURSO","prioridad":"ALTA","responsable":"  Carlos  ","version":%d}
                """.formatted(creada.get("version").asLong());
        String ruta = RUTA + "/" + id + "/seguimiento";
        api.perform(put(ruta).contentType("application/json").content(cambios))
                .andExpect(status().isOk()).andExpect(jsonPath("$.responsable").value("Carlos"));
        api.perform(get(RUTA)).andExpect(jsonPath("$[?(@.id == " + id + ")].estado").value("EN_CURSO"));
        api.perform(put(ruta).contentType("application/json").content(cambios))
                .andExpect(status().isConflict());
        api.perform(put(ruta).contentType("application/json").content(cambios.replace("EN_CURSO", "INVALIDO")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void conservaElPlanoYLasMarcasEnSuRevision() throws Exception {
        String base = "/api/revisiones";
        String revision = base + "/PB-01-R3";
        String alta = """
                {"codigo":"PB-01-R3","nombre":"Revisión tres","obra":"Prueba"}
                """;
        api.perform(post(base).contentType("application/json").content(alta)).andExpect(status().isCreated());
        api.perform(post(base).contentType("application/json").content(alta)).andExpect(status().isConflict());
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(90, 60, BufferedImage.TYPE_INT_RGB), "png", bytes);
        var plano = new MockMultipartFile("archivo", "planta.png", "image/png", bytes.toByteArray());
        api.perform(multipart(revision + "/plano").file(plano)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.ancho").value(90));
        api.perform(get(revision + "/plano/contenido")).andExpect(content().bytes(bytes.toByteArray()));
        api.perform(multipart(revision + "/plano").file(plano)).andExpect(status().isConflict());
        var marca = api.perform(post(revision + "/observaciones").contentType("application/json").content(DATOS))
                .andExpect(status().isCreated()).andReturn();
        long id = json.readTree(marca.getResponse().getContentAsByteArray()).get("id").asLong();
        api.perform(get(revision + "/observaciones")).andExpect(jsonPath("$[0].x").value(0.52));
        api.perform(get(RUTA)).andExpect(jsonPath("$[?(@.id == " + id + ")]").isEmpty());
    }

    @Test
    void compruebaAutorPermisosYComentario() throws Exception {
        var invitado = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
        invitado.perform(get(RUTA)).andExpect(status().isUnauthorized());
        var creada = api.perform(post(RUTA).with(user("Ricardo").roles("ENCARGADO"))
                .contentType("application/json").content(DATOS))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.autor").value("Ricardo")).andReturn();
        long id = json.readTree(creada.getResponse().getContentAsByteArray()).get("id").asLong();
        api.perform(put(RUTA + "/" + id + "/seguimiento").with(user("Carlos").roles("ENCARGADO")))
                .andExpect(status().isForbidden());
        api.perform(post(RUTA + "/" + id + "/comentarios").with(user("Carlos").roles("ENCARGADO"))
                .contentType("application/json").content("{\"texto\":\"Abertura verificada\"}"))
                .andExpect(status().isCreated());
        api.perform(get(RUTA + "/" + id + "/historial"))
                .andExpect(jsonPath("$[0].autor").value("Ricardo"))
                .andExpect(jsonPath("$[1].autor").value("Carlos"));
    }

    @Test
    void soloResponsableAdministraCuentas() throws Exception {
        String alta = """
            {"usuario":"Lucia","rol":"ARQUITECTA","clave":"fixture-clave-123"}
            """;
        api.perform(post("/api/equipo").contentType("application/json").content(alta))
                .andExpect(status().isForbidden());
        var titular = user("Titular").authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ADMIN_EQUIPO"));
        api.perform(post("/api/equipo").with(titular).contentType("application/json").content(alta))
                .andExpect(status().isCreated());
        api.perform(post("/api/equipo").with(titular).contentType("application/json").content(alta))
                .andExpect(status().isConflict());
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void actualizaInstalacionConArquitectaExistente() {
        equipo.crear("Arquitecta", "fixture-anterior-123", "ARQUITECTA");
        equipo.run(null);
        assertTrue(equipo.administra("Arquitecta"));
        assertFalse(equipo.administra("Carlos"));
        assertFalse(equipo.pendiente());
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void alQuitarUnIntegranteConservaSuAutoriaYProtegeAlTitular() throws Exception {
        equipo.crear("Arquitecta", "fixture-admin-123", "ARQUITECTA");
        equipo.run(null);
        equipo.crear("Alicia", "fixture-clave-123", "ENCARGADO");
        var titular = user("Arquitecta").authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ADMIN_EQUIPO"));
        var creada = api.perform(post(RUTA).with(user("Alicia").roles("ENCARGADO"))
                .contentType("application/json").content(DATOS)).andExpect(status().isCreated()).andReturn();
        long id = json.readTree(creada.getResponse().getContentAsByteArray()).get("id").asLong();
        api.perform(delete("/api/equipo/Alicia")).andExpect(status().isForbidden());
        api.perform(delete("/api/equipo/Arquitecta").with(titular)).andExpect(status().isForbidden());
        api.perform(delete("/api/equipo/Alicia").with(titular)).andExpect(status().isNoContent());
        assertTrue(cuentas.findByUsuarioAndRetiradaFalse("Alicia").isEmpty());
        api.perform(get(RUTA + "/" + id + "/historial")).andExpect(jsonPath("$[0].autor").value("Alicia"));
        api.perform(post("/api/equipo").with(titular).contentType("application/json")
                .content("{\"usuario\":\"Alicia\",\"rol\":\"ENCARGADO\",\"clave\":\"fixture-clave-123\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void editaYRetiraUnaMarcaSinPermitirCambiosAjenosODesactualizados() throws Exception {
        var autor = user("Autor").roles("ENCARGADO");
        var colega = user("Colega").roles("ENCARGADO");
        var alta = api.perform(post(RUTA).with(autor).contentType("application/json").content(DATOS))
                .andExpect(status().isCreated()).andReturn();
        var id = json.readTree(alta.getResponse().getContentAsByteArray()).get("id").asLong();
        String ruta = RUTA + "/" + id;
        String cambios = """
                {"x":0.2,"y":0.7,"descripcion":"Corregir abertura"}
                """;
        api.perform(put(ruta).param("version","0").with(colega).contentType("application/json").content(cambios))
                .andExpect(status().isForbidden());
        api.perform(put(ruta).param("version","0").with(autor).contentType("application/json").content(cambios))
                .andExpect(status().isOk()).andExpect(jsonPath("$.x").value(0.2))
                .andExpect(jsonPath("$.descripcion").value("Corregir abertura"));
        api.perform(delete(ruta).param("version","0").with(autor)).andExpect(status().isConflict());
        api.perform(delete(ruta).param("version","1").with(autor)).andExpect(status().isNoContent());
        api.perform(get(RUTA)).andExpect(jsonPath("$[?(@.id == " + id + ")]").isEmpty());
        api.perform(get(ruta + "/historial")).andExpect(status().isNotFound());
    }

    private MockMultipartFile datos() {
        return new MockMultipartFile("datos", "", "application/json", DATOS.getBytes(StandardCharsets.UTF_8));
    }
}
