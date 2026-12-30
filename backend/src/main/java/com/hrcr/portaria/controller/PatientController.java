package com.hrcr.portaria.controller;

import com.hrcr.portaria.model.*;
import com.hrcr.portaria.repository.*;
import com.hrcr.portaria.service.PatientService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/patients")
public class PatientController {
    private final PatientRepository repo;
    private final PatientService service;
    private final AccessRecordRepository accessRepo;
    private final CompanionRepository companionRepo;
    private final CompanionSwapRepository swapRepo;
    private final OccurrenceRepository occurrenceRepo;

    public PatientController(PatientRepository repo, PatientService service, AccessRecordRepository accessRepo,
                             CompanionRepository companionRepo, CompanionSwapRepository swapRepo,
                             OccurrenceRepository occurrenceRepo) {
        this.repo = repo;
        this.service = service;
        this.accessRepo = accessRepo;
        this.companionRepo = companionRepo;
        this.swapRepo = swapRepo;
        this.occurrenceRepo = occurrenceRepo;
    }

    /** Busca por CPF (com ou sem máscara) ou por nome. */
    @GetMapping
    public List<Patient> search(@RequestParam(required = false) String q) {
        String term = q == null ? "" : q.trim();
        if (term.isEmpty()) return repo.findTop50ByOrderByUpdatedAtDesc();
        String digits = term.replaceAll("\\D", "");
        if (!digits.isEmpty()) {
            return repo.findTop50ByCpfContainingOrNameContainingIgnoreCaseOrderByNameAsc(digits, term);
        }
        return repo.findTop50ByNameContainingIgnoreCaseOrderByNameAsc(term);
    }

    @GetMapping("/{cpf}")
    public Patient get(@PathVariable String cpf) {
        String normalized = PatientService.normalizeDocument(cpf);
        if (normalized == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente.");
        return repo.findById(normalized)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente não encontrado para o CPF/CNS informado."));
    }

    /** Cria ou atualiza o cadastro do paciente (chave primária = CPF ou CNS). */
    @PostMapping
    public Patient save(@RequestBody Patient patient) {
        try {
            return service.saveOrUpdate(patient);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    /**
     * Exclui o paciente e todos os registros de portaria vinculados ao seu CPF/CNS
     * (acessos, acompanhantes, trocas e ocorrências).
     */
    @DeleteMapping("/{cpf}")
    @Transactional
    public Map<String, Object> delete(@PathVariable String cpf) {
        String normalized = PatientService.normalizeDocument(cpf);
        if (normalized == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente.");
        if (!repo.existsById(normalized)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente não encontrado para o CPF/CNS informado.");
        }
        swapRepo.deleteByPatientCpf(normalized);
        occurrenceRepo.deleteByPatientCpf(normalized);
        companionRepo.deleteByPatientCpf(normalized);
        accessRepo.deleteByPatientCpf(normalized);
        repo.deleteById(normalized);
        Map<String, Object> m = new LinkedHashMap<String, Object>();
        m.put("deleted", true);
        m.put("patientCpf", normalized);
        return m;
    }

    /**
     * Relatório completo do paciente: cadastro, acessos, acompanhantes, trocas e
     * ocorrências vinculadas ao CPF, com filtro opcional de período.
     */
    @GetMapping("/{cpf}/report")
    public Map<String, Object> report(
            @PathVariable String cpf,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        String normalized = PatientService.normalizeDocument(cpf);
        if (normalized == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente.");
        Patient patient = repo.findById(normalized)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente não encontrado para o CPF/CNS informado."));

        LocalDate startDate = from != null ? from : LocalDate.of(2000, 1, 1);
        LocalDate endDate = to != null ? to : LocalDate.now();
        if (endDate.isBefore(startDate)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A data final não pode ser anterior à data inicial.");
        }
        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.plusDays(1).atStartOfDay();

        List<AccessRecord> accesses = new ArrayList<AccessRecord>(accessRepo.findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(normalized, start, end));
        List<Companion> companions = new ArrayList<Companion>(companionRepo.findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(normalized, start, end));
        List<CompanionSwap> swaps = new ArrayList<CompanionSwap>(swapRepo.findByPatientCpfAndSwapTimeBetweenOrderBySwapTimeDesc(normalized, start, end));
        List<Occurrence> occurrences = new ArrayList<Occurrence>(occurrenceRepo.findByPatientCpfAndDateTimeBetweenOrderByDateTimeDesc(normalized, start, end));

        // Compatibilidade com registros antigos (anteriores ao vínculo por CPF):
        // inclui registros sem patientCpf cujo nome do paciente coincide com o cadastro.
        String name = patient.getName() == null ? "" : patient.getName().trim();
        if (!name.isEmpty()) {
            Set<Long> accessIds = new HashSet<Long>();
            for (AccessRecord a : accesses) accessIds.add(a.getId());
            for (AccessRecord a : accessRepo.findByEntryTimeBetweenOrderByEntryTimeDesc(start, end)) {
                if (a.getPatientCpf() == null && a.getPatientName() != null && a.getPatientName().trim().equalsIgnoreCase(name) && accessIds.add(a.getId())) {
                    accesses.add(a);
                }
            }
            Set<Long> companionIds = new HashSet<Long>();
            for (Companion c : companions) companionIds.add(c.getId());
            for (Companion c : companionRepo.findByEntryTimeBetweenOrderByEntryTimeDesc(start, end)) {
                if (c.getPatientCpf() == null && c.getPatientName() != null && c.getPatientName().trim().equalsIgnoreCase(name) && companionIds.add(c.getId())) {
                    companions.add(c);
                }
            }
            Set<Long> swapIds = new HashSet<Long>();
            for (CompanionSwap s : swaps) swapIds.add(s.getId());
            for (CompanionSwap s : swapRepo.findBySwapTimeBetweenOrderBySwapTimeDesc(start, end)) {
                if (s.getPatientCpf() == null && s.getPatientName() != null && s.getPatientName().trim().equalsIgnoreCase(name) && swapIds.add(s.getId())) {
                    swaps.add(s);
                }
            }
        }

        // Fornecedores e autoridades ficam fora do relatório do paciente e são
        // contabilizados à parte no relatório do período.
        accesses.removeIf(a -> a.getPersonType() == PersonType.FORNECEDOR || a.getPersonType() == PersonType.AUTORIDADE);

        Map<String, Object> m = new LinkedHashMap<String, Object>();
        m.put("patient", patient);
        m.put("from", startDate.toString());
        m.put("to", endDate.toString());
        m.put("accesses", accesses);
        m.put("companions", companions);
        m.put("swaps", swaps);
        m.put("occurrences", occurrences);
        m.put("totalAccesses", accesses.size());
        m.put("totalCompanions", companions.size());
        m.put("totalSwaps", swaps.size());
        m.put("totalOccurrences", occurrences.size());
        m.put("activeCompanions", companions.stream().filter(Companion::isActive).count());

        LocalDateTime last = null;
        for (AccessRecord a : accesses) if (a.getEntryTime() != null && (last == null || a.getEntryTime().isAfter(last))) last = a.getEntryTime();
        for (Companion c : companions) if (c.getEntryTime() != null && (last == null || c.getEntryTime().isAfter(last))) last = c.getEntryTime();
        for (CompanionSwap s : swaps) if (s.getSwapTime() != null && (last == null || s.getSwapTime().isAfter(last))) last = s.getSwapTime();
        for (Occurrence o : occurrences) if (o.getDateTime() != null && (last == null || o.getDateTime().isAfter(last))) last = o.getDateTime();
        m.put("lastMovement", last);

        return m;
    }
}
