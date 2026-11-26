"""Expression building and a *safe* arithmetic evaluator.

An air-written calculator only ever needs ``+ - * /`` and parentheses, so
we accept exactly those characters and evaluate the result with Python's
``ast`` module.  Calling ``eval()`` on user input would be a security hole;
walking the syntax tree with an allow-list is the textbook fix.

Anything that is not a number, a binary ``+ - * /``, a unary ``+``/``-`` or
parentheses raises ``ValueError``.  Division by zero returns the string
``"undefined"`` (it is a normal calculator outcome, not a crash).
"""

from __future__ import annotations

import ast

#: The only characters SkyCalc can ever put into an expression.
ALLOWED_CHARS = set("0123456789.+-*/()")
OPERATORS = set("+-*/")
MAX_LENGTH = 32


# ------------------------------------------------------------------ evaluator
def _eval_node(node):
    """Recursively evaluate an allow-listed AST node."""
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool) or not isinstance(node.value, (int, float)):
            raise ValueError("only numbers are allowed")
        return node.value

    if isinstance(node, ast.BinOp):
        left, right = _eval_node(node.left), _eval_node(node.right)
        if isinstance(node.op, ast.Add):
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            return left * right
        if isinstance(node.op, ast.Div):
            return left / right          # ZeroDivisionError handled below
        raise ValueError("operator not allowed")

    if isinstance(node, ast.UnaryOp):
        value = _eval_node(node.operand)
        if isinstance(node.op, ast.UAdd):
            return +value
        if isinstance(node.op, ast.USub):
            return -value
        raise ValueError("unary operator not allowed")

    raise ValueError(f"node not allowed: {type(node).__name__}")


def evaluate(expression):
    """Safely evaluate ``expression``.

    Returns a number, or ``"undefined"`` for division by zero.
    Raises ``ValueError`` for empty/invalid/unsafe input.
    """
    expression = str(expression).strip()
    if not expression:
        raise ValueError("empty expression")

    bad = set(expression) - ALLOWED_CHARS
    if bad:
        raise ValueError(f"characters not allowed: {''.join(sorted(bad))}")

    # ``2++3`` technically parses in Python (unary plus), but a calculator
    # should treat it as a typo rather than silently computing 5.
    for i in range(1, len(expression)):
        if expression[i] in OPERATORS and expression[i - 1] in OPERATORS:
            raise ValueError("consecutive operators")

    try:
        tree = ast.parse(expression, mode="eval")
    except SyntaxError as exc:
        raise ValueError("invalid expression") from exc

    try:
        return _eval_node(tree.body)
    except ZeroDivisionError:
        return "undefined"


def format_number(value):
    """Human-friendly number: ``5.0`` -> ``5``, ``2.5`` stays ``2.5``."""
    if isinstance(value, str):
        return value
    if isinstance(value, float):
        if value.is_integer() and abs(value) < 1e15:
            return str(int(value))
        return f"{value:.8f}".rstrip("0").rstrip(".")
    return str(value)


# ------------------------------------------------------------------ editing
def append_digit(expression, digit):
    """Append a recognised digit, concatenating multi-digit numbers."""
    expression = expression or ""
    if len(expression) >= MAX_LENGTH:
        return expression
    if expression.endswith(")"):
        expression += "*"
    return expression + str(digit)


def append_operator(expression, operator):
    """Append an operator, replacing a trailing one when necessary."""
    expression = expression or ""
    if len(expression) >= MAX_LENGTH:
        return expression
    if not expression:
        return "-" if operator == "-" else expression
    if expression[-1] in OPERATORS:
        return expression[:-1] + operator
    if expression.endswith("."):
        return expression[:-1] + operator
    if expression.endswith("("):
        return expression + "-" if operator == "-" else expression
    return expression + operator


def backspace(expression):
    return (expression or "")[:-1]


def as_operator(gesture_symbol):
    """``None`` for non-operator symbols, otherwise the arithmetic operator."""
    return gesture_symbol if gesture_symbol in OPERATORS else None
