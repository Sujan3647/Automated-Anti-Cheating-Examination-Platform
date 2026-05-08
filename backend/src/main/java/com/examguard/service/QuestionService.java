package com.examguard.service;

import com.examguard.dto.QuestionRequest;
import com.examguard.entity.Exam;
import com.examguard.entity.Question;
import com.examguard.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final ExamService examService;

    @Transactional
    public Question addQuestion(Long examId, QuestionRequest request) {
        Exam exam = examService.getExamById(examId);
        int questionCount = questionRepository.countByExamId(examId);

        Question question = Question.builder()
                .exam(exam)
                .type(Question.QuestionType.valueOf(request.getType().toUpperCase()))
                .questionText(request.getQuestionText())
                .optionA(request.getOptionA())
                .optionB(request.getOptionB())
                .optionC(request.getOptionC())
                .optionD(request.getOptionD())
                .correctAnswer(request.getCorrectAnswer())
                .marks(request.getMarks())
                .orderNumber(request.getOrderNumber() != null ? request.getOrderNumber() : questionCount + 1)
                .build();

        Question saved = questionRepository.save(question);
        examService.recalculateTotalMarks(examId);
        return saved;
    }

    public List<Question> getExamQuestions(Long examId) {
        return questionRepository.findByExamIdOrderByOrderNumberAsc(examId);
    }

    @Transactional
    public Question updateQuestion(Long questionId, QuestionRequest request) {
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new RuntimeException("Question not found"));

        // Capture exam ID before any state changes
        Long examId = question.getExam().getId();

        question.setType(Question.QuestionType.valueOf(request.getType().toUpperCase()));
        question.setQuestionText(request.getQuestionText());
        question.setOptionA(request.getOptionA());
        question.setOptionB(request.getOptionB());
        question.setOptionC(request.getOptionC());
        question.setOptionD(request.getOptionD());
        question.setCorrectAnswer(request.getCorrectAnswer());
        question.setMarks(request.getMarks());
        if (request.getOrderNumber() != null) {
            question.setOrderNumber(request.getOrderNumber());
        }

        Question saved = questionRepository.save(question);
        examService.recalculateTotalMarks(examId);
        return saved;
    }

    @Transactional
    public void deleteQuestion(Long questionId) {
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new RuntimeException("Question not found"));
        Long examId = question.getExam().getId();
        questionRepository.delete(question);
        examService.recalculateTotalMarks(examId);
    }
}
