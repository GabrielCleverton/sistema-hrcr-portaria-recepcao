package com.hrcr.portaria.model;

import javax.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Cadastro único de paciente. A chave primária é o CPF (11 dígitos) ou o
 * CNS — Cartão Nacional de Saúde (15 dígitos), permitindo localizar o paciente
 * e todos os seus registros de portaria.
 */
@Entity
public class Patient {
    @Id
    private String cpf;
    private String name;
    private LocalDate birthDate;
    private String city;
    /** Enfermaria / setor em que o paciente está internado. */
    private String ward;
    /** Leito do paciente na enfermaria/setor. */
    private String bed;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() { updatedAt = LocalDateTime.now(); }

    @Transient
    public String getDocumentType() { return cpf != null && cpf.length() == 15 ? "CNS" : "CPF"; }
    public String getCpf() { return cpf; }
    public void setCpf(String cpf) { this.cpf = cpf; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public LocalDate getBirthDate() { return birthDate; }
    public void setBirthDate(LocalDate birthDate) { this.birthDate = birthDate; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getWard() { return ward; }
    public void setWard(String ward) { this.ward = ward; }
    public String getBed() { return bed; }
    public void setBed(String bed) { this.bed = bed; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
