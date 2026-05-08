package com.examguard.repository;

import com.examguard.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByExamIdOrderByOrderNumberAsc(Long examId);
    int countByExamId(Long examId);
}
