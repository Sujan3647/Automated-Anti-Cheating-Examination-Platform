package com.examguard.repository;

import com.examguard.entity.ActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findByUserIdOrderByTimestampDesc(Long userId);
    List<ActivityLog> findByAttemptIdOrderByTimestampDesc(Long attemptId);
    List<ActivityLog> findByEventTypeOrderByTimestampDesc(String eventType);
    List<ActivityLog> findTop100ByOrderByTimestampDesc();
    void deleteByUserId(Long userId);
    void deleteAll();
}
