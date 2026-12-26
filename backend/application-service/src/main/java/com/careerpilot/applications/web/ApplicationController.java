package com.careerpilot.applications.web;

import com.careerpilot.applications.domain.ApplicationStatus;
import com.careerpilot.applications.web.ApplicationDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private static final String USER = "X-User-Id";

    private final ApplicationService service;

    public ApplicationController(ApplicationService service) {
        this.service = service;
    }

    @GetMapping
    public List<ApplicationResponse> list(@RequestHeader(USER) Long userId,
                                          @RequestParam(required = false) ApplicationStatus status,
                                          @RequestParam(required = false) String q) {
        return service.list(userId, status, q);
    }

    @GetMapping("/stats")
    public StatsResponse stats(@RequestHeader(USER) Long userId) {
        return service.stats(userId, LocalDate.now());
    }

    @GetMapping("/{id}")
    public ApplicationResponse get(@RequestHeader(USER) Long userId, @PathVariable Long id) {
        return service.get(userId, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationResponse create(@RequestHeader(USER) Long userId, @Valid @RequestBody ApplicationRequest req) {
        return service.create(userId, req);
    }

    @PutMapping("/{id}")
    public ApplicationResponse update(@RequestHeader(USER) Long userId, @PathVariable Long id,
                                      @Valid @RequestBody ApplicationRequest req) {
        return service.update(userId, id, req);
    }

    @PatchMapping("/{id}/status")
    public ApplicationResponse changeStatus(@RequestHeader(USER) Long userId, @PathVariable Long id,
                                            @Valid @RequestBody StatusRequest req) {
        return service.changeStatus(userId, id, req.status());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(USER) Long userId, @PathVariable Long id) {
        service.delete(userId, id);
    }
}
