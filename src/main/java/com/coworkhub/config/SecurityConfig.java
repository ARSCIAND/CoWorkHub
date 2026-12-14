package com.coworkhub.config;

import com.coworkhub.security.SecurityErrorWriter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Seguridad sin estado (stateless) con autenticación HTTP Basic contra la tabla {@code user_accounts}.
 * Los permisos por rol se aplican por ruta; los de dueño del recurso, con {@code @PreAuthorize}.
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final String ADMIN = "ADMIN";
    private static final String RECEPTIONIST = "RECEPTIONIST";

    private static final String[] CATALOGS = {
            "/api/sedes/**", "/api/salas/**", "/api/equipamientos/**", "/api/servicios-adicionales/**", "/api/planes/**"
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, SecurityErrorWriter errorWriter,
                                                   CorsConfigurationSource corsConfigurationSource) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(basic -> basic.authenticationEntryPoint(authenticationEntryPoint(errorWriter)))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(authenticationEntryPoint(errorWriter))
                        .accessDeniedHandler(accessDeniedHandler(errorWriter)))
                .authorizeHttpRequests(auth -> auth
                        // Públicos
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/auth/login", "/actuator/health", "/error").permitAll()
                        .requestMatchers("/doc/**", "/v3/api-docs", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        // Catálogos: lectura para cualquier autenticado, escritura solo ADMIN
                        .requestMatchers(HttpMethod.GET, CATALOGS).authenticated()
                        .requestMatchers(CATALOGS).hasRole(ADMIN)
                        // Miembros: consulta propia y consumo los valida @PreAuthorize; el resto, empleados
                        .requestMatchers(HttpMethod.GET, "/api/miembros/*", "/api/miembros/*/consumo").authenticated()
                        .requestMatchers("/api/miembros", "/api/miembros/**").hasAnyRole(ADMIN, RECEPTIONIST)
                        // Reservas: confirmar y completar solo empleados; el resto lo valida @PreAuthorize
                        .requestMatchers(HttpMethod.POST, "/api/reservas/*/confirmar", "/api/reservas/*/completar")
                        .hasAnyRole(ADMIN, RECEPTIONIST)
                        .anyRequest().authenticated());
        return http.build();
    }

    private static AuthenticationEntryPoint authenticationEntryPoint(SecurityErrorWriter errorWriter) {
        return (request, response, ex) -> errorWriter.write(response, HttpServletResponse.SC_UNAUTHORIZED,
                "Debes iniciar sesión con un token válido", SecurityErrorWriter.UNAUTHENTICATED);
    }

    private static AccessDeniedHandler accessDeniedHandler(SecurityErrorWriter errorWriter) {
        return (request, response, ex) -> errorWriter.write(response, HttpServletResponse.SC_FORBIDDEN,
                "No tienes permiso para realizar esta operación", SecurityErrorWriter.FORBIDDEN);
    }

    /** CORS global para el frontend; los orígenes vienen de {@code coworkhub.cors.allowed-origins}. */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(CoWorkHubProperties properties) {
        List<String> origins = Arrays.stream(properties.getCorsAllowedOrigins().split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
