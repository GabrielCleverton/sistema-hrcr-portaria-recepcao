package com.hrcr.portaria.repository;
import com.hrcr.portaria.model.CompanionSwap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
public interface CompanionSwapRepository extends JpaRepository<CompanionSwap, Long> {
    List<CompanionSwap> findBySwapTimeBetweenOrderBySwapTimeDesc(LocalDateTime start, LocalDateTime end);
    List<CompanionSwap> findByPatientCpfAndSwapTimeBetweenOrderBySwapTimeDesc(String patientCpf, LocalDateTime start, LocalDateTime end);
    List<CompanionSwap> findByPatientCpfOrderBySwapTimeDesc(String patientCpf);
    CompanionSwap findFirstByPatientCpfOrderBySwapTimeDescIdDesc(String patientCpf);

    @Query("select coalesce(max(s.swapNumber), 0) from CompanionSwap s where s.patientCpf = :patientCpf")
    Integer maxSwapNumberByPatientCpf(@Param("patientCpf") String patientCpf);

    @Query("select coalesce(max(s.swapNumber), 0) from CompanionSwap s")
    Integer maxSwapNumber();

    void deleteByPatientCpf(String patientCpf);
}
