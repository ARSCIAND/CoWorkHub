package com.coworkhub.security;

import com.coworkhub.persistence.entity.Role;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/**
 * Usuario autenticado. Además del usuario y el rol guarda {@code memberId} (nulo para los empleados),
 * que se usa para comprobar que un MEMBER solo accede a sus propios datos.
 */
public record AuthenticatedUser(Long id, String username, String password, Role role, Long memberId)
        implements UserDetails {

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }

    public boolean isMember() {
        return role == Role.MEMBER;
    }
}
