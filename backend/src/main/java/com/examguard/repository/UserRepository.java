package com.examguard.repository;

import com.examguard.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    List<User> findByRole(User.Role role);
    Optional<User> findByGoogleId(String googleId);
    Optional<User> findByInviteToken(String inviteToken);
    List<User> findByCreatedByFacultyId(Long facultyId);
    Optional<User> findByClassJoinCode(String classJoinCode);
    boolean existsByEnrollmentNo(String enrollmentNo);
    Optional<User> findByEnrollmentNo(String enrollmentNo);
    long countByCreatedByFacultyId(Long facultyId);
    void deleteByCreatedByFacultyId(Long facultyId);
}
