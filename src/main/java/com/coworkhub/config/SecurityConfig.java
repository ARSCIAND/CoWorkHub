package com.coworkhub.config;

import com.coworkhub.security.JwtAuthenticationFilter;
import com.coworkhub.security.SecurityErrorWriter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Seguridad sin estado (stateless) con JWT. {@code POST /auth/login} valida usuario y contraseña (BCrypt)
 * contra {@code user_accounts} y devuelve el token; {@link JwtAuthenticationFilter} lo valida en cada petición.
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
                                                   CorsConfigurationSource corsConfigurationSource,
                                                   JwtAuthenticationFilter jwtFilter) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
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

    /** Lo usa el login para validar usuario y contraseña con el UserDetailsService y BCrypt. */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    /** El filtro JWT solo debe correr dentro de la cadena de seguridad, no como filtro suelto del servidor. */
    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtFilterRegistration(JwtAuthenticationFilter filter) {
        FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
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
