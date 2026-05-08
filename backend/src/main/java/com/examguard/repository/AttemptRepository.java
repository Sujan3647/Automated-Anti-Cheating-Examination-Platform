package com.examguard.repository;

import com.examguard.entity.Attempt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {
    List<Attempt> findByStudentId(Long studentId);
    List<Attempt> findByExamId(Long examId);
    Optional<Attempt> findByStudentIdAndExamIdAndStatus(Long studentId, Long examId, Attempt.AttemptStatus status);
    boolean existsByStudentIdAndExamId(Long studentId, Long examId);
    List<Attempt> findByExamIdAndStatus(Long examId, Attempt.AttemptStatus status);
}
