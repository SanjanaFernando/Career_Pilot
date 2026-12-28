package com.careerpilot.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Boots the whole combined backend on in-memory H2 and walks through what the frontend does. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:careerpilot;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class CareerPilotApiApplicationTests {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;

    private String register(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Test User\",\"email\":\"" + email + "\",\"password\":\"secret123\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return body.replaceAll(".*\"token\":\"([^\"]+)\".*", "$1");
    }

    @Test
    void registeredUserCanReachEveryService() throws Exception {
        String token = register("all@example.com");

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("all@example.com"));
        mvc.perform(get("/api/applications/stats").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mvc.perform(get("/api/prep/questions").header("Authorization", "Bearer " + token))
                .andExpect(status().is2xxSuccessful());
    }

    @Test
    void requestsWithoutTokenAreRejected() throws Exception {
        mvc.perform(get("/api/auth/me").header("X-User-Id", "1")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/applications").header("X-User-Id", "1")).andExpect(status().isUnauthorized());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void spoofedUserIdHeaderIsIgnored() throws Exception {
        String victim = register("victim@example.com");
        String attacker = register("attacker@example.com");
        String victimId = mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + victim))
                .andReturn().getResponse().getContentAsString().replaceAll(".*\"id\":(\\d+).*", "$1");

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + attacker).header("X-User-Id", victimId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("attacker@example.com"));
    }

    @Test
    void tablesStayInTheirServiceSchemas() {
        String sql = "SELECT LOWER(table_schema) FROM information_schema.tables WHERE LOWER(table_name) = ? "
                + "AND LOWER(table_schema) <> 'information_schema'";
        assertThat(jdbc.queryForList(sql, String.class, "users")).containsExactly("authdb");
        assertThat(jdbc.queryForList(sql, String.class, "job_applications")).containsExactly("appsdb");
        assertThat(jdbc.queryForList(sql, String.class, "questions")).containsExactly("prepdb");
    }
}
