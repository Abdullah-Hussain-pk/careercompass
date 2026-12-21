package webapp;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Minimal JDK-only HTTP server demo for Lab 10 (Web Deployment Demo).
 *
 * Reads the PORT environment variable (defaults to 8080), binds to 0.0.0.0,
 * and serves a simple status page for the CareerCompass semester project.
 */
public class WebMain {

    private static final DateTimeFormatter TIME_FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss 'UTC'");

    public static void main(String[] args) throws IOException {
        int port = parsePort(System.getenv("PORT"), 8080);

        // Bind to 0.0.0.0 so the server is reachable inside Docker and cloud hosts.
        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);
        server.createContext("/", new HomeHandler());
        server.setExecutor(null); // Use default single-threaded executor.
        server.start();

        System.out.println("Web server started on port " + port);
    }

    /**
     * Parses the PORT environment variable safely, falling back to the default port.
     */
    private static int parsePort(String rawPort, int defaultPort) {
        if (rawPort == null || rawPort.trim().isEmpty()) {
            return defaultPort;
        }
        try {
            int parsed = Integer.parseInt(rawPort.trim());
            return (parsed > 0 && parsed <= 65535) ? parsed : defaultPort;
        } catch (NumberFormatException ex) {
            return defaultPort;
        }
    }

    /**
     * Serves the CareerCompass landing/status HTML page with current server time.
     */
    private static class HomeHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String serverTime = ZonedDateTime.now(ZoneOffset.UTC).format(TIME_FORMATTER);
            String html = "<!DOCTYPE html>"
                    + "<html lang=\"en\">"
                    + "<head>"
                    + "<meta charset=\"UTF-8\">"
                    + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">"
                    + "<title>CareerCompass</title>"
                    + "<style>"
                    + "body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;"
                    + "display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px;}"
                    + ".card{background:#1e293b;border:1px solid #334155;border-radius:12px;max-width:560px;"
                    + "padding:32px;box-shadow:0 12px 32px rgba(0,0,0,0.35);}"
                    + "h1{margin:0 0 12px;color:#5eead4;font-size:2rem;}"
                    + "p{line-height:1.6;margin:0 0 12px;color:#cbd5e1;}"
                    + ".status{display:inline-block;margin-top:8px;padding:6px 12px;border-radius:999px;"
                    + "background:#064e3b;color:#6ee7b7;font-weight:600;font-size:0.9rem;}"
                    + ".time{margin-top:16px;font-size:0.9rem;color:#94a3b8;}"
                    + "</style>"
                    + "</head>"
                    + "<body>"
                    + "<main class=\"card\">"
                    + "<h1>CareerCompass</h1>"
                    + "<p>CareerCompass is an explainable career exploration platform that helps university "
                    + "students discover career matches using RIASEC interests and skill assessments. "
                    + "It connects students, counsellors, industry experts, and administrators in one workspace.</p>"
                    + "<span class=\"status\">Server is running.</span>"
                    + "<p class=\"time\">Server time: " + serverTime + "</p>"
                    + "</main>"
                    + "</body>"
                    + "</html>";

            byte[] responseBytes = html.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "text/html; charset=UTF-8");
            exchange.sendResponseHeaders(200, responseBytes.length);
            try (OutputStream output = exchange.getResponseBody()) {
                output.write(responseBytes);
            }
        }
    }
}
