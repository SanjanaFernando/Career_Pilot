package com.careerpilot.prep.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "questions", indexes = @Index(name = "idx_q_user", columnList = "userId"))
@Getter
@Setter
@NoArgsConstructor
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Category category = Category.OTHER;

    @Column(nullable = false, length = 1000)
    private String question;

    /** Your own answer / notes – writing it yourself is how you learn it. */
    @Column(length = 8000)
    private String answer;

    /** 1 = no idea ... 5 = can explain it in my sleep. */
    private int confidence = 1;

    private int timesReviewed = 0;

    private Instant lastReviewedAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();
}
