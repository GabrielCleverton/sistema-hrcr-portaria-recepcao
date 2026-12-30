package com.hrcr.portaria.config;

import com.hrcr.portaria.model.AppUser;
import com.hrcr.portaria.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cria o usuário administrador inicial quando o banco ainda não possui usuários.
 * A senha pode ser alterada em application.properties ou pelo endpoint
 * POST /api/auth/change-password.
 */
@Component
public class DataInitializer implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final AppUserRepository repo;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.password:admin123}")
    private String adminPassword;

    @Value("${app.admin.name:Administrador}")
    private String adminName;

    public DataInitializer(AppUserRepository repo, PasswordEncoder passwordEncoder) {
        this.repo = repo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (repo.existsByUsernameIgnoreCase(adminUsername)) return;
        AppUser user = new AppUser();
        user.setUsername(adminUsername.trim());
        user.setDisplayName(adminName);
        user.setRole("ADMIN");
        user.setActive(true);
        user.setPasswordHash(passwordEncoder.encode(adminPassword));
        repo.save(user);
        log.info("Usuário inicial '{}' criado. Altere a senha após o primeiro acesso.", adminUsername);
    }
}
