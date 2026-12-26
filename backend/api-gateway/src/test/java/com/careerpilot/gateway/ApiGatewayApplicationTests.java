package com.careerpilot.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.datasource.url=jdbc:h2:mem:testdb"})
class ApiGatewayApplicationTests {

	@Test
	void contextLoads() {
	}

}
