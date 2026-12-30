FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN mvn -B -q package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /build/target/taskflow-1.0.jar /app/taskflow.jar
ENV SERVER_ADDRESS=0.0.0.0 SERVER_PORT=10000     SPRING_DATASOURCE_HIKARI_MAXIMUMPOOLSIZE=3     SPRING_DATASOURCE_HIKARI_MINIMUMIDLE=0     JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=55 -XX:ActiveProcessorCount=2"
EXPOSE 10000
USER 10001
ENTRYPOINT ["java","-jar","/app/taskflow.jar"]
