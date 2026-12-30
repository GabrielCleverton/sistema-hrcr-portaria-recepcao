package com.hrcr.portaria.model;

import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
public class CompanionSwap {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String patientName;
    private String patientCpf;
    private String ward;
    private String bed;
    private String outgoingCompanion;
    private String incomingCompanion;
    private String incomingDocument;
    private String incomingDocumentType = "CPF";
    private String incomingContact;
    private Integer swapNumber;
    private LocalDateTime swapTime;
    @Enumerated(EnumType.STRING)
    private SwapWindow swapWindow;
    private boolean exceptionCase;
    @Enumerated(EnumType.STRING)
    private Authorizer authorizedBy = Authorizer.NAO_APLICAVEL;
    private String reason;
    private String notes;

    @PrePersist
    public void prePersist() { if (swapTime == null) swapTime = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }
    public String getPatientCpf() { return patientCpf; }
    public void setPatientCpf(String patientCpf) { this.patientCpf = patientCpf; }
    public String getWard() { return ward; }
    public void setWard(String ward) { this.ward = ward; }
    public String getBed() { return bed; }
    public void setBed(String bed) { this.bed = bed; }
    public String getOutgoingCompanion() { return outgoingCompanion; }
    public void setOutgoingCompanion(String outgoingCompanion) { this.outgoingCompanion = outgoingCompanion; }
    public String getIncomingCompanion() { return incomingCompanion; }
    public void setIncomingCompanion(String incomingCompanion) { this.incomingCompanion = incomingCompanion; }
    public String getIncomingDocument() { return incomingDocument; }
    public void setIncomingDocument(String incomingDocument) { this.incomingDocument = incomingDocument; }
    public String getIncomingDocumentType() { return incomingDocumentType; }
    public void setIncomingDocumentType(String incomingDocumentType) { this.incomingDocumentType = incomingDocumentType; }
    public String getIncomingContact() { return incomingContact; }
    public void setIncomingContact(String incomingContact) { this.incomingContact = incomingContact; }
    public Integer getSwapNumber() { return swapNumber; }
    public void setSwapNumber(Integer swapNumber) { this.swapNumber = swapNumber; }
    public LocalDateTime getSwapTime() { return swapTime; }
    public void setSwapTime(LocalDateTime swapTime) { this.swapTime = swapTime; }
    public SwapWindow getSwapWindow() { return swapWindow; }
    public void setSwapWindow(SwapWindow swapWindow) { this.swapWindow = swapWindow; }
    public boolean isExceptionCase() { return exceptionCase; }
    public void setExceptionCase(boolean exceptionCase) { this.exceptionCase = exceptionCase; }
    public Authorizer getAuthorizedBy() { return authorizedBy; }
    public void setAuthorizedBy(Authorizer authorizedBy) { this.authorizedBy = authorizedBy; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
