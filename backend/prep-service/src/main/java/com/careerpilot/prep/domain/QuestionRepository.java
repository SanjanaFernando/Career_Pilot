package com.careerpilot.prep.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Question> findByIdAndUserId(Long id, Long userId);
}
