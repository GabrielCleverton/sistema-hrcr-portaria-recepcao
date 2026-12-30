package com.hrcr.portaria.controller;

import com.hrcr.portaria.model.*;
import com.hrcr.portaria.repository.AccessRecordRepository;
import com.hrcr.portaria.service.PatientService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/access")
public class AccessRecordController {
    private final AccessRecordRepository repo;
    private final PatientService patientService;

    public AccessRecordController(AccessRecordRepository repo, PatientService patientService) {
        this.repo = repo;
        this.patientService = patientService;
    }

    @GetMapping
    public List<AccessRecord> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) PersonType type,
            @RequestParam(required = false) String patientCpf) {
        LocalDateTime start = (from != null ? from : LocalDate.now().minusMonths(1)).atStartOfDay();
        LocalDateTime end = (to != null ? to : LocalDate.now()).plusDays(1).atStartOfDay();
        String cpf = PatientService.normalizeDocument(patientCpf);
        if (cpf != null && type != null) return repo.findByPatientCpfAndPersonTypeAndEntryTimeBetweenOrderByEntryTimeDesc(cpf, type, start, end);
        if (cpf != null) return repo.findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(cpf, start, end);
        if (type != null) return repo.findByPersonTypeAndEntryTimeBetweenOrderByEntryTimeDesc(type, start, end);
        return repo.findByEntryTimeBetweenOrderByEntryTimeDesc(start, end);
    }

    @PostMapping
    public AccessRecord create(@RequestBody AccessRecord r) {
        r.setId(null);
        if (r.getEntryTime() == null) r.setEntryTime(LocalDateTime.now());
        r.setStatus(AccessStatus.DENTRO);
        if (r.getPatientCpf() != null && !r.getPatientCpf().trim().isEmpty()) {
            String cpf = PatientService.normalizeDocument(r.getPatientCpf());
            if (cpf == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente.");
            r.setPatientCpf(cpf);
            patientService.upsert(cpf, r.getPatientName());
        }
        // Fornecedor empresa: o CNPJ precisa ter exatamente os 14 números.
        if (r.getPersonType() == PersonType.FORNECEDOR && r.isCompany()) {
            String digits = r.getDocument() == null ? "" : r.getDocument().replaceAll("\\D", "");
            if (digits.length() != 14) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CNPJ inválido: informe os 14 números do CNPJ da empresa fornecedora.");
            }
            r.setDocument(digits);
        } else if (r.getDocument() != null) {
            r.setDocument(r.getDocument().trim());
        }
        // Credencial: o sistema gera o número de protocolo; não é digitado pelo usuário.
        r.setBadgeNumber(null);
        AccessRecord saved = repo.save(r);
        saved.setBadgeNumber(buildProtocol(saved));
        return repo.save(saved);
    }

    /** Número de protocolo único da credencial, no formato PRT-AAAAMMDD-0000 (sequencial pelo id). */
    private String buildProtocol(AccessRecord r) {
        LocalDateTime t = r.getEntryTime() != null ? r.getEntryTime() : LocalDateTime.now();
        String date = t.format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        return String.format("PRT-%s-%04d", date, r.getId());
    }

    @PutMapping("/{id}/exit")
    public AccessRecord markExit(@PathVariable Long id) {
        AccessRecord r = repo.findById(id).orElseThrow(() -> new RuntimeException("Registro não encontrado"));
        r.setExitTime(LocalDateTime.now());
        r.setStatus(AccessStatus.SAIU);
        return repo.save(r);
    }

    /** Exclui um acesso (ou visita) já registrado. */
    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id) {
        AccessRecord r = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registro de acesso não encontrado."));
        repo.delete(r);
        Map<String, Object> m = new LinkedHashMap<String, Object>();
        m.put("deleted", true);
        m.put("id", id);
        return m;
    }
}
