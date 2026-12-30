package com.hrcr.portaria.model;

import javax.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
public class AccessRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Enumerated(EnumType.STRING)
    private PersonType personType;
    private String personName;
    private String document;
    private String patientName;
    private String patientCpf;
    private String sector;
    private String bed;
    private String destination;
    private boolean urgency;
    private String badgeNumber;
    private String notes;
    private LocalDateTime entryTime;
    private LocalDateTime exitTime;
    @Enumerated(EnumType.STRING)
    private AccessStatus status = AccessStatus.DENTRO;
    private boolean exceptionCase;
    @Enumerated(EnumType.STRING)
    private Authorizer authorizedBy = Authorizer.NAO_APLICAVEL;
    private String exceptionReason;
    private String registeredBy;
    /** Fornecedor: indica se o acesso é de empresa (CNPJ em document) ou de pessoa física. */
    private boolean company;
    /** Autoridade: cargo, órgão ou função. */
    private String role;

    @PrePersist
    public void prePersist() { if (entryTime == null) entryTime = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public PersonType getPersonType() { return personType; }
    public void setPersonType(PersonType personType) { this.personType = personType; }
    public String getPersonName() { return personName; }
    public void setPersonName(String personName) { this.personName = personName; }
    public String getDocument() { return document; }
    public void setDocument(String document) { this.document = document; }
    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }
    public String getPatientCpf() { return patientCpf; }
    public void setPatientCpf(String patientCpf) { this.patientCpf = patientCpf; }
    public String getSector() { return sector; }
    public void setSector(String sector) { this.sector = sector; }
    public String getBed() { return bed; }
    public void setBed(String bed) { this.bed = bed; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public boolean isUrgency() { return urgency; }
    public void setUrgency(boolean urgency) { this.urgency = urgency; }
    public String getBadgeNumber() { return badgeNumber; }
    public void setBadgeNumber(String badgeNumber) { this.badgeNumber = badgeNumber; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public LocalDateTime getEntryTime() { return entryTime; }
    public void setEntryTime(LocalDateTime entryTime) { this.entryTime = entryTime; }
    public LocalDateTime getExitTime() { return exitTime; }
    public void setExitTime(LocalDateTime exitTime) { this.exitTime = exitTime; }
    public AccessStatus getStatus() { return status; }
    public void setStatus(AccessStatus status) { this.status = status; }
    public boolean isExceptionCase() { return exceptionCase; }
    public void setExceptionCase(boolean exceptionCase) { this.exceptionCase = exceptionCase; }
    public Authorizer getAuthorizedBy() { return authorizedBy; }
    public void setAuthorizedBy(Authorizer authorizedBy) { this.authorizedBy = authorizedBy; }
    public String getExceptionReason() { return exceptionReason; }
    public void setExceptionReason(String exceptionReason) { this.exceptionReason = exceptionReason; }
    public String getRegisteredBy() { return registeredBy; }
    public void setRegisteredBy(String registeredBy) { this.registeredBy = registeredBy; }
    public boolean isCompany() { return company; }
    public void setCompany(boolean company) { this.company = company; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
}
