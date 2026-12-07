package dev.castogil.contraplano.equipo;

import org.springframework.security.core.session.*;
import org.springframework.security.web.session.HttpSessionEventPublisher;
import org.springframework.context.annotation.*;

import org.springframework.http.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class Seguridad {
    @Bean
    SecurityFilterChain cadena(HttpSecurity http, SessionRegistry registro) throws Exception {
        return http.authorizeHttpRequests(a -> a
                .requestMatchers("/api/sesion").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/activacion").permitAll()
                .requestMatchers("/api/equipo", "/api/equipo/**").hasAuthority("ADMIN_EQUIPO")
                .requestMatchers(HttpMethod.PUT, "/api/revisiones/*/observaciones/*/seguimiento").hasRole("ARQUITECTA")
                .requestMatchers(HttpMethod.POST, "/api/revisiones", "/api/revisiones/*/plano").hasRole("ARQUITECTA")
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll())
            .sessionManagement(s -> s.maximumSessions(-1).sessionRegistry(registro)
                .expiredSessionStrategy(evento -> evento.getResponse().setStatus(401)))
            .requestCache(c -> c.disable())
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .formLogin(f -> f.loginProcessingUrl("/api/login")
                .successHandler((req,res,auth) -> res.setStatus(204))
                .failureHandler((req,res,err) -> res.setStatus(401)).permitAll())
            .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((req,res,auth) -> res.setStatus(204)))
            .build();
    }

    @Bean BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(); }

    @Bean UserDetailsService usuarios(Cuentas cuentas, GestionEquipo gestion) {
        return nombre -> {
            Cuenta cuenta = cuentas.findByUsuarioAndRetiradaFalse(nombre).orElseThrow(() -> new UsernameNotFoundException("Cuenta desconocida"));
            var permisos = new java.util.ArrayList<String>();
            permisos.add("ROLE_" + cuenta.rol());
            if (gestion.administra(cuenta.getUsuario())) permisos.add("ADMIN_EQUIPO");
            return User.withUsername(cuenta.getUsuario()).password(cuenta.claveHash())
                    .authorities(permisos.toArray(String[]::new)).build();
        };
    }

    @Bean SessionRegistry registro() { return new SessionRegistryImpl(); }
    @Bean HttpSessionEventPublisher eventosSesion() { return new HttpSessionEventPublisher(); }
}
