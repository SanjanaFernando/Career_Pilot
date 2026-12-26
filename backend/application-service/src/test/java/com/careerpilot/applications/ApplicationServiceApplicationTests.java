package com.careerpilot.applications;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.datasource.url=jdbc:h2:mem:testdb"})
class ApplicationServiceApplicationTests {

	@Test
	void contextLoads() {
	}

}
