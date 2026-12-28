package com.careerpilot.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurationExcludeFilter;
import org.springframework.boot.autoconfigure.AutoConfigurationPackage;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.context.TypeExcludeFilter;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;

/**
 * Single-deployable CareerPilot backend: auth + applications + prep in one JVM, with the
 * API Gateway's job (JWT check, X-User-Id header, CORS) done by {@link ApiSecurityConfig}.
 *
 * Same as @SpringBootApplication, but scans all of com.careerpilot and skips the pieces that
 * only make sense when each service runs on its own:
 *  - auth-service's permit-all SecurityConfig (replaced by ApiSecurityConfig)
 *  - InternalSecretFilter (there is no network hop between gateway and service any more)
 *  - two of the three identical ApiExceptionHandlers (one global handler is enough)
 */
@SpringBootConfiguration
@EnableAutoConfiguration
// JPA entities and repositories live in the service packages, not under com.careerpilot.api
@AutoConfigurationPackage(basePackages = "com.careerpilot")
@ComponentScan(
        basePackages = "com.careerpilot",
        excludeFilters = {
                @ComponentScan.Filter(type = FilterType.CUSTOM, classes = TypeExcludeFilter.class),
                @ComponentScan.Filter(type = FilterType.CUSTOM, classes = AutoConfigurationExcludeFilter.class),
                @ComponentScan.Filter(type = FilterType.REGEX, pattern = {
                        "com\\.careerpilot\\.auth\\.security\\.SecurityConfig",
                        "com\\.careerpilot\\..*\\.config\\.InternalSecretFilter",
                        "com\\.careerpilot\\.(applications|prep)\\.web\\.ApiExceptionHandler",
                        "com\\.careerpilot\\..*ServiceApplication",
                })
        })
public class CareerPilotApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(CareerPilotApiApplication.class, args);
    }
}
