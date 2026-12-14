package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.auth.AuthDtos.LoginRequest;
import com.coworkhub.business.dto.auth.AuthDtos.LoginResponse;
import com.coworkhub.business.service.AuthService;
import com.coworkhub.security.AuthenticatedUser;
import com.coworkhub.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthServiceImpl(AuthenticationManager authenticationManager, JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Override
    public LoginResponse login(LoginRequest request) {
        // Lanza BadCredentialsException (401) si el usuario no existe o la contraseña no coincide.
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.username().trim(), request.password()));
        AuthenticatedUser user = (AuthenticatedUser) authentication.getPrincipal();
        return new LoginResponse(jwtService.generateToken(user), "Bearer", jwtService.getExpirationSeconds(),
                user.username(), user.role(), user.memberId());
    }
}
