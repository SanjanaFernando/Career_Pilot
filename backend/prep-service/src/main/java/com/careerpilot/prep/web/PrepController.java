package com.careerpilot.prep.web;

import com.careerpilot.prep.domain.Category;
import com.careerpilot.prep.web.PrepDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/prep")
public class PrepController {

    private static final String USER = "X-User-Id";

    private final PrepService service;

    public PrepController(PrepService service) {
        this.service = service;
    }

    @GetMapping("/questions")
    public List<QuestionResponse> list(@RequestHeader(USER) Long userId,
                                       @RequestParam(required = false) Category category,
                                       @RequestParam(required = false) String q) {
        return service.list(userId, category, q);
    }

    @PostMapping("/questions")
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionResponse create(@RequestHeader(USER) Long userId, @Valid @RequestBody QuestionRequest req) {
        return service.create(userId, req);
    }

    @PutMapping("/questions/{id}")
    public QuestionResponse update(@RequestHeader(USER) Long userId, @PathVariable Long id,
                                   @Valid @RequestBody QuestionRequest req) {
        return service.update(userId, id, req);
    }

    @PostMapping("/questions/{id}/review")
    public QuestionResponse review(@RequestHeader(USER) Long userId, @PathVariable Long id,
                                   @Valid @RequestBody ReviewRequest req) {
        return service.review(userId, id, req.confidence());
    }

    @DeleteMapping("/questions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(USER) Long userId, @PathVariable Long id) {
        service.delete(userId, id);
    }

    @GetMapping("/daily")
    public List<QuestionResponse> daily(@RequestHeader(USER) Long userId,
                                        @RequestParam(defaultValue = "5") int count) {
        return service.daily(userId, count);
    }

    @PostMapping("/starter-pack")
    public StarterPackResult starterPack(@RequestHeader(USER) Long userId) {
        return service.addStarterPack(userId);
    }

    /** tz lets "reviewed today" match the user's local day, e.g. ?tz=Asia/Kolkata */
    @GetMapping("/stats")
    public PrepStats stats(@RequestHeader(USER) Long userId,
                           @RequestParam(defaultValue = "UTC") String tz) {
        ZoneId zone;
        try {
            zone = ZoneId.of(tz);
        } catch (DateTimeException e) {
            zone = ZoneId.of("UTC");
        }
        return service.stats(userId, zone);
    }
}
