package com.hrcr.portaria.model;

import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Occurrence {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private LocalDateTime dateTime;
    private String sector;
    private String patientCpf;
    private String type; // CONFLITO, FALHA_CREDENCIAL, QUEIXA_PRIVACIDADE, OUTRO
    private String description;
    private String peopleInvolved;
    private String actionTaken;
    private String registeredBy;

    @PrePersist
    public void prePersist() { if (dateTime == null) dateTime = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public LocalDateTime getDateTime() { return dateTime; }
    public void setDateTime(LocalDateTime dateTime) { this.dateTime = dateTime; }
    public String getSector() { return sector; }
    public void setSector(String sector) { this.sector = sector; }
    public String getPatientCpf() { return patientCpf; }
    public void setPatientCpf(String patientCpf) { this.patientCpf = patientCpf; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPeopleInvolved() { return peopleInvolved; }
    public void setPeopleInvolved(String peopleInvolved) { this.peopleInvolved = peopleInvolved; }
    public String getActionTaken() { return actionTaken; }
    public void setActionTaken(String actionTaken) { this.actionTaken = actionTaken; }
    public String getRegisteredBy() { return registeredBy; }
    public void setRegisteredBy(String registeredBy) { this.registeredBy = registeredBy; }
}
