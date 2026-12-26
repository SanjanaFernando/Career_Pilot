package com.careerpilot.applications.web;

import com.careerpilot.applications.domain.ApplicationStatus;
import com.careerpilot.applications.domain.JobApplication;
import com.careerpilot.applications.domain.JobApplicationRepository;
import com.careerpilot.applications.web.ApplicationDtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ApplicationService {

    /** Default reminder: follow up one week after applying. */
    static final int FOLLOW_UP_DAYS = 7;
    /** Show follow-ups that are overdue or due within this many days. */
    static final int FOLLOW_UP_WINDOW_DAYS = 2;

    private final JobApplicationRepository repo;

    public ApplicationService(JobApplicationRepository repo) {
        this.repo = repo;
    }

    public List<ApplicationResponse> list(Long userId, ApplicationStatus status, String query) {
        String q = query == null ? "" : query.trim().toLowerCase();
        return repo.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .filter(a -> status == null || a.getStatus() == status)
                .filter(a -> q.isEmpty()
                        || a.getCompany().toLowerCase().contains(q)
                        || a.getRole().toLowerCase().contains(q))
                .map(ApplicationResponse::from)
                .toList();
    }

    public ApplicationResponse get(Long userId, Long id) {
        return ApplicationResponse.from(find(userId, id));
    }

    @Transactional
    public ApplicationResponse create(Long userId, ApplicationRequest req) {
        JobApplication app = new JobApplication();
        app.setUserId(userId);
        apply(app, req);
        return ApplicationResponse.from(repo.save(app));
    }

    @Transactional
    public ApplicationResponse update(Long userId, Long id, ApplicationRequest req) {
        JobApplication app = find(userId, id);
        apply(app, req);
        return ApplicationResponse.from(app);
    }

    @Transactional
    public ApplicationResponse changeStatus(Long userId, Long id, ApplicationStatus status) {
        JobApplication app = find(userId, id);
        app.setStatus(status);
        applyStatusRules(app);
        return ApplicationResponse.from(app);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        repo.delete(find(userId, id));
    }

    public StatsResponse stats(Long userId, LocalDate today) {
        List<JobApplication> all = repo.findByUserIdOrderByUpdatedAtDesc(userId);

        Map<ApplicationStatus, Long> byStatus = new EnumMap<>(ApplicationStatus.class);
        for (ApplicationStatus s : ApplicationStatus.values()) byStatus.put(s, 0L);
        byStatus.putAll(all.stream().collect(Collectors.groupingBy(JobApplication::getStatus, Collectors.counting())));

        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        int appliedThisWeek = (int) all.stream()
                .filter(a -> a.getAppliedDate() != null && !a.getAppliedDate().isBefore(weekStart))
                .count();

        List<JobApplication> submitted = all.stream().filter(a -> a.getStatus() != ApplicationStatus.WISHLIST).toList();
        long responses = submitted.stream().filter(a -> a.getStatus().isResponse()).count();
        int responseRate = submitted.isEmpty() ? 0 : (int) Math.round(responses * 100.0 / submitted.size());

        LocalDate horizon = today.plusDays(FOLLOW_UP_WINDOW_DAYS);
        List<ApplicationResponse> followUps = all.stream()
                .filter(a -> !a.getStatus().isClosed() && a.getFollowUpDate() != null
                        && !a.getFollowUpDate().isAfter(horizon))
                .sorted(Comparator.comparing(JobApplication::getFollowUpDate))
                .map(ApplicationResponse::from)
                .toList();

        return new StatsResponse(all.size(), byStatus, appliedThisWeek, responseRate,
                byStatus.get(ApplicationStatus.INTERVIEW).intValue(), followUps);
    }

    // ---------------------------------------------------------------- helpers

    private JobApplication find(Long userId, Long id) {
        // Filtering by userId too means users can never read each other's data
        return repo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));
    }

    private void apply(JobApplication app, ApplicationRequest req) {
        app.setCompany(req.company().trim());
        app.setRole(req.role().trim());
        app.setLocation(req.location());
        app.setJobUrl(req.jobUrl());
        app.setSource(req.source());
        app.setSalary(req.salary());
        app.setContactPerson(req.contactPerson());
        app.setStatus(req.status() == null ? ApplicationStatus.WISHLIST : req.status());
        app.setAppliedDate(req.appliedDate());
        app.setFollowUpDate(req.followUpDate());
        app.setNotes(req.notes());
        applyStatusRules(app);
    }

    /** Small automations that save the user time. */
    static void applyStatusRules(JobApplication app) {
        if (app.getStatus() != ApplicationStatus.WISHLIST && app.getAppliedDate() == null) {
            app.setAppliedDate(LocalDate.now());
        }
        if (app.getStatus() == ApplicationStatus.APPLIED && app.getFollowUpDate() == null) {
            app.setFollowUpDate(app.getAppliedDate().plusDays(FOLLOW_UP_DAYS));
        }
        if (app.getStatus().isClosed()) {
            app.setFollowUpDate(null);
        }
    }
}
