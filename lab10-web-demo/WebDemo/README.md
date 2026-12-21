# WebDemo — CareerCompass Java HTTP Server (Lab 10)

A minimal JDK-only web application (`webapp.WebMain`) built with `com.sun.net.httpserver.HttpServer` for the **Lab 10 Web Deployment Demo**. This directory is structured so it can be deployed directly as its own standalone Git repository (`Dockerfile` + `src/` + `README.md`).

## Stack

- **Language:** Java (JDK only — no external libraries or frameworks)
- **HTTP Server:** `com.sun.net.httpserver.HttpServer`
- **Container:** Multi-stage Docker build (`eclipse-temurin:17-jdk` → `eclipse-temurin:17-jre`)

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `8080` | TCP port the server listens on (binds to `0.0.0.0`). |

## Run Locally (Without Docker)

From this directory (`lab10-web-demo/WebDemo`):

```bash
mkdir -p classes
javac -encoding UTF-8 -d classes src/webapp/WebMain.java
jar cfe WebDemo.jar webapp.WebMain -C classes .
java -jar WebDemo.jar
```

On Windows PowerShell:

```powershell
New-Item -ItemType Directory -Force classes | Out-Null
javac -encoding UTF-8 -d classes src/webapp/WebMain.java
jar cfe WebDemo.jar webapp.WebMain -C classes .
java -jar WebDemo.jar
```

Open `http://localhost:8080`. The page displays:
- Heading: **CareerCompass**
- Short project description
- Status message: **Server is running.**
- Current UTC server timestamp

Console prints: `Web server started on port 8080` (or the configured `PORT`).

## Run with Docker

```bash
docker build -t web-demo .
docker run --rm -p 8080:8080 -e PORT=8080 web-demo
```

## Deploy to Render (Standalone Repo)

1. Push the contents of this folder (`Dockerfile`, `src/`, `README.md`, `.dockerignore`, `.gitignore`) to a dedicated GitHub repo (e.g., `java-web-demo`).
2. On Render, click **New + → Web Service** and connect that repository.
3. Choose **Runtime: Docker**, **Instance Type: Free**.
4. Render automatically detects `Dockerfile`, injects `PORT`, builds the multi-stage image, and starts `java -jar WebDemo.jar`.
