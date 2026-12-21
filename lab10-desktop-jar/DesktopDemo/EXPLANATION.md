# DesktopDemo — Structure & Viva Explanation

## 1. High-Level Purpose
`DesktopDemo` demonstrates how to package a Java Swing GUI application into a **self-contained runnable JAR** (`.jar` = Java Archive) that runs outside Apache NetBeans using `java -jar dist/DesktopDemo.jar`.

## 2. Project Structure
| Path | Role |
| --- | --- |
| `src/desktopapp/CalculatorForm.java` | Single `JFrame` subclass containing the UI layout, component fields, button listeners, validation, and `main()` method. |
| `manifest.mf` | Text metadata bundled into `META-INF/MANIFEST.MF` inside the JAR. Specifies `Main-Class: desktopapp.CalculatorForm` so the JVM knows where execution starts. |
| `build.xml` | Standard Apache Ant build entry point that imports `nbproject/build-impl.xml`. |
| `nbproject/project.xml`, `project.properties`, `build-impl.xml` | NetBeans Java SE project configuration defining Java 8 source/target, source folder (`src`), build folder (`build/classes`), and JAR output (`dist/DesktopDemo.jar`). |
| `dist/DesktopDemo.jar` | Distributable ZIP-format archive containing compiled `.class` bytecode and `META-INF/MANIFEST.MF`. |

## 3. How `CalculatorForm.java` Works
1. **Window Setup (`initComponents`)**: Sets title `"Calculator"`, `EXIT_ON_CLOSE` (stops JVM when closed), padding, and centers the window with `setLocationRelativeTo(null)`.
2. **Exact Swing Fields**:
   - `txtNumber1`, `txtNumber2` (`JTextField`) for numeric input.
   - `btnAdd`, `btnSubtract`, `btnMultiply`, `btnClear` (`JButton`) for operations.
   - `lblResult` (`JLabel`) initialized to `"Result: "`.
3. **Layout Managers**: Uses `BorderLayout` (outer frame), `GridBagLayout` (aligned label + input rows), and `FlowLayout` (centered button row) so components resize cleanly across operating systems.
4. **Event Handling & Input Validation**:
   - Each arithmetic button trims whitespace and parses both text fields with `Double.parseDouble(...)`.
   - Valid input updates `lblResult` to `"Result: " + result` (e.g., `5 + 7` becomes `"Result: 12.0"` because Java `double` formats whole numbers with `.0`).
   - Invalid input (letters, symbols, empty fields) throws `NumberFormatException`, caught to display `JOptionPane.showMessageDialog(this, "Please enter valid numbers.")` instead of crashing.
   - `btnClear` clears both text fields, resets `lblResult` to `"Result: "`, and returns focus to `txtNumber1`.
5. **Event Dispatch Thread (EDT)**: `main()` calls `EventQueue.invokeLater(...)` because Swing components are not thread-safe and must be created and updated on the EDT.

## 4. Likely Viva Questions
- **What is inside a JAR?** Compiled `.class` files, resources, and `META-INF/MANIFEST.MF` packaged in ZIP format.
- **Why does `java -jar` need `Main-Class`?** Without `Main-Class` in the manifest, the JVM cannot tell which class holds `public static void main(String[] args)`.
- **What did `jar cfe` mean?** `c` = create archive, `f` = output filename, `e` = entry-point (`Main-Class`) written automatically into the manifest.
- **Why use Java 8 compatibility?** Anonymous inner classes and standard Swing APIs compile cleanly on Java 8 through Java 26 without needing newer language features.
- **How do you run it on another PC?** Install Java (JRE/JDK 8+) and run `java -jar DesktopDemo.jar` (or double-click it).
