package com.careerpilot.applications.domain;

/** The hiring pipeline, in order. */
public enum ApplicationStatus {
    WISHLIST, APPLIED, ONLINE_TEST, INTERVIEW, OFFER, REJECTED, GHOSTED;

    /** Closed applications no longer need follow-ups. */
    public boolean isClosed() {
        return this == OFFER || this == REJECTED || this == GHOSTED;
    }

    /** The company responded in some way (used for "response rate"). */
    public boolean isResponse() {
        return this == ONLINE_TEST || this == INTERVIEW || this == OFFER || this == REJECTED;
    }
}
