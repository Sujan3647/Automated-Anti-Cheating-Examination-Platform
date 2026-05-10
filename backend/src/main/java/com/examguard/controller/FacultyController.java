package com.examguard.controller;

import com.examguard.dto.*;
import com.examguard.entity.Exam;
import com.examguard.entity.Question;
import com.examguard.entity.User;
import com.examguard.entity.Attempt;
import com.examguard.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/faculty")
@PreAuthorize("hasRole('FACULTY')")
@RequiredArgsConstructor
public class FacultyController {

    private final AuthService authService;
    private final ExamService examService;
    private final QuestionService questionService;
    private final AttemptService attemptService;
    private final ActivityLogService logService;

    @Value("${app.frontend.url}")
    private String appFrontendUrl;

    // ========== EXAM ENDPOINTS ==========

    @PostMapping("/exams")
    public ResponseEntity<?> createExam(@Valid @RequestBody ExamRequest request) {
        try {
            User faculty = authService.getCurrentUser();
            Exam exam = examService.createExam(request, faculty);
            return ResponseEntity.ok(ApiResponse.success("Exam created successfully", toExamMap(exam)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/exams")
    public ResponseEntity<?> getMyExams() {
        try {
            User faculty = authService.getCurrentUser();
            List<Exam> exams = examService.getFacultyExams(faculty.getId());
            List<Map<String, Object>> examList = exams.stream()
                    .map(this::toExamMap)
                    .collect(Collectors.toList());
            return ResponseEntity.ok(ApiResponse.success("Exams retrieved", examList));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/exams/{id}")
    public ResponseEntity<?> getExam(@PathVariable Long id) {
        try {
            Map<String, Object> details = examService.getExamDetails(id);
            Exam exam = (Exam) details.get("exam");
            @SuppressWarnings("unchecked")
            List<Question> questions = (List<Question>) details.get("questions");

            Map<String, Object> response = toExamMap(exam);
            response.put("questions", questions.stream().map(this::toQuestionMap).collect(Collectors.toList()));
            response.put("questionCount", details.get("questionCount"));

            return ResponseEntity.ok(ApiResponse.success("Exam details retrieved", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/exams/{id}")
    public ResponseEntity<?> updateExam(@PathVariable Long id, @Valid @RequestBody ExamRequest request) {
        try {
            User faculty = authService.getCurrentUser();
            Exam exam = examService.updateExam(id, request, faculty);
            return ResponseEntity.ok(ApiResponse.success("Exam updated", toExamMap(exam)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @DeleteMapping("/exams/{id}")
    public ResponseEntity<?> deleteExam(@PathVariable Long id) {
        try {
            User faculty = authService.getCurrentUser();
            examService.deleteExam(id, faculty);
            return ResponseEntity.ok(ApiResponse.success("Exam deleted"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/exams/{id}/toggle")
    public ResponseEntity<?> toggleExam(@PathVariable Long id) {
        try {
            User faculty = authService.getCurrentUser();
            Exam exam = examService.toggleExamActive(id, faculty);
            return ResponseEntity.ok(ApiResponse.success(
                    exam.isActive() ? "Exam activated" : "Exam deactivated", toExamMap(exam)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // ========== QUESTION ENDPOINTS ==========

    @PostMapping("/exams/{examId}/questions")
    public ResponseEntity<?> addQuestion(@PathVariable Long examId, 
                                          @Valid @RequestBody QuestionRequest request) {
        try {
            Question question = questionService.addQuestion(examId, request);
            return ResponseEntity.ok(ApiResponse.success("Question added", toQuestionMap(question)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/exams/{examId}/questions")
    public ResponseEntity<?> getQuestions(@PathVariable Long examId) {
        try {
            List<Question> questions = questionService.getExamQuestions(examId);
            return ResponseEntity.ok(ApiResponse.success("Questions retrieved",
                    questions.stream().map(this::toQuestionMap).collect(Collectors.toList())));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/questions/{id}")
    public ResponseEntity<?> updateQuestion(@PathVariable Long id, 
                                             @Valid @RequestBody QuestionRequest request) {
        try {
            Question question = questionService.updateQuestion(id, request);
            return ResponseEntity.ok(ApiResponse.success("Question updated", toQuestionMap(question)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<?> deleteQuestion(@PathVariable Long id) {
        try {
            questionService.deleteQuestion(id);
            return ResponseEntity.ok(ApiResponse.success("Question deleted"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // ========== RESULTS ENDPOINTS ==========

    @GetMapping("/exams/{examId}/attempts")
    public ResponseEntity<?> getExamAttempts(@PathVariable Long examId) {
        try {
            List<Attempt> attempts = attemptService.getExamAttempts(examId);
            List<Map<String, Object>> result = attempts.stream().map(this::toAttemptMap)
                    .collect(Collectors.toList());
            return ResponseEntity.ok(ApiResponse.success("Attempts retrieved", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/attempts/{id}/flag")
    public ResponseEntity<?> flagAttempt(@PathVariable Long id, @RequestBody Map<String, String> body) {
        try {
            Attempt attempt = attemptService.flagAttempt(id, body.getOrDefault("reason", "Flagged by faculty"));
            return ResponseEntity.ok(ApiResponse.success("Attempt flagged", toAttemptMap(attempt)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // ========== DASHBOARD ==========

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        try {
            User faculty = authService.getCurrentUser();
            List<Exam> exams = examService.getFacultyExams(faculty.getId());

            int totalExams = exams.size();
            int activeExams = (int) exams.stream().filter(Exam::isActive).count();
            int totalQuestions = exams.stream()
                    .mapToInt(e -> questionService.getExamQuestions(e.getId()).size()).sum();

            int totalAttempts = 0;
            int totalStudents = 0;
            for (Exam exam : exams) {
                List<Attempt> attempts = attemptService.getExamAttempts(exam.getId());
                totalAttempts += attempts.size();
                totalStudents += attempts.stream()
                        .map(a -> a.getStudent().getId()).distinct().count();
            }

            Map<String, Object> dashboard = new HashMap<>();
            dashboard.put("totalExams", totalExams);
            dashboard.put("activeExams", activeExams);
            dashboard.put("totalQuestions", totalQuestions);
            dashboard.put("totalAttempts", totalAttempts);
            dashboard.put("totalStudents", authService.getStudentCount(faculty.getId()));
            dashboard.put("recentExams", exams.stream().limit(5)
                    .map(this::toExamMap).collect(Collectors.toList()));

            return ResponseEntity.ok(ApiResponse.success("Dashboard data", dashboard));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // ========== STUDENT MANAGEMENT ==========

    @PostMapping("/students")
    public ResponseEntity<?> createStudent(@Valid @RequestBody CreateStudentRequest request) {
        try {
            User faculty = authService.getCurrentUser();
            Map<String, Object> result = authService.createStudent(request, faculty);
            logService.log(faculty, null, "STUDENT_CREATED",
                    "Faculty created student: " + request.getEmail(), null);
            return ResponseEntity.ok(ApiResponse.success("Student created successfully", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/students")
    public ResponseEntity<?> getMyStudents() {
        try {
            User faculty = authService.getCurrentUser();
            List<Map<String, Object>> students = authService.getFacultyStudents(faculty.getId());
            return ResponseEntity.ok(ApiResponse.success("Students retrieved", students));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /** Get or create the class join code for this faculty. */
    @GetMapping("/class-join-code")
    public ResponseEntity<?> getClassJoinCode() {
        try {
            User faculty = authService.getCurrentUser();
            String code = authService.getOrCreateClassJoinCode(faculty);
            String link = appFrontendUrl + "/join-class/" + code;
            Map<String, Object> result = new HashMap<>();
            result.put("code", code);
            result.put("link", link);
            result.put("joinEnabled", Boolean.TRUE.equals(faculty.getClassJoinEnabled()));
            result.put("studentCount", authService.getStudentCount(faculty.getId()));
            return ResponseEntity.ok(ApiResponse.success("Class join code", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /** Regenerate the class join code (invalidates the old link). */
    @PostMapping("/class-join-code/regenerate")
    public ResponseEntity<?> regenerateClassJoinCode() {
        try {
            User faculty = authService.getCurrentUser();
            String code = authService.generateClassJoinCode(faculty);
            String link = appFrontendUrl + "/join-class/" + code;
            Map<String, Object> result = new HashMap<>();
            result.put("code", code);
            result.put("link", link);
            result.put("joinEnabled", Boolean.TRUE.equals(faculty.getClassJoinEnabled()));
            return ResponseEntity.ok(ApiResponse.success("New class join code generated", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /** Enable or disable the class join link. */
    @PostMapping("/class-join-code/toggle")
    public ResponseEntity<?> toggleClassJoin() {
        try {
            User faculty = authService.getCurrentUser();
            boolean enabled = authService.toggleClassJoin(faculty);
            return ResponseEntity.ok(ApiResponse.success(
                enabled ? "Class join link enabled" : "Class join link disabled",
                Map.of("joinEnabled", enabled)
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /** Get total student count for this faculty (used by both dashboards). */
    @GetMapping("/students/count")
    public ResponseEntity<?> getStudentCount() {
        try {
            User faculty = authService.getCurrentUser();
            long count = authService.getStudentCount(faculty.getId());
            return ResponseEntity.ok(ApiResponse.success("Student count", count));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @DeleteMapping("/students")
    public ResponseEntity<?> clearStudents() {
        try {
            User faculty = authService.getCurrentUser();
            authService.clearFacultyStudents(faculty.getId());
            logService.log(faculty, null, "STUDENTS_CLEARED",
                    "Faculty cleared all students from the class", null);
            return ResponseEntity.ok(ApiResponse.success("All students removed from your class"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // ========== HELPER METHODS ==========

    private Map<String, Object> toExamMap(Exam exam) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", exam.getId());
        map.put("title", exam.getTitle());
        map.put("description", exam.getDescription());
        map.put("facultyId", exam.getFaculty().getId());
        map.put("facultyName", exam.getFaculty().getName());
        map.put("durationMinutes", exam.getDurationMinutes());
        map.put("startTime", exam.getStartTime());
        map.put("endTime", exam.getEndTime());
        map.put("active", exam.isActive());
        map.put("accessCode", exam.getAccessCode());
        map.put("totalMarks", exam.getTotalMarks());
        map.put("createdAt", exam.getCreatedAt());
        return map;
    }

    private Map<String, Object> toQuestionMap(Question q) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", q.getId());
        map.put("type", q.getType().name());
        map.put("questionText", q.getQuestionText());
        map.put("optionA", q.getOptionA());
        map.put("optionB", q.getOptionB());
        map.put("optionC", q.getOptionC());
        map.put("optionD", q.getOptionD());
        map.put("correctAnswer", q.getCorrectAnswer());
        map.put("marks", q.getMarks());
        map.put("orderNumber", q.getOrderNumber());
        return map;
    }

    private Map<String, Object> toAttemptMap(Attempt a) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", a.getId());
        map.put("studentId", a.getStudent().getId());
        map.put("studentName", a.getStudent().getName());
        map.put("studentEmail", a.getStudent().getEmail());
        map.put("examId", a.getExam().getId());
        map.put("examTitle", a.getExam().getTitle());
        map.put("startTime", a.getStartTime());
        map.put("endTime", a.getEndTime());
        map.put("score", a.getScore());
        map.put("totalMarks", a.getTotalMarks());
        map.put("status", a.getStatus().name());
        map.put("warningsCount", a.getWarningsCount());
        return map;
    }
}
