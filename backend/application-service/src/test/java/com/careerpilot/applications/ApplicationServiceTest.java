package com.careerpilot.applications;

import com.careerpilot.applications.domain.ApplicationStatus;
import com.careerpilot.applications.domain.JobApplication;
import com.careerpilot.applications.domain.JobApplicationRepository;
import com.careerpilot.applications.web.ApplicationDtos.ApplicationRequest;
import com.careerpilot.applications.web.ApplicationDtos.StatsResponse;
import com.careerpilot.applications.web.ApplicationService;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Plain unit test: no Spring context, the repository is mocked with Mockito. */
class ApplicationServiceTest {

    private final JobApplicationRepository repo = mock(JobApplicationRepository.class);
    private final ApplicationService service = new ApplicationService(repo);

    @Test
    void applyingSetsAppliedDateAndFollowUpOneWeekLater() {
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        LocalDate applied = LocalDate.of(2026, 1, 5);

        var res = service.create(1L, new ApplicationRequest("Acme", "Java Dev", null, null, null, null, null,
                ApplicationStatus.APPLIED, applied, null, null));

        assertThat(res.appliedDate()).isEqualTo(applied);
        assertThat(res.followUpDate()).isEqualTo(applied.plusDays(7));
    }

    @Test
    void statsCountsWeekResponseRateAndDueFollowUps() {
        LocalDate today = LocalDate.of(2026, 1, 8); // Thursday
        when(repo.findByUserIdOrderByUpdatedAtDesc(1L)).thenReturn(List.of(
                app(ApplicationStatus.APPLIED, today.minusDays(1), today),          // this week, follow-up due
                app(ApplicationStatus.INTERVIEW, today.minusDays(10), null),        // response
                app(ApplicationStatus.REJECTED, today.minusDays(20), null),         // response
                app(ApplicationStatus.APPLIED, today.minusDays(30), today.plusDays(30)),
                app(ApplicationStatus.WISHLIST, null, null)));

        StatsResponse s = service.stats(1L, today);

        assertThat(s.total()).isEqualTo(5);
        assertThat(s.appliedThisWeek()).isEqualTo(1);
        assertThat(s.responseRate()).isEqualTo(50); // 2 responses out of 4 submitted
        assertThat(s.activeInterviews()).isEqualTo(1);
        assertThat(s.followUpsDue()).hasSize(1);
    }

    private static JobApplication app(ApplicationStatus status, LocalDate applied, LocalDate followUp) {
        JobApplication a = new JobApplication();
        a.setCompany("C");
        a.setRole("R");
        a.setStatus(status);
        a.setAppliedDate(applied);
        a.setFollowUpDate(followUp);
        return a;
    }
}
