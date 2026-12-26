package com.careerpilot.applications.web;

import com.careerpilot.applications.domain.ApplicationStatus;
import com.careerpilot.applications.domain.JobApplication;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ApplicationDtos {

    private ApplicationDtos() {}

    public record ApplicationRequest(
            @NotBlank @Size(max = 150) String company,
            @NotBlank @Size(max = 150) String role,
            @Size(max = 150) String location,
            @Size(max = 500) String jobUrl,
            @Size(max = 100) String source,
            @Size(max = 100) String salary,
            @Size(max = 150) String contactPerson,
            ApplicationStatus status,
            LocalDate appliedDate,
            LocalDate followUpDate,
            @Size(max = 4000) String notes) {}

    public record StatusRequest(@NotNull ApplicationStatus status) {}

    public record ApplicationResponse(
            Long id, String company, String role, String location, String jobUrl, String source,
            String salary, String contactPerson, ApplicationStatus status, LocalDate appliedDate,
            LocalDate followUpDate, String notes, Instant createdAt, Instant updatedAt) {

        public static ApplicationResponse from(JobApplication a) {
            return new ApplicationResponse(a.getId(), a.getCompany(), a.getRole(), a.getLocation(),
                    a.getJobUrl(), a.getSource(), a.getSalary(), a.getContactPerson(), a.getStatus(),
                    a.getAppliedDate(), a.getFollowUpDate(), a.getNotes(), a.getCreatedAt(), a.getUpdatedAt());
        }
    }

    public record StatsResponse(
            int total,
            Map<ApplicationStatus, Long> byStatus,
            int appliedThisWeek,
            /** % of submitted applications that got any response */
            int responseRate,
            int activeInterviews,
            List<ApplicationResponse> followUpsDue) {}
}
