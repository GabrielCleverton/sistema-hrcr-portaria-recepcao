package com.hrcr.portaria.controller;

import com.hrcr.portaria.model.Companion;
import com.hrcr.portaria.model.CompanionSwap;
import com.hrcr.portaria.repository.CompanionRepository;
import com.hrcr.portaria.repository.CompanionSwapRepository;
import com.hrcr.portaria.service.PatientService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/swaps")
public class CompanionSwapController {
    private final CompanionSwapRepository repo;
    private final CompanionRepository companionRepo;
    private final PatientService patientService;

    public CompanionSwapController(CompanionSwapRepository repo, CompanionRepository companionRepo, PatientService patientService) {
        this.repo = repo;
        this.companionRepo = companionRepo;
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
    public List<CompanionSwap> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String patientCpf) {
        LocalDateTime start = (from != null ? from : LocalDate.now().minusMonths(1)).atStartOfDay();
        LocalDateTime end = (to != null ? to : LocalDate.now()).plusDays(1).atStartOfDay();
        String cpf = PatientService.normalizeDocument(patientCpf);
        if (cpf != null) return repo.findByPatientCpfAndSwapTimeBetweenOrderBySwapTimeDesc(cpf, start, end);
        return repo.findBySwapTimeBetweenOrderBySwapTimeDesc(start, end);
    }

    /** Próximo número sequencial da troca (por paciente, somando de um em um). */
    @GetMapping("/next-number")
    public Map<String, Object> nextNumber(@RequestParam(required = false) String patientCpf) {
        String cpf = PatientService.normalizeDocument(patientCpf);
        Integer max = cpf != null ? repo.maxSwapNumberByPatientCpf(cpf) : repo.maxSwapNumber();
        Map<String, Object> m = new LinkedHashMap<String, Object>();
        m.put("next", (max == null ? 0 : max) + 1);
        return m;
    }

    @PostMapping
    @Transactional
    public CompanionSwap create(@RequestBody CompanionSwap s) {
        s.setId(null);
        if (s.getPatientCpf() == null || s.getPatientCpf().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF ou CNS do paciente para registrar a troca.");
        }
        String cpf = PatientService.normalizeDocument(s.getPatientCpf());
        if (cpf == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente.");
        s.setPatientCpf(cpf);
        patientService.upsert(cpf, s.getPatientName());

        if (s.getIncomingCompanion() == null || s.getIncomingCompanion().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o acompanhante que entra.");
        }
        s.setIncomingCompanion(s.getIncomingCompanion().trim());
        if (s.getOutgoingCompanion() != null) s.setOutgoingCompanion(s.getOutgoingCompanion().trim());

        LocalDateTime now = LocalDateTime.now();
        if (s.getSwapTime() == null) s.setSwapTime(now);

        // Número da troca sempre sequencial por paciente (1, 2, 3...).
        Integer max = repo.maxSwapNumberByPatientCpf(cpf);
        int next = (max == null ? 0 : max) + 1;
        s.setSwapNumber(next);

        String docType = normalizeDocType(s.getIncomingDocumentType());
        s.setIncomingDocumentType(docType);
        s.setIncomingDocument(normalizeDocumentValue(docType, s.getIncomingDocument()));

        // Acompanhante que sai: encerra o vínculo ativo correspondente.
        List<Companion> active = companionRepo.findByPatientCpfAndActiveTrueOrderByEntryTimeDesc(cpf);
        String outgoing = s.getOutgoingCompanion();
        for (Companion c : active) {
            boolean noOutgoing = outgoing == null || outgoing.isEmpty();
            boolean matches = c.getCompanionName() != null && c.getCompanionName().trim().equalsIgnoreCase(outgoing);
            if (noOutgoing || matches) {
                c.setActive(false);
                c.setExitTime(s.getSwapTime());
                companionRepo.save(c);
            }
        }

        // Acompanhante que entra: novo registro ativo, que passa a ser o último registrado.
        Companion nc = new Companion();
        nc.setPatientCpf(cpf);
        nc.setPatientName(s.getPatientName());
        nc.setPatientDocument(cpf);
        nc.setWard(s.getWard());
        nc.setBed(s.getBed());
        nc.setCompanionName(s.getIncomingCompanion());
        nc.setCompanionDocument(s.getIncomingDocument());
        nc.setCompanionDocumentType(docType);
        nc.setContact(s.getIncomingContact());
        nc.setEntryDate(s.getSwapTime().toLocalDate());
        nc.setEntryTime(s.getSwapTime());
        nc.setActive(true);
        nc.setNotes("Entrada registrada pela troca nº " + next);
        companionRepo.save(nc);

        return repo.save(s);
    }
}
