package desktopapp;

import java.awt.BorderLayout;
import java.awt.EventQueue;
import java.awt.FlowLayout;
import java.awt.Font;
import java.awt.GridBagConstraints;
import java.awt.GridBagLayout;
import java.awt.Insets;
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTextField;
import javax.swing.SwingConstants;

/**
 * Desktop Swing Calculator application for Lab 10 (Creating and Executing JAR Files).
 *
 * Compatible with Java 8 and later. Built as a NetBeans Ant-compatible Java Application
 * with package {@code desktopapp} and main class {@code desktopapp.CalculatorForm}.
 */
public class CalculatorForm extends JFrame {

    // Exact component variable names required by the Lab 10 sheet.
    private JTextField txtNumber1;
    private JTextField txtNumber2;
    private JButton btnAdd;
    private JButton btnSubtract;
    private JButton btnMultiply;
    private JButton btnClear;
    private JLabel lblResult;

    /**
     * Constructs the Calculator window and initializes all Swing components.
     */
    public CalculatorForm() {
        initComponents();
    }

    /**
     * Creates, lays out, and wires event listeners for every GUI component.
     */
    private void initComponents() {
        // Configure main JFrame window properties.
        setTitle("Calculator");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setResizable(false);

        // Outer container with padding around the form.
        JPanel mainPanel = new JPanel(new BorderLayout(12, 12));
        mainPanel.setBorder(BorderFactory.createEmptyBorder(16, 18, 16, 18));

        // Optional title banner for clarity.
        JLabel lblHeading = new JLabel("Simple Calculator", SwingConstants.CENTER);
        lblHeading.setFont(new Font("SansSerif", Font.BOLD, 16));
        mainPanel.add(lblHeading, BorderLayout.NORTH);

        // Input grid holding the two labeled numeric text fields.
        JPanel inputPanel = new JPanel(new GridBagLayout());
        GridBagConstraints gbc = new GridBagConstraints();
        gbc.insets = new Insets(6, 6, 6, 6);
        gbc.fill = GridBagConstraints.HORIZONTAL;

        JLabel lblNum1 = new JLabel("Number 1:");
        txtNumber1 = new JTextField(14);
        txtNumber1.setName("txtNumber1");

        JLabel lblNum2 = new JLabel("Number 2:");
        txtNumber2 = new JTextField(14);
        txtNumber2.setName("txtNumber2");

        gbc.gridx = 0;
        gbc.gridy = 0;
        gbc.weightx = 0.0;
        inputPanel.add(lblNum1, gbc);

        gbc.gridx = 1;
        gbc.gridy = 0;
        gbc.weightx = 1.0;
        inputPanel.add(txtNumber1, gbc);

        gbc.gridx = 0;
        gbc.gridy = 1;
        gbc.weightx = 0.0;
        inputPanel.add(lblNum2, gbc);

        gbc.gridx = 1;
        gbc.gridy = 1;
        gbc.weightx = 1.0;
        inputPanel.add(txtNumber2, gbc);

        mainPanel.add(inputPanel, BorderLayout.CENTER);

        // Bottom container holds action buttons and the result label.
        JPanel bottomPanel = new JPanel(new BorderLayout(8, 10));

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.CENTER, 8, 4));
        btnAdd = new JButton("Add");
        btnAdd.setName("btnAdd");

        btnSubtract = new JButton("Subtract");
        btnSubtract.setName("btnSubtract");

        btnMultiply = new JButton("Multiply");
        btnMultiply.setName("btnMultiply");

        btnClear = new JButton("Clear");
        btnClear.setName("btnClear");

        buttonPanel.add(btnAdd);
        buttonPanel.add(btnSubtract);
        buttonPanel.add(btnMultiply);
        buttonPanel.add(btnClear);

        // Result label starts with the exact required prefix "Result: ".
        lblResult = new JLabel("Result: ", SwingConstants.CENTER);
        lblResult.setName("lblResult");
        lblResult.setFont(new Font("SansSerif", Font.BOLD, 14));
        lblResult.setBorder(BorderFactory.createEmptyBorder(6, 4, 2, 4));

        bottomPanel.add(buttonPanel, BorderLayout.NORTH);
        bottomPanel.add(lblResult, BorderLayout.SOUTH);

        mainPanel.add(bottomPanel, BorderLayout.SOUTH);

        // Wire button action listeners (anonymous inner classes for Java 8+ clarity).
        btnAdd.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                btnAddActionPerformed(e);
            }
        });

        btnSubtract.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                btnSubtractActionPerformed(e);
            }
        });

        btnMultiply.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                btnMultiplyActionPerformed(e);
            }
        });

        btnClear.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                btnClearActionPerformed(e);
            }
        });

        setContentPane(mainPanel);
        pack();
        setLocationRelativeTo(null); // Center the window on screen.
    }

    /**
     * Handles Add button clicks: parses both fields as doubles and displays their sum.
     */
    private void btnAddActionPerformed(ActionEvent evt) {
        try {
            double num1 = Double.parseDouble(txtNumber1.getText().trim());
            double num2 = Double.parseDouble(txtNumber2.getText().trim());
            double sum = num1 + num2;
            lblResult.setText("Result: " + sum);
        } catch (NumberFormatException ex) {
            showInvalidInputDialog();
        }
    }

    /**
     * Handles Subtract button clicks: parses both fields as doubles and displays their difference.
     */
    private void btnSubtractActionPerformed(ActionEvent evt) {
        try {
            double num1 = Double.parseDouble(txtNumber1.getText().trim());
            double num2 = Double.parseDouble(txtNumber2.getText().trim());
            double difference = num1 - num2;
            lblResult.setText("Result: " + difference);
        } catch (NumberFormatException ex) {
            showInvalidInputDialog();
        }
    }

    /**
     * Handles Multiply button clicks: parses both fields as doubles and displays their product.
     */
    private void btnMultiplyActionPerformed(ActionEvent evt) {
        try {
            double num1 = Double.parseDouble(txtNumber1.getText().trim());
            double num2 = Double.parseDouble(txtNumber2.getText().trim());
            double product = num1 * num2;
            lblResult.setText("Result: " + product);
        } catch (NumberFormatException ex) {
            showInvalidInputDialog();
        }
    }

    /**
     * Handles Clear button clicks: empties both input fields and resets the result label.
     */
    private void btnClearActionPerformed(ActionEvent evt) {
        txtNumber1.setText("");
        txtNumber2.setText("");
        lblResult.setText("Result: ");
        txtNumber1.requestFocusInWindow();
    }

    /**
     * Displays the standard error dialog when either text field is not a valid number.
     */
    private void showInvalidInputDialog() {
        JOptionPane.showMessageDialog(this, "Please enter valid numbers.");
    }

    /**
     * Application entry point. Launches the Swing UI on the Event Dispatch Thread (EDT).
     *
     * @param args command-line arguments (unused)
     */
    public static void main(String[] args) {
        EventQueue.invokeLater(new Runnable() {
            @Override
            public void run() {
                new CalculatorForm().setVisible(true);
            }
        });
    }
}
