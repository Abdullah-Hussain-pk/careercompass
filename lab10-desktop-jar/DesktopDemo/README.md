# DesktopDemo — Java Swing Calculator (Lab 10)

A NetBeans Ant-compatible Java Swing desktop calculator packaged as a runnable JAR (`dist/DesktopDemo.jar`) for **Lab 10: Creating and Executing JAR Files**.

## Features

- Window title: `Calculator`, closes application on exit (`EXIT_ON_CLOSE`).
- Exact Lab 10 component names: `txtNumber1`, `txtNumber2`, `btnAdd`, `lblResult` (initial text `"Result: "`).
- Practice task extensions: `btnSubtract`, `btnMultiply`, and `btnClear`.
- Parses input using `Double.parseDouble(...trim())` and shows `"Result: " + value` (e.g., `5 + 7` displays `"Result: 12.0"`).
- Displays a `JOptionPane` dialog (`"Please enter valid numbers."`) on invalid (`NumberFormatException`) input.
- Launches safely on the Swing Event Dispatch Thread using `EventQueue.invokeLater`.

## Requirements / Java Version

- Source and bytecode target: **Java 8 (`1.8`)** compatible syntax.
- Verified locally with **JDK 26.0.1** (`javac --release 8` / `java -version`).
- Requires a desktop GUI environment (Windows/macOS/Linux with display or Xvfb) to open the window.

## Run Outside NetBeans

From this directory (`lab10-desktop-jar/DesktopDemo`):

```bash
java -jar dist/DesktopDemo.jar
```

On Windows, you can also double-click `dist/DesktopDemo.jar` if `.jar` files are associated with Java (`javaw.exe`).

## Build from Source

### Using `javac` and `jar` (no NetBeans/Ant required)

```bash
mkdir -p build/classes dist
javac --release 8 -encoding UTF-8 -d build/classes src/desktopapp/CalculatorForm.java
jar cfe dist/DesktopDemo.jar desktopapp.CalculatorForm -C build/classes .
```

On Windows PowerShell:

```powershell
New-Item -ItemType Directory -Force build/classes, dist | Out-Null
javac --release 8 -encoding UTF-8 -d build/classes src/desktopapp/CalculatorForm.java
jar cfe dist/DesktopDemo.jar desktopapp.CalculatorForm -C build/classes .
```

### Using Apache Ant / NetBeans

Open this folder in Apache NetBeans (it recognizes `build.xml` and `nbproject/`), or run:

```bash
ant clean jar
```

*(Note: Apache Ant was not installed on the build machine used to verify this submission, so the JAR was built with `javac --release 8` + `jar cfe`.)*

## Project Layout

- `src/desktopapp/CalculatorForm.java` — Main Swing JFrame and event handlers.
- `manifest.mf` — JAR manifest declaring `Main-Class: desktopapp.CalculatorForm`.
- `build.xml` — Ant entry script.
- `nbproject/` — NetBeans Ant project metadata (`project.xml`, `project.properties`, `build-impl.xml`).
- `dist/DesktopDemo.jar` — Compiled runnable JAR.
- `EXPLANATION.md` — Concise viva defense guide.
- `TESTING_LOG.md` — Verification log.
