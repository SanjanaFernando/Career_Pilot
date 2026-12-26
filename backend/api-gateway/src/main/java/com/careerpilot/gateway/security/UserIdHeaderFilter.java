package com.careerpilot.gateway.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Runs for every routed request:
 *  1. Removes any X-User-Id / X-Internal-Secret header sent by the client (so nobody can impersonate another user)
 *  2. If the request is authenticated, adds X-User-Id = the JWT "sub" claim (the user id)
 *  3. If configured, adds X-Internal-Secret so downstream services know the call came through the gateway
 * Downstream services simply read @RequestHeader("X-User-Id").
 */
@Component
public class UserIdHeaderFilter implements GlobalFilter, Ordered {

    public static final String USER_ID_HEADER = "X-User-Id";
    public static final String INTERNAL_SECRET_HEADER = "X-Internal-Secret";

    private final String internalSecret;

    public UserIdHeaderFilter(@Value("${app.internal-secret:}") String internalSecret) {
        this.internalSecret = internalSecret;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest stripped = exchange.getRequest().mutate()
                .headers(h -> {
                    h.remove(USER_ID_HEADER);
                    h.remove(INTERNAL_SECRET_HEADER);
                    if (!internalSecret.isEmpty()) h.set(INTERNAL_SECRET_HEADER, internalSecret);
                })
                .build();

        return ReactiveSecurityContextHolder.getContext()
                .map(ctx -> ctx.getAuthentication())
                .filter(JwtAuthenticationToken.class::isInstance)
                .map(auth -> ((JwtAuthenticationToken) auth).getToken().getSubject())
                .map(userId -> stripped.mutate().header(USER_ID_HEADER, userId).build())
                .defaultIfEmpty(stripped)
                .flatMap(req -> chain.filter(exchange.mutate().request(req).build()));
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
