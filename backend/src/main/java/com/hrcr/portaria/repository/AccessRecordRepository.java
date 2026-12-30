package com.hrcr.portaria.repository;
import com.hrcr.portaria.model.AccessRecord;
import com.hrcr.portaria.model.PersonType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
public interface AccessRecordRepository extends JpaRepository<AccessRecord, Long> {
    List<AccessRecord> findByEntryTimeBetweenOrderByEntryTimeDesc(LocalDateTime start, LocalDateTime end);
    List<AccessRecord> findByPersonTypeAndEntryTimeBetweenOrderByEntryTimeDesc(PersonType type, LocalDateTime start, LocalDateTime end);
    List<AccessRecord> findByPatientCpfAndEntryTimeBetweenOrderByEntryTimeDesc(String patientCpf, LocalDateTime start, LocalDateTime end);
    List<AccessRecord> findByPatientCpfAndPersonTypeAndEntryTimeBetweenOrderByEntryTimeDesc(String patientCpf, PersonType type, LocalDateTime start, LocalDateTime end);
    List<AccessRecord> findByPatientCpfOrderByEntryTimeDesc(String patientCpf);
    long countByEntryTimeBetween(LocalDateTime start, LocalDateTime end);
    void deleteByPatientCpf(String patientCpf);
}
