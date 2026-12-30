package com.hrcr.portaria.controller;

import com.hrcr.portaria.model.Occurrence;
import com.hrcr.portaria.repository.OccurrenceRepository;
import com.hrcr.portaria.service.PatientService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.util.List;

@RestController
@RequestMapping("/api/occurrences")
public class OccurrenceController {
    private final OccurrenceRepository repo;

    public OccurrenceController(OccurrenceRepository repo) { this.repo = repo; }

    @GetMapping
    public List<Occurrence> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String patientCpf) {
        LocalDateTime start = (from != null ? from : LocalDate.now().minusMonths(1)).atStartOfDay();
        LocalDateTime end = (to != null ? to : LocalDate.now()).plusDays(1).atStartOfDay();
        String cpf = PatientService.normalizeDocument(patientCpf);
        if (cpf != null) return repo.findByPatientCpfAndDateTimeBetweenOrderByDateTimeDesc(cpf, start, end);
        return repo.findByDateTimeBetweenOrderByDateTimeDesc(start, end);
    }

    @PostMapping
    public Occurrence create(@RequestBody Occurrence o) {
        o.setId(null);
        if (o.getDateTime() == null) o.setDateTime(LocalDateTime.now());
        if (o.getPatientCpf() != null && !o.getPatientCpf().trim().isEmpty()) {
            String cpf = PatientService.normalizeDocument(o.getPatientCpf());
            if (cpf == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o CPF (11 dígitos) ou o CNS (15 dígitos) do paciente.");
            o.setPatientCpf(cpf);
        }
        return repo.save(o);
    }
}
