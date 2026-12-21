FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY src ./src
RUN mkdir classes && javac -d classes src/webapp/WebMain.java && jar cfe WebDemo.jar webapp.WebMain -C classes .

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/WebDemo.jar .
EXPOSE 8080
CMD ["java", "-jar", "WebDemo.jar"]
