# DesktopDemo — Testing Log

Environment: Windows, JDK `26.0.1` (`javac --release 8`), JAR built via `javac` + `jar cfe dist/DesktopDemo.jar desktopapp.CalculatorForm -C build/classes .`.

Automated Swing verification executed the real `CalculatorForm` components (`txtNumber1`, `txtNumber2`, `btnAdd`, `btnSubtract`, `btnMultiply`, `btnClear`, `lblResult`) on the Swing Event Dispatch Thread via reflection (`CalcVerify`).

| Test | Input | Expected | Actual | Pass/Fail |
| --- | --- | --- | --- | --- |
| Build & manifest check | `javac --release 8` + `jar cfe` | Exit 0; `Main-Class: desktopapp.CalculatorForm` in manifest | Exit 0 (3 JDK 26 deprecation warnings about Java 8 source/target); manifest contains `Main-Class: desktopapp.CalculatorForm` | Pass |
| Launch JAR outside NetBeans | `java -jar dist/DesktopDemo.jar` | Starts without crashing (`HasExited=False`) | Process stayed running for 2s check (`HasExited=False`); terminated cleanly afterward | Pass |
| Window title & close op | Instantiate `CalculatorForm` | Title `"Calculator"`, `EXIT_ON_CLOSE` | Title `"Calculator"`, `EXIT_ON_CLOSE`, initial `lblResult` = `"Result: "` | Pass |
| Valid Addition (with spaces) | `" 5 "` and `" 7 "`, click `btnAdd` | `"Result: 12.0"` | `"Result: 12.0"` | Pass |
| Valid Subtraction | `"10"` and `"3.5"`, click `btnSubtract` | `"Result: 6.5"` | `"Result: 6.5"` | Pass |
| Valid Multiplication | `"4"` and `"6"`, click `btnMultiply` | `"Result: 24.0"` | `"Result: 24.0"` | Pass |
| Clear button | Click `btnClear` after calculation | Fields empty, `lblResult` = `"Result: "` | `txtNumber1=""`, `txtNumber2=""`, `lblResult="Result: "` | Pass |
| Invalid input (non-numeric) | `"abc"` and `"5"`, click `btnAdd` | `JOptionPane` shows `"Please enter valid numbers."` | TO RUN ON LIVE DESKTOP (modal dialog skipped in non-interactive script to avoid blocking) | Pending Manual |
| Invalid input (empty field) | `""` and `"7"`, click `btnSubtract` | `JOptionPane` shows `"Please enter valid numbers."` | TO RUN ON LIVE DESKTOP (modal dialog skipped in non-interactive script to avoid blocking) | Pending Manual |
| Ant build check | `ant clean jar` | Produces `dist/DesktopDemo.jar` | NOT VERIFIED — Apache Ant is not installed on this machine | Unverified |
