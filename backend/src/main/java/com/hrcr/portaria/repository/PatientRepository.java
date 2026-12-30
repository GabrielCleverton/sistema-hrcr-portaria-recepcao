package com.hrcr.portaria.repository;

import com.hrcr.portaria.model.Patient;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PatientRepository extends JpaRepository<Patient, String> {
    List<Patient> findTop50ByCpfContainingOrNameContainingIgnoreCaseOrderByNameAsc(String cpf, String name);
    List<Patient> findTop50ByNameContainingIgnoreCaseOrderByNameAsc(String name);
    List<Patient> findTop50ByOrderByUpdatedAtDesc();
}
