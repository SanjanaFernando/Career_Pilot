package com.careerpilot.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;

/**
 * Servlet version of the gateway's UserIdHeaderFilter. The controllers read
 * {@code @RequestHeader("X-User-Id")}, so for every request this filter:
 *  1. hides any X-User-Id / X-Internal-Secret header the client sent (nobody can impersonate another user)
 *  2. if the JWT was valid, exposes X-User-Id = the token's "sub" claim (the user id)
 * Runs inside the Spring Security chain right after the bearer token has been verified.
 */
class UserIdHeaderFilter extends OncePerRequestFilter {

    static final String USER_ID_HEADER = "X-User-Id";
    static final String INTERNAL_SECRET_HEADER = "X-Internal-Secret";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userId = auth instanceof JwtAuthenticationToken jwt ? jwt.getToken().getSubject() : null;
        chain.doFilter(new UserIdRequest(request, userId), response);
    }

    private static final class UserIdRequest extends HttpServletRequestWrapper {

        private final String userId;

        UserIdRequest(HttpServletRequest request, String userId) {
            super(request);
            this.userId = userId;
        }

        private static boolean isUserId(String name) {
            return USER_ID_HEADER.equalsIgnoreCase(name);
        }

        private static boolean isHidden(String name) {
            return isUserId(name) || INTERNAL_SECRET_HEADER.equalsIgnoreCase(name);
        }

        @Override
        public String getHeader(String name) {
            if (isUserId(name)) return userId;
            return isHidden(name) ? null : super.getHeader(name);
        }

        @Override
        public Enumeration<String> getHeaders(String name) {
            if (isUserId(name)) return userId == null ? Collections.emptyEnumeration() : Collections.enumeration(List.of(userId));
            return isHidden(name) ? Collections.emptyEnumeration() : super.getHeaders(name);
        }

        @Override
        public Enumeration<String> getHeaderNames() {
            List<String> names = Collections.list(super.getHeaderNames()).stream().filter(n -> !isHidden(n)).toList();
            if (userId == null) return Collections.enumeration(names);
            List<String> withUserId = new java.util.ArrayList<>(names);
            withUserId.add(USER_ID_HEADER);
            return Collections.enumeration(withUserId);
        }
    }
}
