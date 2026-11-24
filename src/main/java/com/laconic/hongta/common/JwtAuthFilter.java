package com.laconic.hongta.common;

import com.laconic.hongta.auth.model.AppUser;
import com.laconic.hongta.auth.repository.AuthRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final AuthRepository users;

    public JwtAuthFilter(JwtService jwtService, AuthRepository users) {
        this.jwtService = jwtService;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ") && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                Claims claims = jwtService.parse(header.substring(7));
                long userId = Long.parseLong(claims.getSubject());
                users.findById(userId).filter(user -> "Y".equalsIgnoreCase(user.activeFlag())).ifPresent(this::authenticate);
            } catch (RuntimeException ignored) {
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }

    private void authenticate(AppUser user) {
        HongtaPrincipal principal = new HongtaPrincipal(
                user.userId(), user.email(), user.displayName(), user.department(), user.extraDepts(),
                user.roleCode(), user.positionKey(), "Y".equalsIgnoreCase(user.paulFlag()),
                user.pages(), user.caps());
        String role = user.roleCode() == null ? "member" : user.roleCode();
        UsernamePasswordAuthenticationToken token = new UsernamePasswordAuthenticationToken(
                principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase())));
        SecurityContextHolder.getContext().setAuthentication(token);
    }
}
