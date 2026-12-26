package com.careerpilot.auth.user;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    /** e.g. "Java Backend Developer" – shown on the dashboard. */
    private String targetRole;

    /** How many applications the user wants to send per week. */
    private int weeklyGoal = 10;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();
}
