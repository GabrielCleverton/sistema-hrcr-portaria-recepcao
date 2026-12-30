package com.hrcr.portaria.repository;
import com.hrcr.portaria.model.Companion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
public interface CompanionRepository extends JpaRepository<Companion, Long> {
    List<Companion> findByEntryTimeBetweenOrderByEntryTimeDesc(LocalDateTime start, LocalDateTime end);
    List<Companion> findByActiveTrueOrderByEntryTimeDesc();
    List<Companion> findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(String patientCpf, LocalDateTime start, LocalDateTime end);
    List<Companion> findByPatientCpfOrderByEntryTimeDesc(String patientCpf);
    List<Companion> findByPatientCpfAndActiveTrueOrderByEntryTimeDesc(String patientCpf);
    Companion findFirstByPatientCpfOrderByEntryTimeDescIdDesc(String patientCpf);
    long countByPatientCpfAndActiveTrue(String patientCpf);
    void deleteByPatientCpf(String patientCpf);
}
