"""Unit tests for expression building and the safe evaluator."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT))

import calculator


class CalculatorTest(unittest.TestCase):
    def test_precedence(self):
        self.assertEqual(calculator.evaluate("1+2*3"), 7)

    def test_parentheses(self):
        self.assertEqual(calculator.evaluate("(1+2)*3"), 9)

    def test_division(self):
        self.assertEqual(calculator.evaluate("10/2"), 5)

    def test_division_by_zero_is_undefined(self):
        self.assertEqual(calculator.evaluate("1/0"), "undefined")
        self.assertEqual(calculator.evaluate("5/(2-2)"), "undefined")

    def test_unary_minus(self):
        self.assertEqual(calculator.evaluate("-3+5"), 2)

    def test_invalid_expressions_are_rejected(self):
        for bad in ("2++3", "abc", "__import__('os')", "2+", "", "()",
                    "1..2", "2**8", "5%2"):
            with self.subTest(expression=bad):
                with self.assertRaises(ValueError):
                    calculator.evaluate(bad)

    def test_append_helpers(self):
        expression = calculator.append_digit("", "1")
        expression = calculator.append_digit(expression, "2")
        self.assertEqual(expression, "12")
        expression = calculator.append_operator(expression, "+")
        expression = calculator.append_digit(expression, "3")
        self.assertEqual(expression, "12+3")
        self.assertEqual(calculator.backspace(expression), "12+")

    def test_operator_replaces_trailing_operator(self):
        self.assertEqual(calculator.append_operator("12+", "*"), "12*")
        self.assertEqual(calculator.append_operator("", "+"), "")
        self.assertEqual(calculator.append_operator("", "-"), "-")

    def test_format_number(self):
        self.assertEqual(calculator.format_number(5.0), "5")
        self.assertEqual(calculator.format_number(2.5), "2.5")
        self.assertEqual(calculator.format_number("undefined"), "undefined")


if __name__ == "__main__":
    unittest.main()
