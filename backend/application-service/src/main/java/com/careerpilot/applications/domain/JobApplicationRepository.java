package com.careerpilot.applications.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {

    // Spring Data builds the SQL from the method name
    List<JobApplication> findByUserIdOrderByUpdatedAtDesc(Long userId);

    Optional<JobApplication> findByIdAndUserId(Long id, Long userId);
}
