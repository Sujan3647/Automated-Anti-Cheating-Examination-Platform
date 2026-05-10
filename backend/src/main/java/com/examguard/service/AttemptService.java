package com.examguard.service;

import com.examguard.dto.SubmitExamRequest;
import com.examguard.entity.*;
import com.examguard.repository.AttemptRepository;
import com.examguard.repository.QuestionRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AttemptService {

    private final AttemptRepository attemptRepository;
    private final QuestionRepository questionRepository;
    private final ExamService examService;
    private final ActivityLogService logService;
    private final ObjectMapper objectMapper;

    @Transactional
    public Attempt startExam(Long examId, User student) {
        Exam exam = examService.getExamById(examId);

        if (!exam.isActive()) {
            throw new RuntimeException("This exam is not currently active");
        }

        if (attemptRepository.existsByStudentIdAndExamId(student.getId(), examId)) {
            // Check if there's an in-progress attempt
            var existing = attemptRepository.findByStudentIdAndExamIdAndStatus(
                    student.getId(), examId, Attempt.AttemptStatus.IN_PROGRESS);
            if (existing.isPresent()) {
                return existing.get();
            }
            throw new RuntimeException("You have already attempted this exam");
        }

        Attempt attempt = Attempt.builder()
                .student(student)
                .exam(exam)
                .startTime(LocalDateTime.now())
                .status(Attempt.AttemptStatus.IN_PROGRESS)
                .totalMarks(exam.getTotalMarks())
                .warningsCount(0)
                .build();

        Attempt saved = attemptRepository.save(attempt);

        logService.log(student, saved.getId(), "EXAM_STARTED",
                "Student started exam: " + exam.getTitle(), null);

        return saved;
    }

    @Transactional
    public Attempt submitExam(Long attemptId, SubmitExamRequest request, User student) {
        Attempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Attempt not found"));

        if (!attempt.getStudent().getId().equals(student.getId())) {
            throw new RuntimeException("This is not your attempt");
        }

        if (attempt.getStatus() != Attempt.AttemptStatus.IN_PROGRESS) {
            throw new RuntimeException("This exam has already been submitted");
        }

        // Calculate score
        List<Question> questions = questionRepository.findByExamIdOrderByOrderNumberAsc(
                attempt.getExam().getId());
        int score = 0;

        for (Question question : questions) {
            String studentAnswer = request.getAnswers().get(question.getId());
            if (studentAnswer != null && studentAnswer.equalsIgnoreCase(question.getCorrectAnswer())) {
                score += question.getMarks();
            }
        }

        attempt.setScore(score);
        attempt.setEndTime(LocalDateTime.now());
        attempt.setStatus(Attempt.AttemptStatus.COMPLETED);

        try {
            attempt.setAnswersJson(objectMapper.writeValueAsString(request.getAnswers()));
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Error processing answers");
        }

        Attempt saved = attemptRepository.save(attempt);

        logService.log(student, saved.getId(), "EXAM_SUBMITTED",
                "Student submitted exam. Score: " + score + "/" + attempt.getTotalMarks(), null);

        return saved;
    }

    @Transactional(readOnly = true)
    public List<Attempt> getStudentAttempts(Long studentId) {
        return attemptRepository.findByStudentId(studentId);
    }

    @Transactional(readOnly = true)
    public List<Attempt> getExamAttempts(Long examId) {
        return attemptRepository.findByExamId(examId);
    }

    @Transactional
    public Attempt addWarning(Long attemptId, String reason, User student) {
        Attempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Attempt not found"));

        attempt.setWarningsCount(attempt.getWarningsCount() + 1);

        logService.log(student, attemptId, "WARNING",
                "Warning #" + attempt.getWarningsCount() + ": " + reason, null);

        // Auto-terminate after 3 warnings
        if (attempt.getWarningsCount() >= 3) {
            attempt.setStatus(Attempt.AttemptStatus.TERMINATED);
            attempt.setEndTime(LocalDateTime.now());
            attempt.setScore(0);
            logService.log(student, attemptId, "EXAM_TERMINATED",
                    "Exam auto-terminated after 3 warnings", null);
        }

        return attemptRepository.save(attempt);
    }

    @Transactional
    public Attempt flagAttempt(Long attemptId, String reason) {
        Attempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Attempt not found"));
        attempt.setStatus(Attempt.AttemptStatus.FLAGGED);
        logService.log(attempt.getStudent(), attemptId, "FLAGGED", reason, null);
        return attemptRepository.save(attempt);
    }
}
