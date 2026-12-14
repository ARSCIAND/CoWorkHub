package com.coworkhub.config;

import com.coworkhub.presentation.error.ErrorResponse;
import io.swagger.v3.core.converter.ModelConverters;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.examples.Example;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;
import java.util.Map;

/**
 * Documentación OpenAPI / Swagger UI en {@code /doc/swagger-ui.html}. Define el esquema {@code bearerAuth}
 * (botón Authorize), los grupos de endpoints y agrega a cada operación las respuestas de error comunes.
 */
@Configuration
public class OpenApiConfig {

    public static final String BEARER_AUTH = "bearerAuth";

    private static final Map<String, String[]> COMMON_ERRORS = Map.of(
            "400", new String[]{"Datos faltantes o con formato inválido", "Datos inválidos: name: es obligatorio", "VALIDACION"},
            "401", new String[]{"Sin token, o con un token alterado o vencido", "Debes iniciar sesión con un token válido", "NO_AUTENTICADO"},
            "403", new String[]{"El usuario no tiene permiso", "No tienes permiso para realizar esta operación", "ACCESO_DENEGADO"},
            "500", new String[]{"Error inesperado del servidor", "Ocurrió un error inesperado", "ERROR_INTERNO"});

    @Bean
    public OpenAPI coworkHubOpenApi(@Value("${server.port:8080}") String port) {
        Schema<?> errorSchema = ModelConverters.getInstance()
                .readAllAsResolvedSchema(ErrorResponse.class).schema;
        return new OpenAPI()
                .info(new Info()
                        .title("CoWorkHub API")
                        .version("1.0.0")
                        .description("""
                                API REST para la gestión de una red de coworking: sedes, salas, equipamiento, \
                                servicios adicionales, planes de membresía, miembros y reservas.

                                **Cómo probar:** ejecuta `POST /auth/login` (por ejemplo `admin` / `admin123`), copia el \
                                `token` y pulsa **Authorize**. Todo error responde con el cuerpo \
                                `{"error", "codigo", "timestamp"}`, donde `codigo` es la regla violada (RN-xx) o el tipo de error.

                                Roles: **ADMIN** (todo; único que modifica catálogos), **RECEPTIONIST** (miembros y todas \
                                las reservas), **MEMBER** (consulta catálogos y disponibilidad; gestiona solo sus reservas y su consumo).""")
                        .contact(new Contact().name("CoWorkHub")))
                .servers(List.of(new Server().url("http://localhost:" + port).description("Local")))
                .components(new Components()
                        .addSchemas("ErrorResponse", errorSchema)
                        .addSecuritySchemes(BEARER_AUTH, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Token JWT obtenido en POST /auth/login (vence en 60 minutos)")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_AUTH));
    }

    /** Agrega 400, 401, 403 y 500 con el cuerpo de error a toda operación que no los documente. */
    @Bean
    public OperationCustomizer commonErrorResponses() {
        return (operation, handlerMethod) -> {
            ApiResponses responses = operation.getResponses();
            COMMON_ERRORS.forEach((code, data) -> {
                if (!responses.containsKey(code)) {
                    responses.addApiResponse(code, errorResponse(data[0], data[1], data[2]));
                }
            });
            return operation;
        };
    }

    private static ApiResponse errorResponse(String description, String message, String code) {
        Example example = new Example().value(Map.of(
                "error", message, "codigo", code, "timestamp", "2030-06-03T13:00:00Z"));
        MediaType mediaType = new MediaType()
                .schema(new Schema<>().$ref("#/components/schemas/ErrorResponse"))
                .addExamples(code, example);
        return new ApiResponse().description(description)
                .content(new Content().addMediaType("application/json", mediaType));
    }

    // ---------------------------------------------------------------- grupos

    @Bean
    public GroupedOpenApi allApi() {
        return GroupedOpenApi.builder().group("1-todo").displayName("Todo")
                .pathsToMatch("/auth/**", "/api/**")
                .addOperationCustomizer(commonErrorResponses())
                .build();
    }

    @Bean
    public GroupedOpenApi authApi() {
        return GroupedOpenApi.builder().group("2-autenticacion").displayName("Autenticación")
                .pathsToMatch("/auth/**")
                .addOperationCustomizer(commonErrorResponses())
                .build();
    }

    @Bean
    public GroupedOpenApi catalogApi() {
        return GroupedOpenApi.builder().group("3-catalogos").displayName("Catálogos")
                .pathsToMatch("/api/sedes/**", "/api/salas/**", "/api/equipamientos/**",
                        "/api/servicios-adicionales/**", "/api/planes/**")
                .addOperationCustomizer(commonErrorResponses())
                .build();
    }

    @Bean
    public GroupedOpenApi memberApi() {
        return GroupedOpenApi.builder().group("4-miembros").displayName("Miembros")
                .pathsToMatch("/api/miembros/**")
                .addOperationCustomizer(commonErrorResponses())
                .build();
    }

    @Bean
    public GroupedOpenApi bookingApi() {
        return GroupedOpenApi.builder().group("5-reservas").displayName("Reservas y disponibilidad")
                .pathsToMatch("/api/reservas/**", "/api/disponibilidad/**")
                .addOperationCustomizer(commonErrorResponses())
                .build();
    }
}
