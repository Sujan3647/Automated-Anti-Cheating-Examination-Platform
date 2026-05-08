package com.examguard.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class EmailService {

    // Optional — null when spring.mail.username is not configured
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    // Spring will inject null if JavaMailSender bean is not available
    public EmailService(
            @org.springframework.lang.Nullable JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    private boolean isConfigured() {
        return mailSender != null
                && fromEmail != null
                && !fromEmail.isBlank()
                && !fromEmail.equals("your-email@gmail.com");
    }

    public void sendInviteEmail(String to, String studentName, String inviteLink) {
        if (!isConfigured()) {
            log.warn("Email not configured — skipping invite email to {}", to);
            log.info("Invite link for {}: {}", to, inviteLink);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("ExamGuard — You've been invited");
            message.setText(
                "Dear " + studentName + ",\n\n" +
                "You have been invited to join ExamGuard as a student.\n\n" +
                "Click the link below to set your password and activate your account:\n" +
                inviteLink + "\n\n" +
                "This link is valid for one-time use.\n\n" +
                "Best regards,\nExamGuard System"
            );
            mailSender.send(message);
            log.info("Invite email sent to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send invite email to {}: {}", to, e.getMessage());
        }
    }

    public void sendExamInvitation(String to, String studentName, String examTitle,
                                    String accessCode, String examDate) {
        if (!isConfigured()) {
            log.warn("Email not configured — skipping exam invitation email to {}", to);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("ExamGuard - Exam Invitation: " + examTitle);
            message.setText(
                "Dear " + studentName + ",\n\n" +
                "You have been invited to take the following exam:\n\n" +
                "Exam: " + examTitle + "\n" +
                "Date: " + examDate + "\n" +
                "Access Code: " + accessCode + "\n\n" +
                "Please log in to ExamGuard to take your exam.\n\n" +
                "Important Notes:\n" +
                "- Ensure stable internet connection\n" +
                "- The exam will be monitored for security\n" +
                "- Tab switching and copy-paste are restricted\n" +
                "- You will receive warnings for suspicious activity\n\n" +
                "Best regards,\nExamGuard System"
            );
            mailSender.send(message);
            log.info("Exam invitation email sent to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", to, e.getMessage());
        }
    }

    public void sendResultNotification(String to, String studentName, String examTitle,
                                        int score, int totalMarks) {
        if (!isConfigured()) {
            log.warn("Email not configured — skipping result email to {}", to);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject("ExamGuard - Exam Result: " + examTitle);
            message.setText(
                "Dear " + studentName + ",\n\n" +
                "Your exam results are now available:\n\n" +
                "Exam: " + examTitle + "\n" +
                "Score: " + score + " / " + totalMarks + "\n" +
                "Percentage: " + String.format("%.1f", (score * 100.0 / totalMarks)) + "%\n\n" +
                "Log in to ExamGuard to view detailed results.\n\n" +
                "Best regards,\nExamGuard System"
            );
            mailSender.send(message);
            log.info("Result notification email sent to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send result email to {}: {}", to, e.getMessage());
        }
    }
}
