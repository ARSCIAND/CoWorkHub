package com.coworkhub.business.service;

import com.coworkhub.business.dto.auth.AuthDtos.LoginRequest;
import com.coworkhub.business.dto.auth.AuthDtos.LoginResponse;

public interface AuthService {

    /** Valida usuario y contraseña y devuelve un JWT que vence en 60 minutos (RF-11). */
    LoginResponse login(LoginRequest request);
}
