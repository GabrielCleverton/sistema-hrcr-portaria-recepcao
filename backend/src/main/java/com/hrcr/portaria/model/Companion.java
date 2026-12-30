package com.hrcr.portaria.model;

import javax.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
public class Companion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String patientName;
    private String patientCpf;
    private String patientDocument;
    private String city;
    private String ward;
    private String bed;
    private String companionName;
    private String companionDocument;
    private String companionDocumentType = "CPF";
    private String contact;
    private String relationship;
    private Integer age;
    private LocalDate entryDate;
    private LocalDateTime entryTime;
    private boolean active = true;
    private LocalDateTime exitTime;
    private String notes;

    @PrePersist
    public void prePersist() {
        if (entryTime == null) entryTime = LocalDateTime.now();
        if (entryDate == null) entryDate = LocalDate.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }
    public String getPatientCpf() { return patientCpf; }
    public void setPatientCpf(String patientCpf) { this.patientCpf = patientCpf; }
    public String getPatientDocument() { return patientDocument; }
    public void setPatientDocument(String patientDocument) { this.patientDocument = patientDocument; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getWard() { return ward; }
    public void setWard(String ward) { this.ward = ward; }
    public String getBed() { return bed; }
    public void setBed(String bed) { this.bed = bed; }
    public String getCompanionName() { return companionName; }
    public void setCompanionName(String companionName) { this.companionName = companionName; }
    public String getCompanionDocument() { return companionDocument; }
    public void setCompanionDocument(String companionDocument) { this.companionDocument = companionDocument; }
    public String getCompanionDocumentType() { return companionDocumentType; }
    public void setCompanionDocumentType(String companionDocumentType) { this.companionDocumentType = companionDocumentType; }
    public String getContact() { return contact; }
    public void setContact(String contact) { this.contact = contact; }
    public String getRelationship() { return relationship; }
    public void setRelationship(String relationship) { this.relationship = relationship; }
    public Integer getAge() { return age; }
    public void setAge(Integer age) { this.age = age; }
    public LocalDate getEntryDate() { return entryDate; }
    public void setEntryDate(LocalDate entryDate) { this.entryDate = entryDate; }
    public LocalDateTime getEntryTime() { return entryTime; }
    public void setEntryTime(LocalDateTime entryTime) { this.entryTime = entryTime; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getExitTime() { return exitTime; }
    public void setExitTime(LocalDateTime exitTime) { this.exitTime = exitTime; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
