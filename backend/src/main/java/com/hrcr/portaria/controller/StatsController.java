package com.hrcr.portaria.controller;

import com.hrcr.portaria.model.*;
import com.hrcr.portaria.repository.*;
import com.hrcr.portaria.service.PatientService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;
import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/stats")
public class StatsController {
    private final AccessRecordRepository accessRepo;
    private final CompanionSwapRepository swapRepo;
    private final OccurrenceRepository occRepo;
    private final CompanionRepository compRepo;

    public StatsController(AccessRecordRepository accessRepo, CompanionSwapRepository swapRepo, OccurrenceRepository occRepo, CompanionRepository compRepo) {
        this.accessRepo = accessRepo; this.swapRepo = swapRepo; this.occRepo = occRepo; this.compRepo = compRepo;
    }

    @GetMapping
    public Map<String, Object> stats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String patientCpf) {
        LocalDateTime start = (from != null ? from : LocalDate.now().withDayOfMonth(1)).atStartOfDay();
        LocalDateTime end = (to != null ? to : LocalDate.now()).plusDays(1).atStartOfDay();
        String cpf = PatientService.normalizeDocument(patientCpf);
        List<AccessRecord> allAccesses = accessRepo.findByEntryTimeBetweenOrderByEntryTimeDesc(start, end);
        List<AccessRecord> scopedAccesses = cpf != null
                ? accessRepo.findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(cpf, start, end)
                : allAccesses;

        // Fornecedores e autoridades são contabilizados separadamente, fora da
        // contagem de pacientes/visitantes/acompanhantes. No relatório de um
        // paciente específico eles não entram.
        List<AccessRecord> externalAccesses = new ArrayList<AccessRecord>();
        if (cpf == null) {
            for (AccessRecord a : allAccesses) {
                if (a.getPersonType() == PersonType.FORNECEDOR || a.getPersonType() == PersonType.AUTORIDADE) {
                    externalAccesses.add(a);
                }
            }
        }
        List<AccessRecord> accesses = new ArrayList<AccessRecord>();
        for (AccessRecord a : scopedAccesses) {
            if (a.getPersonType() != PersonType.FORNECEDOR && a.getPersonType() != PersonType.AUTORIDADE) {
                accesses.add(a);
            }
        }
        List<CompanionSwap> swaps = cpf != null
                ? swapRepo.findByPatientCpfAndSwapTimeBetweenOrderBySwapTimeDesc(cpf, start, end)
                : swapRepo.findBySwapTimeBetweenOrderBySwapTimeDesc(start, end);
        List<Occurrence> occs = cpf != null
                ? occRepo.findByPatientCpfAndDateTimeBetweenOrderByDateTimeDesc(cpf, start, end)
                : occRepo.findByDateTimeBetweenOrderByDateTimeDesc(start, end);
        List<Companion> companions = cpf != null
                ? compRepo.findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(cpf, start, end)
                : compRepo.findByEntryTimeBetweenOrderByEntryTimeDesc(start, end);

        Map<String, Object> m = new LinkedHashMap<String, Object>();
        m.put("from", start.toLocalDate().toString());
        m.put("to", end.minusDays(1).toLocalDate().toString());
        m.put("patientCpf", cpf);
        m.put("visitas14_15", countVisits(accesses, 14, 15));
        m.put("visitas19_20", countVisits(accesses, 19, 20));
        m.put("trocas07_09", countSwaps(swaps, 7, 9, SwapWindow.MANHA_07_09));
        m.put("trocas18_20", countSwaps(swaps, 18, 20, SwapWindow.NOITE_18_20));
        m.put("excecoesVisita", countAccessExceptions(accesses, PersonType.VISITANTE));
        m.put("excecoesTroca", countSwapExceptions(swaps));
        m.put("excecoesDirecaoGeral", countByAuthorizer(accesses, swaps, Authorizer.DIRECAO_GERAL));
        m.put("excecoesDirecaoTecnica", countByAuthorizer(accesses, swaps, Authorizer.DIRECAO_TECNICA));
        m.put("excecoesJuridico", countByAuthorizer(accesses, swaps, Authorizer.JURIDICO));
        m.put("excecoesEquipeMedica", countByAuthorizer(accesses, swaps, Authorizer.EQUIPE_MEDICA_PLANTONISTA));
        m.put("excecoesServicoSocial", countByAuthorizer(accesses, swaps, Authorizer.SERVICO_SOCIAL));
        m.put("ocorrenciasConflito", occs.stream().filter(o -> "CONFLITO".equals(o.getType())).count());
        m.put("falhasCredencial", occs.stream().filter(o -> "FALHA_CREDENCIAL".equals(o.getType())).count());
        m.put("queixasPrivacidade", occs.stream().filter(o -> "QUEIXA_PRIVACIDADE".equals(o.getType())).count());
        m.put("totalAcessos", accesses.size());
        m.put("totalAcompanhantes", companions.size());
        m.put("acompanhantesAtivos", cpf != null
                ? compRepo.countByPatientCpfAndActiveTrue(cpf)
                : compRepo.findByActiveTrueOrderByEntryTimeDesc().size());
        m.put("totalTrocas", swaps.size());

        // Contagem externa (fornecedores e autoridades que entraram no período).
        long fornecedores = externalAccesses.stream().filter(a -> a.getPersonType() == PersonType.FORNECEDOR).count();
        long autoridades = externalAccesses.stream().filter(a -> a.getPersonType() == PersonType.AUTORIDADE).count();
        m.put("totalFornecedores", fornecedores);
        m.put("totalAutoridades", autoridades);
        m.put("fornecedoresEmpresa", externalAccesses.stream().filter(a -> a.getPersonType() == PersonType.FORNECEDOR && a.isCompany()).count());
        m.put("fornecedoresPessoaFisica", externalAccesses.stream().filter(a -> a.getPersonType() == PersonType.FORNECEDOR && !a.isCompany()).count());
        m.put("totalExternos", fornecedores + autoridades);
        return m;
    }

    private long countVisits(List<AccessRecord> list, int fromH, int toH) {
        return list.stream().filter(a -> a.getPersonType() == PersonType.VISITANTE && a.getEntryTime() != null)
                .filter(a -> { int h = a.getEntryTime().getHour(); return h >= fromH && h < (toH == 15 ? 16 : toH + 1); })
                .count();
    }
    /**
     * Contabiliza a troca pela janela declarada no registro (indicador do relatório).
     * Registros antigos sem janela definida usam o horário da troca como fallback.
     */
    private long countSwaps(List<CompanionSwap> list, int fromH, int toH, SwapWindow window) {
        return list.stream().filter(s -> {
            if (s.getSwapWindow() != null) return s.getSwapWindow() == window;
            if (s.getSwapTime() == null) return false;
            int h = s.getSwapTime().getHour();
            return h >= fromH && h < toH + 1;
        }).count();
    }
    private long countAccessExceptions(List<AccessRecord> list, PersonType type) {
        return list.stream().filter(a -> a.isExceptionCase() && a.getPersonType() == type).count();
    }
    private long countSwapExceptions(List<CompanionSwap> list) {
        return list.stream().filter(CompanionSwap::isExceptionCase).count();
    }
    private long countByAuthorizer(List<AccessRecord> accesses, List<CompanionSwap> swaps, Authorizer a) {
        long c1 = accesses.stream().filter(x -> x.isExceptionCase() && x.getAuthorizedBy() == a).count();
        long c2 = swaps.stream().filter(x -> x.isExceptionCase() && x.getAuthorizedBy() == a).count();
        return c1 + c2;
    }
}
