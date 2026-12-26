package com.careerpilot.prep.web;

import com.careerpilot.prep.domain.Category;
import com.careerpilot.prep.domain.Question;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.Map;

public final class PrepDtos {

    private PrepDtos() {}

    public record QuestionRequest(
            @NotNull Category category,
            @NotBlank @Size(max = 1000) String question,
            @Size(max = 8000) String answer,
            @Min(1) @Max(5) Integer confidence) {}

    public record ReviewRequest(@NotNull @Min(1) @Max(5) Integer confidence) {}

    public record QuestionResponse(Long id, Category category, String question, String answer,
                                   int confidence, int timesReviewed, Instant lastReviewedAt, Instant createdAt) {
        public static QuestionResponse from(Question q) {
            return new QuestionResponse(q.getId(), q.getCategory(), q.getQuestion(), q.getAnswer(),
                    q.getConfidence(), q.getTimesReviewed(), q.getLastReviewedAt(), q.getCreatedAt());
        }
    }

    public record PrepStats(int total, int mastered, int reviewedToday, int averageConfidencePercent,
                            Map<Category, Long> byCategory) {}

    public record StarterPackResult(int added) {}
}
