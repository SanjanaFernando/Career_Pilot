package com.careerpilot.prep.domain;

import java.util.List;

/** Common fresher interview questions, so a new user has something to practise on day one. */
public final class StarterPack {

    private StarterPack() {}

    public record Item(Category category, String question, String answer) {}

    public static final List<Item> ITEMS = List.of(
            new Item(Category.HR, "Tell me about yourself.",
                    "Present -> Past -> Future: degree + key skills, 1-2 projects with impact, why this role."),
            new Item(Category.HR, "Why should we hire you as a fresher?",
                    "Quick learner (give proof), relevant projects, eagerness, culture fit. Back every claim with an example."),
            new Item(Category.HR, "Where do you see yourself in 5 years?",
                    "Growing into a strong engineer in this domain, owning features, mentoring juniors."),
            new Item(Category.JAVA, "Difference between JDK, JRE and JVM?",
                    "JVM runs bytecode; JRE = JVM + libraries to run apps; JDK = JRE + compiler & dev tools."),
            new Item(Category.JAVA, "What is the difference between == and equals()?",
                    "== compares references (or primitive values); equals() compares logical content, can be overridden."),
            new Item(Category.JAVA, "Explain HashMap internal working.",
                    "Array of buckets; hashCode -> bucket index; collisions as linked list / tree (Java 8+, >8 nodes); resize at 0.75 load factor."),
            new Item(Category.JAVA, "What are the four pillars of OOP?",
                    "Encapsulation, Abstraction, Inheritance, Polymorphism – give a real example of each."),
            new Item(Category.SPRING, "What is Dependency Injection / IoC?",
                    "The container creates objects and injects their dependencies instead of classes creating them -> loose coupling, testability."),
            new Item(Category.SPRING, "Difference between @Component, @Service, @Repository and @Controller?",
                    "All are stereotypes for component scanning; @Repository adds exception translation, @Controller handles web requests."),
            new Item(Category.SPRING, "What is a microservice and what problems does an API Gateway solve?",
                    "Small independently deployable service owning its data. Gateway = single entry point: routing, auth, rate limiting, CORS."),
            new Item(Category.DATABASE, "What is normalization? Explain 1NF, 2NF, 3NF.",
                    "Organising tables to reduce redundancy. 1NF atomic values; 2NF no partial dependency; 3NF no transitive dependency."),
            new Item(Category.DATABASE, "Difference between INNER JOIN and LEFT JOIN?",
                    "INNER returns only matching rows; LEFT returns all rows from the left table plus matches (NULL otherwise)."),
            new Item(Category.DSA, "Reverse a linked list – explain your approach and complexity.",
                    "Iterate with prev/curr/next pointers, flip curr.next to prev. O(n) time, O(1) space."),
            new Item(Category.DSA, "How do you detect a cycle in a linked list?",
                    "Floyd's tortoise and hare: slow moves 1, fast moves 2; if they meet there is a cycle. O(n), O(1)."),
            new Item(Category.DSA, "Find two numbers in an array that add up to a target.",
                    "One pass with a HashMap of value -> index; check if target - x is already in the map. O(n).")
    );
}
