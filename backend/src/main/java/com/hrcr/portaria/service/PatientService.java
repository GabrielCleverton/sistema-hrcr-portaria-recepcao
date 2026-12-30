package com.hrcr.portaria.service;

import com.hrcr.portaria.model.Patient;
import com.hrcr.portaria.repository.PatientRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class PatientService {
    private final PatientRepository repo;

    public PatientService(PatientRepository repo) { this.repo = repo; }

    /**
     * Mantém apenas os dígitos e aceita CPF (11 dígitos) ou CNS (15 dígitos).
     * O valor normalizado é a chave do paciente em todo o sistema.
     */
    public static String normalizeDocument(String document) {
        if (document == null) return null;
        String digits = document.replaceAll("\\D", "");
        return (digits.length() == 11 || digits.length() == 15) ? digits : null;
    }

    /**
     * Garante que o paciente do CPF/CNS existe. Cria o cadastro quando necessário e
     * completa o nome apenas se o cadastro ainda estiver sem nome.
     */
    public Patient upsert(String document, String name) {
        String normalized = normalizeDocument(document);
        if (normalized == null) return null;
        Patient patient = repo.findById(normalized).orElseGet(() -> {
            Patient p = new Patient();
            p.setCpf(normalized);
            return p;
        });
        if (name != null && !name.trim().isEmpty()) {
            if (patient.getName() == null || patient.getName().trim().isEmpty()) {
                patient.setName(name.trim());
            }
        }
        patient.setUpdatedAt(LocalDateTime.now());
        return repo.save(patient);
    }

    public Patient saveOrUpdate(Patient patient) {
        String normalized = normalizeDocument(patient.getCpf());
        if (normalized == null) {
            throw new IllegalArgumentException("Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente");
        }
        if (patient.getName() == null || patient.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Nome do paciente é obrigatório");
        }
        Patient existing = repo.findById(normalized).orElse(null);
        if (existing != null) {
            existing.setName(patient.getName().trim());
            existing.setBirthDate(patient.getBirthDate());
            existing.setCity(patient.getCity());
            existing.setWard(patient.getWard());
            existing.setBed(patient.getBed());
            existing.setNotes(patient.getNotes());
            return repo.save(existing);
        }
        patient.setCpf(normalized);
        patient.setName(patient.getName().trim());
        return repo.save(patient);
    }
}
