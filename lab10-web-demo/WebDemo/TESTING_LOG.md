# WebDemo — Testing Log

Environment: Windows, JDK `26.0.1` (`javac` + `jar cfe WebDemo.jar webapp.WebMain -C classes .`).

| Test | Input | Expected | Actual | Pass/Fail |
| --- | --- | --- | --- | --- |
| Compile & package JAR | `javac` + `jar cfe WebDemo.jar webapp.WebMain -C classes .` | Exit 0 | `JAVAC_EXIT=0`, `JAR_EXIT=0` | Pass |
| Startup console message | `java -jar WebDemo.jar` (no `PORT` env) | Prints `Web server started on port 8080` | `Web server started on port 8080` | Pass |
| Valid GET `/` on default port | `GET http://localhost:8080/` | HTTP 200, HTML with `CareerCompass`, description, `Server is running.`, UTC timestamp | HTTP 200, `text/html; charset=UTF-8`, heading `<h1>CareerCompass</h1>`, RIASEC description, `Server is running.`, `Server time: YYYY-MM-DD HH:MM:SS UTC` | Pass |
| Custom `PORT` env override | `PORT=9090 java -jar WebDemo.jar`, `GET http://localhost:9090/` | HTTP 200 with `CareerCompass` page | HTTP 200, `HAS_CAREERCOMPASS=True` | Pass |
| Invalid `PORT` env fallback | `PORT=invalid` (code path in `parsePort`) | Falls back safely to default port `8080` | TO RUN ON LIVE SITE / container (code verified in `WebMain.parsePort`) | Pending Manual |
| Docker image build | `docker build -t web-demo .` | Multi-stage image builds cleanly | NOT VERIFIED — Docker is not installed on this machine | Unverified |
| Live HTTPS deployment | Public Render URL | Loads over HTTPS with current server time | TO RUN ON LIVE SITE | Pending Manual |
