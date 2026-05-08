package com.examguard.repository;

import com.examguard.entity.Exam;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExamRepository extends JpaRepository<Exam, Long> {
    List<Exam> findByFacultyId(Long facultyId);
    List<Exam> findByActiveTrue();
    List<Exam> findByFacultyIdOrderByCreatedAtDesc(Long facultyId);
}
