package com.careerpilot.applications.web;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

/**
 * Turns exceptions into a consistent JSON body the frontend can show:
 * { "status": 409, "message": "An account with this email already exists", "timestamp": "..." }
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    public record ApiError(int status, String message, Instant timestamp) {}

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ApiError> handleStatus(ResponseStatusException ex) {
        int status = ex.getStatusCode().value();
        String message = ex.getReason() != null ? ex.getReason() : "Request failed";
        return ResponseEntity.status(status).body(new ApiError(status, message, Instant.now()));
    }

    /** @Valid failures -> 400 with the first field error, e.g. "email: must be a well-formed email address" */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        FieldError fe = ex.getBindingResult().getFieldError();
        String message = fe != null ? fe.getField() + ": " + fe.getDefaultMessage() : "Invalid request";
        return ResponseEntity.badRequest().body(new ApiError(400, message, Instant.now()));
    }
}
