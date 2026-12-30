package com.hrcr.portaria.controller;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/meta")
public class MetaController {
    @GetMapping
    public Map<String, Object> meta() {
        Map<String, Object> m = new LinkedHashMap<String, Object>();
        m.put("personTypes", Arrays.asList("PACIENTE","VISITANTE","ACOMPANHANTE","FORNECEDOR","AUTORIDADE"));
        m.put("authorizers", Arrays.asList("DIRECAO_GERAL","DIRECAO_TECNICA","JURIDICO","EQUIPE_MEDICA_PLANTONISTA","SERVICO_SOCIAL","NAO_APLICAVEL"));
        m.put("sectors", Arrays.asList("CLINICA_MEDICA","CLINICA_CIRURGICA","VERMELHA","UTI","MATERNIDADE","PEDIATRIA","AMBULATORIO","OUTRO"));
        m.put("visitWindows", Arrays.asList("MANHA_14_15","NOITE_19_20","UTI_15_1530","EXCECAO"));
        m.put("swapWindows", Arrays.asList("MANHA_07_09","NOITE_18_20","EXCECAO"));
        m.put("occurrenceTypes", Arrays.asList("CONFLITO","FALHA_CREDENCIAL","QUEIXA_PRIVACIDADE","OUTRO"));
        return m;
    }
}
