package com.hrcr.portaria.controller;

import com.hrcr.portaria.model.Companion;
import com.hrcr.portaria.model.CompanionSwap;
import com.hrcr.portaria.repository.CompanionRepository;
import com.hrcr.portaria.repository.CompanionSwapRepository;
import com.hrcr.portaria.service.PatientService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/companions")
public class CompanionController {
    private final CompanionRepository repo;
    private final CompanionSwapRepository swapRepo;
    private final PatientService patientService;

    public CompanionController(CompanionRepository repo, CompanionSwapRepository swapRepo, PatientService patientService) {
        this.repo = repo;
        this.swapRepo = swapRepo;
        this.patientService = patientService;
    }

    private static String normalizeDocType(String type) {
        return "RG".equalsIgnoreCase(type == null ? "" : type.trim()) ? "RG" : "CPF";
    }

    private static String normalizeDocumentValue(String type, String document) {
        if (document == null) return null;
        if ("CPF".equals(type)) {
            String digits = document.replaceAll("\\D", "");
            return digits.isEmpty() ? null : digits;
        }
        String trimmed = document.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @GetMapping
    public List<Companion> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String patientCpf) {
        if (Boolean.TRUE.equals(active)) return repo.findByActiveTrueOrderByEntryTimeDesc();
        LocalDateTime start = (from != null ? from : LocalDate.now().minusMonths(1)).atStartOfDay();
        LocalDateTime end = (to != null ? to : LocalDate.now()).plusDays(1).atStartOfDay();
        String cpf = PatientService.normalizeDocument(patientCpf);
        if (cpf != null) return repo.findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(cpf, start, end);
        return repo.findByEntryTimeBetweenOrderByEntryTimeDesc(start, end);
    }

    /**
     * Último acompanhante registrado do paciente (usado como padrão em "quem sai").
     * Considera o cadastro de acompanhantes e, para registros antigos, a última troca.
     */
    @GetMapping("/latest")
    public Map<String, Object> latest(@RequestParam String patientCpf) {
        Map<String, Object> m = new LinkedHashMap<String, Object>();
        String cpf = PatientService.normalizeDocument(patientCpf);
        if (cpf == null) return m;
        Companion c = repo.findFirstByPatientCpfOrderByEntryTimeDescIdDesc(cpf);
        CompanionSwap lastSwap = swapRepo.findFirstByPatientCpfOrderBySwapTimeDescIdDesc(cpf);
        boolean swapIsNewer = lastSwap != null && lastSwap.getIncomingCompanion() != null
                && !lastSwap.getIncomingCompanion().trim().isEmpty()
                && (c == null || c.getEntryTime() == null
                    || (lastSwap.getSwapTime() != null && lastSwap.getSwapTime().isAfter(c.getEntryTime())));
        if (swapIsNewer) {
            m.put("companionName", lastSwap.getIncomingCompanion());
            m.put("companionDocument", lastSwap.getIncomingDocument());
            m.put("companionDocumentType", normalizeDocType(lastSwap.getIncomingDocumentType()));
            m.put("contact", lastSwap.getIncomingContact());
            m.put("ward", lastSwap.getWard());
            m.put("bed", lastSwap.getBed());
            m.put("patientCpf", cpf);
            m.put("patientName", lastSwap.getPatientName());
            m.put("source", "swap");
            return m;
        }
        if (c == null) return m;
        m.put("id", c.getId());
        m.put("companionName", c.getCompanionName());
        m.put("companionDocument", c.getCompanionDocument());
        m.put("companionDocumentType", normalizeDocType(c.getCompanionDocumentType()));
        m.put("contact", c.getContact());
        m.put("ward", c.getWard());
        m.put("bed", c.getBed());
        m.put("patientCpf", c.getPatientCpf());
        m.put("patientName", c.getPatientName());
        m.put("source", "companion");
        return m;
    }

    @PostMapping
    public Companion create(@RequestBody Companion c) {
        c.setId(null);
        c.setActive(true);
        if (c.getEntryTime() == null) c.setEntryTime(LocalDateTime.now());
        if (c.getEntryDate() == null) c.setEntryDate(LocalDate.now());
        String docType = normalizeDocType(c.getCompanionDocumentType());
        c.setCompanionDocumentType(docType);
        c.setCompanionDocument(normalizeDocumentValue(docType, c.getCompanionDocument()));
        if (c.getPatientCpf() != null && !c.getPatientCpf().trim().isEmpty()) {
            String cpf = PatientService.normalizeDocument(c.getPatientCpf());
            if (cpf == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente.");
            c.setPatientCpf(cpf);
            patientService.upsert(cpf, c.getPatientName());
        }
        return repo.save(c);
    }

    @PutMapping("/{id}/checkout")
    public Companion checkout(@PathVariable Long id) {
        Companion c = repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Acompanhante não encontrado"));
        c.setActive(false);
        c.setExitTime(LocalDateTime.now());
        return repo.save(c);
    }
}
