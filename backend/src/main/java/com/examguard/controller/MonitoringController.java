package com.examguard.controller;

import com.examguard.dto.ApiResponse;
import com.examguard.entity.ActivityLog;
import com.examguard.service.ActivityLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/monitoring")
@PreAuthorize("hasRole('FACULTY')")
@RequiredArgsConstructor
public class MonitoringController {

    private final ActivityLogService logService;

    @GetMapping("/logs")
    public ResponseEntity<?> getRecentLogs() {
        List<ActivityLog> logs = logService.getRecentLogs();
        return ResponseEntity.ok(ApiResponse.success("Recent activity logs",
                logs.stream().map(this::toLogMap).collect(Collectors.toList())));
    }

    @GetMapping("/logs/attempt/{attemptId}")
    public ResponseEntity<?> getAttemptLogs(@PathVariable Long attemptId) {
        List<ActivityLog> logs = logService.getAttemptLogs(attemptId);
        return ResponseEntity.ok(ApiResponse.success("Attempt logs",
                logs.stream().map(this::toLogMap).collect(Collectors.toList())));
    }

    @GetMapping("/logs/user/{userId}")
    public ResponseEntity<?> getUserLogs(@PathVariable Long userId) {
        List<ActivityLog> logs = logService.getUserLogs(userId);
        return ResponseEntity.ok(ApiResponse.success("User logs",
                logs.stream().map(this::toLogMap).collect(Collectors.toList())));
    }

    @DeleteMapping("/logs")
    public ResponseEntity<?> clearLogs() {
        logService.deleteAllLogs();
        return ResponseEntity.ok(ApiResponse.success("All logs cleared"));
    }

    private Map<String, Object> toLogMap(ActivityLog log) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", log.getId());
        map.put("userId", log.getUser() != null ? log.getUser().getId() : null);
        map.put("userName", log.getUser() != null ? log.getUser().getName() : "System");
        map.put("attemptId", log.getAttemptId());
        map.put("eventType", log.getEventType());
        map.put("details", log.getDetails());
        map.put("ipAddress", log.getIpAddress());
        map.put("timestamp", log.getTimestamp());
        return map;
    }
}
