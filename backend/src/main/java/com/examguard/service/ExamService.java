package com.examguard.service;

import com.examguard.dto.ExamRequest;
import com.examguard.entity.Exam;
import com.examguard.entity.Question;
import com.examguard.entity.User;
import com.examguard.repository.ExamRepository;
import com.examguard.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ExamService {

    private final ExamRepository examRepository;
    private final QuestionRepository questionRepository;

    public Exam createExam(ExamRequest request, User faculty) {
        Exam exam = Exam.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .faculty(faculty)
                .durationMinutes(request.getDurationMinutes())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .accessCode(request.getAccessCode() != null ? 
                    request.getAccessCode() : UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .active(false)
                .totalMarks(0)
                .build();
        return examRepository.save(exam);
    }

    @Transactional(readOnly = true)
    public List<Exam> getFacultyExams(Long facultyId) {
        return examRepository.findByFacultyIdOrderByCreatedAtDesc(facultyId);
    }

    @Transactional(readOnly = true)
    public List<Exam> getActiveExams() {
        return examRepository.findByActiveTrue();
    }

    @Transactional(readOnly = true)
    public Exam getExamById(Long id) {
        return examRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Exam not found"));
    }

    @Transactional
    public Exam updateExam(Long id, ExamRequest request, User faculty) {
        Exam exam = getExamById(id);
        if (!exam.getFaculty().getId().equals(faculty.getId())) {
            throw new RuntimeException("You don't have permission to update this exam");
        }
        exam.setTitle(request.getTitle());
        exam.setDescription(request.getDescription());
        exam.setDurationMinutes(request.getDurationMinutes());
        exam.setStartTime(request.getStartTime());
        exam.setEndTime(request.getEndTime());
        if (request.getAccessCode() != null) {
            exam.setAccessCode(request.getAccessCode());
        }
        return examRepository.save(exam);
    }

    @Transactional
    public void deleteExam(Long id, User faculty) {
        Exam exam = getExamById(id);
        if (!exam.getFaculty().getId().equals(faculty.getId())) {
            throw new RuntimeException("You don't have permission to delete this exam");
        }
        examRepository.delete(exam);
    }

    @Transactional
    public Exam toggleExamActive(Long id, User faculty) {
        Exam exam = getExamById(id);
        if (!exam.getFaculty().getId().equals(faculty.getId())) {
            throw new RuntimeException("You don't have permission to modify this exam");
        }
        exam.setActive(!exam.isActive());
        return examRepository.save(exam);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getExamDetails(Long examId) {
        Exam exam = getExamById(examId);
        List<Question> questions = questionRepository.findByExamIdOrderByOrderNumberAsc(examId);
        
        Map<String, Object> details = new HashMap<>();
        details.put("exam", exam);
        details.put("questions", questions);
        details.put("questionCount", questions.size());
        return details;
    }

    @Transactional
    public void recalculateTotalMarks(Long examId) {
        Exam exam = getExamById(examId);
        List<Question> questions = questionRepository.findByExamIdOrderByOrderNumberAsc(examId);
        int total = questions.stream().mapToInt(Question::getMarks).sum();
        exam.setTotalMarks(total);
        examRepository.save(exam);
    }
}
