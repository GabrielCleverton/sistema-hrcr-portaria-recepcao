# ---------- Build ----------
FROM maven:3.9-eclipse-temurin-8 AS build
WORKDIR /build

# Cache de dependências
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q -DskipTests clean package

# ---------- Runtime ----------
FROM eclipse-temurin:8-jre-jammy
WORKDIR /app

# Pasta do banco H2 em arquivo (em plano com disco persistente, monte o volume em /app/data)
RUN mkdir -p /app/data

COPY --from=build /build/target/portaria-*.jar /app/app.jar

ENV PORT=8080 \
    SPRING_DATASOURCE_URL="jdbc:h2:file:/app/data/portariadb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE" \
    H2_CONSOLE_ENABLED=false

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT} -jar /app/app.jar"]
