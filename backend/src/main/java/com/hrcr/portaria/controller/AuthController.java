package com.hrcr.portaria.controller;

import com.hrcr.portaria.model.AppUser;
import com.hrcr.portaria.repository.AppUserRepository;
import com.hrcr.portaria.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final AppUserRepository userRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(AuthenticationManager authenticationManager, AppUserRepository userRepository,
                          JwtService jwtService, PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        String username = body.get("username") == null ? "" : body.get("username").trim();
        String password = body.get("password") == null ? "" : body.get("password");
        if (username.isEmpty() || password.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe usuário e senha.");
        }
        AppUser user = userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário ou senha inválidos."));
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário inativo. Procure o administrador.");
        }
        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(user.getUsername(), password));
            if (!auth.isAuthenticated()) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário ou senha inválidos.");
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário ou senha inválidos.");
        }

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        Map<String, Object> result = new LinkedHashMap<String, Object>();
        result.put("token", jwtService.generateToken(user));
        result.put("tokenType", "Bearer");
        result.put("expiresIn", jwtService.getExpirationSeconds());
        result.put("user", publicUser(user));
        return result;
    }

    @GetMapping("/me")
    public Map<String, Object> me(Principal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado.");
        AppUser user = userRepository.findByUsernameIgnoreCase(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        return publicUser(user);
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(Principal principal, @RequestBody Map<String, String> body) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado.");
        AppUser user = userRepository.findByUsernameIgnoreCase(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        String current = body.get("currentPassword");
        String next = body.get("newPassword");
        if (current == null || !passwordEncoder.matches(current, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Senha atual incorreta.");
        }
        if (next == null || next.trim().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A nova senha deve ter pelo menos 6 caracteres.");
        }
        user.setPasswordHash(passwordEncoder.encode(next));
        userRepository.save(user);
        Map<String, Object> result = new LinkedHashMap<String, Object>();
        result.put("message", "Senha alterada com sucesso.");
        return result;
    }

    private Map<String, Object> publicUser(AppUser user) {
        Map<String, Object> u = new LinkedHashMap<String, Object>();
        u.put("username", user.getUsername());
        u.put("displayName", user.getDisplayName());
        u.put("role", user.getRole());
        u.put("lastLoginAt", user.getLastLoginAt());
        return u;
    }
}
