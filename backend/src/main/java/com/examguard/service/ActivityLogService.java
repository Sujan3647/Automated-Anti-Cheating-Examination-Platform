package com.examguard.service;

import com.examguard.entity.ActivityLog;
import com.examguard.entity.User;
import com.examguard.repository.ActivityLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;

    public void log(User user, Long attemptId, String eventType, String details, String ipAddress) {
        ActivityLog log = ActivityLog.builder()
                .user(user)
                .attemptId(attemptId)
                .eventType(eventType)
                .details(details)
                .ipAddress(ipAddress)
                .build();
        activityLogRepository.save(log);
    }

    public List<ActivityLog> getUserLogs(Long userId) {
        return activityLogRepository.findByUserIdOrderByTimestampDesc(userId);
    }

    public List<ActivityLog> getAttemptLogs(Long attemptId) {
        return activityLogRepository.findByAttemptIdOrderByTimestampDesc(attemptId);
    }

    public List<ActivityLog> getRecentLogs() {
        return activityLogRepository.findTop100ByOrderByTimestampDesc();
    }

    public List<ActivityLog> getLogsByEventType(String eventType) {
        return activityLogRepository.findByEventTypeOrderByTimestampDesc(eventType);
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteAllLogs() {
        activityLogRepository.deleteAll();
    }
}
