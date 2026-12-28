# Build context is backend/ (not this folder): the app compiles the auth, application and prep sources.
#   docker build -f backend/careerpilot-api/Dockerfile backend

# ---- Stage 1: build the jar with the Maven Wrapper ----
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app/careerpilot-api
COPY careerpilot-api/.mvn .mvn
COPY careerpilot-api/mvnw careerpilot-api/pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline || true
COPY auth-service/src/main /app/auth-service/src/main
COPY application-service/src/main /app/application-service/src/main
COPY prep-service/src/main /app/prep-service/src/main
COPY careerpilot-api/src src
RUN ./mvnw -q -B -DskipTests package

# ---- Stage 2: small runtime image (JRE only) ----
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/careerpilot-api/target/*.jar app.jar
# Faster boot on small (0.1 CPU) hosts: C1-only JIT, single-threaded GC, smaller thread stacks
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-XX:TieredStopAtLevel=1", "-XX:+UseSerialGC", "-Xss512k", "-jar", "app.jar"]
