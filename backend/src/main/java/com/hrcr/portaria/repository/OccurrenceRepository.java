package com.hrcr.portaria.repository;
import com.hrcr.portaria.model.Occurrence;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
public interface OccurrenceRepository extends JpaRepository<Occurrence, Long> {
    List<Occurrence> findByDateTimeBetweenOrderByDateTimeDesc(LocalDateTime start, LocalDateTime end);
    List<Occurrence> findByPatientCpfAndDateTimeBetweenOrderByDateTimeDesc(String patientCpf, LocalDateTime start, LocalDateTime end);
    List<Occurrence> findByPatientCpfOrderByDateTimeDesc(String patientCpf);
    void deleteByPatientCpf(String patientCpf);
}
