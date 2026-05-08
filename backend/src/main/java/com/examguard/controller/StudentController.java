package com.examguard.controller;

import com.examguard.dto.*;
import com.examguard.entity.*;
import com.examguard.repository.UserRepository;
import com.examguard.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/student")
@PreAuthorize("hasRole('STUDENT')")
@RequiredArgsConstructor
public class StudentController {

    private final AuthService authService;
    private final ExamService examService;
    private final QuestionService questionService;
    private final AttemptService attemptService;
    private final ActivityLogService logService;
    private final UserRepository userRepository;

    @GetMapping("/exams")
    public ResponseEntity<?> getAvailableExams() {
        try {
            List<Exam> exams = examService.getActiveExams();
            List<Map<String, Object>> examList = exams.stream().map(exam -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", exam.getId());
                map.put("title", exam.getTitle());
                map.put("description", exam.getDescription());
                map.put("durationMinutes", exam.getDurationMinutes());
                map.put("totalMarks", exam.getTotalMarks());
                map.put("facultyName", exam.getFaculty().getName());
                map.put("startTime", exam.getStartTime());
                map.put("endTime", exam.getEndTime());
                return map;
            }).collect(Collectors.toList());
            return ResponseEntity.ok(ApiResponse.success("Active exams", examList));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PostMapping("/exams/{examId}/start")
    public ResponseEntity<?> startExam(@PathVariable Long examId) {
        try {
            User student = authService.getCurrentUser();
            Attempt attempt = attemptService.startExam(examId, student);

            // Get questions without correct answers
            List<Question> questions = questionService.getExamQuestions(examId);
            List<Map<String, Object>> questionList = questions.stream().map(q -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", q.getId());
                map.put("type", q.getType().name());
                map.put("questionText", q.getQuestionText());
                map.put("optionA", q.getOptionA());
                map.put("optionB", q.getOptionB());
                map.put("optionC", q.getOptionC());
                map.put("optionD", q.getOptionD());
                map.put("marks", q.getMarks());
                map.put("orderNumber", q.getOrderNumber());
                // NOTE: correctAnswer is NOT sent to students
                return map;
            }).collect(Collectors.toList());

            Map<String, Object> response = new HashMap<>();
            response.put("attemptId", attempt.getId());
            response.put("examId", examId);
            response.put("examTitle", attempt.getExam().getTitle());
            response.put("durationMinutes", attempt.getExam().getDurationMinutes());
            response.put("totalMarks", attempt.getTotalMarks());
            response.put("questions", questionList);
            response.put("startTime", attempt.getStartTime());

            return ResponseEntity.ok(ApiResponse.success("Exam started", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PostMapping("/attempts/{attemptId}/submit")
    public ResponseEntity<?> submitExam(@PathVariable Long attemptId,
                                         @Valid @RequestBody SubmitExamRequest request) {
        try {
            User student = authService.getCurrentUser();
            Attempt attempt = attemptService.submitExam(attemptId, request, student);

            Map<String, Object> result = new HashMap<>();
            result.put("attemptId", attempt.getId());
            result.put("score", attempt.getScore());
            result.put("totalMarks", attempt.getTotalMarks());
            result.put("status", attempt.getStatus().name());
            result.put("percentage", attempt.getTotalMarks() > 0 ?
                    String.format("%.1f", attempt.getScore() * 100.0 / attempt.getTotalMarks()) : "0");

            return ResponseEntity.ok(ApiResponse.success("Exam submitted", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PostMapping("/attempts/{attemptId}/warning")
    public ResponseEntity<?> reportWarning(@PathVariable Long attemptId,
                                            @RequestBody Map<String, String> body) {
        try {
            User student = authService.getCurrentUser();
            String reason = body.getOrDefault("reason", "Suspicious activity detected");
            Attempt attempt = attemptService.addWarning(attemptId, reason, student);

            Map<String, Object> response = new HashMap<>();
            response.put("warningsCount", attempt.getWarningsCount());
            response.put("status", attempt.getStatus().name());
            response.put("terminated", attempt.getStatus() == Attempt.AttemptStatus.TERMINATED);

            return ResponseEntity.ok(ApiResponse.success("Warning recorded", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/attempts")
    public ResponseEntity<?> getMyAttempts() {
        try {
            User student = authService.getCurrentUser();
            List<Attempt> attempts = attemptService.getStudentAttempts(student.getId());
            List<Map<String, Object>> results = attempts.stream().map(a -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", a.getId());
                map.put("examTitle", a.getExam().getTitle());
                map.put("startTime", a.getStartTime());
                map.put("endTime", a.getEndTime());
                map.put("score", a.getScore());
                map.put("totalMarks", a.getTotalMarks());
                map.put("status", a.getStatus().name());
                map.put("warningsCount", a.getWarningsCount());
                return map;
            }).collect(Collectors.toList());
            return ResponseEntity.ok(ApiResponse.success("Your attempts", results));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        try {
            User student = authService.getCurrentUser();
            List<Attempt> attempts = attemptService.getStudentAttempts(student.getId());
            List<Exam> activeExams = examService.getActiveExams();

            int totalAttempts = attempts.size();
            int completed = (int) attempts.stream()
                    .filter(a -> a.getStatus() == Attempt.AttemptStatus.COMPLETED).count();
            double avgScore = attempts.stream()
                    .filter(a -> a.getScore() != null && a.getTotalMarks() != null && a.getTotalMarks() > 0)
                    .mapToDouble(a -> a.getScore() * 100.0 / a.getTotalMarks())
                    .average().orElse(0);

            Map<String, Object> dashboard = new HashMap<>();
            dashboard.put("totalAttempts", totalAttempts);
            dashboard.put("completedExams", completed);
            dashboard.put("averageScore", String.format("%.1f", avgScore));
            dashboard.put("availableExams", activeExams.size());
            // Show how many students are in the same class (same faculty)
            long classStudentCount = student.getCreatedByFacultyId() != null
                    ? userRepository.countByCreatedByFacultyId(student.getCreatedByFacultyId())
                    : 0;
            dashboard.put("classStudentCount", classStudentCount);
            dashboard.put("recentAttempts", attempts.stream().limit(5).map(a -> {
                Map<String, Object> map = new HashMap<>();
                map.put("examTitle", a.getExam().getTitle());
                map.put("score", a.getScore());
                map.put("totalMarks", a.getTotalMarks());
                map.put("status", a.getStatus().name());
                return map;
            }).collect(Collectors.toList()));

            return ResponseEntity.ok(ApiResponse.success("Dashboard data", dashboard));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
