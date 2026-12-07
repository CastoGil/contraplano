package dev.castogil.contraplano.equipo;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.http.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class Seguridad {
    @Bean
    SecurityFilterChain cadena(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(a -> a
                .requestMatchers("/api/sesion").permitAll()
                .requestMatchers(HttpMethod.PUT, "/api/revisiones/*/observaciones/*/seguimiento").hasRole("ARQUITECTA")
                .requestMatchers(HttpMethod.POST, "/api/revisiones", "/api/revisiones/*/plano").hasRole("ARQUITECTA")
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll())
            .requestCache(c -> c.disable())
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .formLogin(f -> f.loginProcessingUrl("/api/login")
                .successHandler((req,res,auth) -> res.setStatus(204))
                .failureHandler((req,res,err) -> res.setStatus(401)).permitAll())
            .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((req,res,auth) -> res.setStatus(204)))
            .build();
    }

    @Bean BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(); }

    @Bean UserDetailsService usuarios(Cuentas cuentas) {
        return nombre -> {
            Cuenta cuenta = cuentas.findById(nombre).orElseThrow(() -> new UsernameNotFoundException("Cuenta desconocida"));
            return User.withUsername(cuenta.getUsuario()).password(cuenta.claveHash()).roles(cuenta.rol()).build();
        };
    }

    @Bean ApplicationRunner inicializar(Cuentas cuentas, BCryptPasswordEncoder encoder, Environment entorno) {
        return args -> {
            for (String nombre : java.util.List.of("Ricardo","Carlos","Arquitecta")) {
                if (cuentas.existsById(nombre)) continue;
                String variable = "CP_CLAVE_" + nombre.toUpperCase(java.util.Locale.ROOT);
                String clave = entorno.getProperty(variable);
                if (clave == null || clave.length() < 12 || clave.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
                    throw new IllegalStateException("Configurá " + variable + " (mínimo 12 caracteres y máximo 72 bytes)");
                cuentas.save(new Cuenta(nombre, encoder.encode(clave), nombre.equals("Arquitecta") ? "ARQUITECTA" : "ENCARGADO"));
            }
        };
    }
}
