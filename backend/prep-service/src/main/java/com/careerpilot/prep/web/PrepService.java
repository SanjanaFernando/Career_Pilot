package com.careerpilot.prep.web;

import com.careerpilot.prep.domain.Category;
import com.careerpilot.prep.domain.Question;
import com.careerpilot.prep.domain.QuestionRepository;
import com.careerpilot.prep.domain.StarterPack;
import com.careerpilot.prep.web.PrepDtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PrepService {

    private final QuestionRepository repo;

    public PrepService(QuestionRepository repo) {
        this.repo = repo;
    }

    public List<QuestionResponse> list(Long userId, Category category, String query) {
        String q = query == null ? "" : query.trim().toLowerCase();
        return repo.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(x -> category == null || x.getCategory() == category)
                .filter(x -> q.isEmpty() || x.getQuestion().toLowerCase().contains(q))
                .map(QuestionResponse::from)
                .toList();
    }

    /**
     * Today's practice set, a simple spaced-repetition idea:
     * the least confident questions first, and among those the ones not reviewed for the longest time.
     */
    public List<QuestionResponse> daily(Long userId, int count) {
        Comparator<Question> priority = Comparator
                .comparingInt(Question::getConfidence)
                .thenComparing(Question::getLastReviewedAt, Comparator.nullsFirst(Comparator.naturalOrder()));
        return repo.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .sorted(priority)
                .limit(Math.max(1, Math.min(count, 50)))
                .map(QuestionResponse::from)
                .toList();
    }

    @Transactional
    public QuestionResponse create(Long userId, QuestionRequest req) {
        Question q = new Question();
        q.setUserId(userId);
        apply(q, req);
        return QuestionResponse.from(repo.save(q));
    }

    @Transactional
    public QuestionResponse update(Long userId, Long id, QuestionRequest req) {
        Question q = find(userId, id);
        apply(q, req);
        return QuestionResponse.from(q);
    }

    @Transactional
    public QuestionResponse review(Long userId, Long id, int confidence) {
        Question q = find(userId, id);
        q.setConfidence(confidence);
        q.setTimesReviewed(q.getTimesReviewed() + 1);
        q.setLastReviewedAt(Instant.now());
        return QuestionResponse.from(q);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        repo.delete(find(userId, id));
    }

    /** Adds starter questions the user doesn't already have (safe to call twice). */
    @Transactional
    public StarterPackResult addStarterPack(Long userId) {
        Set<String> existing = repo.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(q -> q.getQuestion().toLowerCase())
                .collect(Collectors.toSet());
        List<Question> toAdd = StarterPack.ITEMS.stream()
                .filter(i -> !existing.contains(i.question().toLowerCase()))
                .map(i -> {
                    Question q = new Question();
                    q.setUserId(userId);
                    q.setCategory(i.category());
                    q.setQuestion(i.question());
                    q.setAnswer(i.answer());
                    return q;
                })
                .toList();
        repo.saveAll(toAdd);
        return new StarterPackResult(toAdd.size());
    }

    public PrepStats stats(Long userId, ZoneId zone) {
        List<Question> all = repo.findByUserIdOrderByCreatedAtDesc(userId);
        LocalDate today = LocalDate.now(zone);
        int reviewedToday = (int) all.stream()
                .filter(q -> q.getLastReviewedAt() != null
                        && LocalDate.ofInstant(q.getLastReviewedAt(), zone).equals(today))
                .count();
        int mastered = (int) all.stream().filter(q -> q.getConfidence() >= 4).count();
        int avgPercent = all.isEmpty() ? 0
                : (int) Math.round(all.stream().mapToInt(Question::getConfidence).average().orElse(0) / 5 * 100);

        Map<Category, Long> byCategory = new EnumMap<>(Category.class);
        all.forEach(q -> byCategory.merge(q.getCategory(), 1L, Long::sum));

        return new PrepStats(all.size(), mastered, reviewedToday, avgPercent, byCategory);
    }

    private Question find(Long userId, Long id) {
        return repo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));
    }

    private void apply(Question q, QuestionRequest req) {
        q.setCategory(req.category());
        q.setQuestion(req.question().trim());
        q.setAnswer(req.answer());
        if (req.confidence() != null) q.setConfidence(req.confidence());
    }
}
