package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.auth.AuthDtos.LoginRequest;
import com.coworkhub.business.dto.auth.AuthDtos.LoginResponse;
import com.coworkhub.business.dto.auth.AuthDtos.ProfileResponse;
import com.coworkhub.business.service.AuthService;
import com.coworkhub.presentation.error.ErrorResponse;
import com.coworkhub.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@Tag(name = "Autenticación", description = "Inicio de sesión con JWT y perfil del usuario (RF-11, RF-14)")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Iniciar sesión",
            description = "Público. Devuelve un JWT que vence en 60 minutos. Usuarios de prueba: admin/admin123, "
                    + "recepcion/recep123, ana/ana123, carlos/carlos123.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Credenciales correctas"),
            @ApiResponse(responseCode = "400", description = "Falta el usuario o la contraseña",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "401", description = "Usuario o contraseña incorrectos",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class),
                            examples = @ExampleObject(value = "{\"error\": \"Usuario o contraseña incorrectos\", \"codigo\": \"NO_AUTENTICADO\", \"timestamp\": \"2030-06-03T13:00:00Z\"}")))
    })
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/perfil")
    @Operation(summary = "Perfil del usuario", description = "Usuario, rol y memberId del token.")
    @ApiResponse(responseCode = "200", description = "Datos del token")
    public ProfileResponse profile(@Parameter(hidden = true) @AuthenticationPrincipal AuthenticatedUser user) {
        return new ProfileResponse(user.username(), user.role(), user.memberId());
    }
}
