"""
Simple spreadsheet formula engine for evaluating cell formulas.

Supports basic functions:
- SUM(range), AVG(range), COUNT(range), MIN(range), MAX(range)
- Arithmetic: +, -, *, /
- Cell references: col_3 (references a column value in the same row)

Formulas start with '=' character.
"""

from __future__ import annotations

import logging
import re
from typing import Any

logger = logging.getLogger(__name__)

# Pattern to match cell references like col_3, col_12
CELL_REF_PATTERN = re.compile(r'\bcol_(\d+)\b')

# Pattern to match function calls like SUM(col_3, col_4) or SUM(col_3:col_5)
FUNC_PATTERN = re.compile(r'(SUM|AVG|AVERAGE|COUNT|MIN|MAX)\(([^)]+)\)', re.IGNORECASE)


# ── Safe arithmetic evaluator (replaces eval()) ────────────────

class _ArithParser:
    """
    Recursive-descent parser for simple arithmetic expressions.
    Supports: +, -, *, /, parentheses, and numeric literals (int/float/scientific).
    No eval() used — fully safe against code injection.
    """

    def __init__(self, expr: str):
        self.expr = expr
        self.pos = 0

    def parse(self) -> float:
        result = self._add_sub()
        self._skip_spaces()
        if self.pos < len(self.expr):
            raise ValueError(f"Unexpected character at position {self.pos}: '{self.expr[self.pos]}'")
        return result

    def _skip_spaces(self):
        while self.pos < len(self.expr) and self.expr[self.pos] == ' ':
            self.pos += 1

    def _add_sub(self) -> float:
        left = self._mul_div()
        while True:
            self._skip_spaces()
            if self.pos < len(self.expr) and self.expr[self.pos] in ('+', '-'):
                op = self.expr[self.pos]
                self.pos += 1
                right = self._mul_div()
                left = left + right if op == '+' else left - right
            else:
                break
        return left

    def _mul_div(self) -> float:
        left = self._unary()
        while True:
            self._skip_spaces()
            if self.pos < len(self.expr) and self.expr[self.pos] in ('*', '/'):
                op = self.expr[self.pos]
                self.pos += 1
                right = self._unary()
                if op == '/':
                    if right == 0:
                        raise ZeroDivisionError()
                    left = left / right
                else:
                    left = left * right
            else:
                break
        return left

    def _unary(self) -> float:
        self._skip_spaces()
        if self.pos < len(self.expr) and self.expr[self.pos] == '-':
            self.pos += 1
            return -self._unary()
        if self.pos < len(self.expr) and self.expr[self.pos] == '+':
            self.pos += 1
            return self._unary()
        return self._atom()

    def _atom(self) -> float:
        self._skip_spaces()
        if self.pos < len(self.expr) and self.expr[self.pos] == '(':
            self.pos += 1  # skip '('
            result = self._add_sub()
            self._skip_spaces()
            if self.pos < len(self.expr) and self.expr[self.pos] == ')':
                self.pos += 1  # skip ')'
            else:
                raise ValueError("Missing closing parenthesis")
            return result

        # Parse number (int, float, scientific notation)
        start = self.pos
        while self.pos < len(self.expr) and self.expr[self.pos] in '0123456789.eE+-':
            # Allow +/- only right after e/E
            if self.expr[self.pos] in '+-' and self.pos > start and self.expr[self.pos - 1] not in 'eE':
                break
            self.pos += 1
        if self.pos == start:
            raise ValueError(f"Expected number at position {self.pos}")
        return float(self.expr[start:self.pos])


def _safe_eval_arithmetic(expr: str) -> float:
    """Safely evaluate an arithmetic expression without using eval()."""
    return _ArithParser(expr).parse()


def is_formula(value: str | None) -> bool:
    """Check if a cell value is a formula."""
    return bool(value and isinstance(value, str) and value.startswith('='))


def _resolve_cell_value(col_id: int, row_values: dict[int, Any]) -> float | None:
    """Get numeric value from a cell reference."""
    val = row_values.get(col_id)
    if val is None:
        return None
    try:
        return float(val)
    except (ValueError, TypeError):
        return None


def _resolve_range(range_str: str, row_values: dict[int, Any]) -> list[float]:
    """
    Resolve a range specification to actual values.
    Supports: col_3, col_3:col_7, col_3,col_5,col_8
    """
    range_str = range_str.strip()
    values: list[float] = []

    # Check for range notation: col_3:col_7
    if ':' in range_str:
        parts = range_str.split(':')
        if len(parts) == 2:
            m1 = CELL_REF_PATTERN.match(parts[0].strip())
            m2 = CELL_REF_PATTERN.match(parts[1].strip())
            if m1 and m2:
                start_id = int(m1.group(1))
                end_id = int(m2.group(1))
                for col_id in range(min(start_id, end_id), max(start_id, end_id) + 1):
                    val = _resolve_cell_value(col_id, row_values)
                    if val is not None:
                        values.append(val)
        return values

    # Comma-separated references
    for ref in range_str.split(','):
        ref = ref.strip()
        m = CELL_REF_PATTERN.match(ref)
        if m:
            val = _resolve_cell_value(int(m.group(1)), row_values)
            if val is not None:
                values.append(val)
        else:
            # Try parsing as literal number
            try:
                values.append(float(ref))
            except ValueError:
                pass

    return values


def _eval_function(func_name: str, args_str: str, row_values: dict[int, Any]) -> float | str:
    """Evaluate a spreadsheet function."""
    values = _resolve_range(args_str, row_values)
    func = func_name.upper()

    if not values:
        return 0.0

    if func == 'SUM':
        return sum(values)
    elif func in ('AVG', 'AVERAGE'):
        return sum(values) / len(values)
    elif func == 'COUNT':
        return float(len(values))
    elif func == 'MIN':
        return min(values)
    elif func == 'MAX':
        return max(values)
    else:
        return f'#UNKNOWN_FUNC({func})'


def evaluate_formula(
    formula: str,
    row_values: dict[int, Any],
) -> str:
    """
    Evaluate a formula string and return the computed result.

    Args:
        formula: The formula string (e.g. '=SUM(col_3, col_4)')
        row_values: Dict mapping column_id -> cell value for the current row

    Returns:
        The computed value as a string, or an error message starting with '#'
    """
    if not is_formula(formula):
        return formula or ''

    try:
        expr = formula[1:].strip()  # Remove leading '='

        # First, resolve function calls
        def func_replacer(m: re.Match) -> str:
            result = _eval_function(m.group(1), m.group(2), row_values)
            return str(result)

        expr = FUNC_PATTERN.sub(func_replacer, expr)

        # Then, resolve remaining cell references to their values
        def ref_replacer(m: re.Match) -> str:
            col_id = int(m.group(1))
            val = _resolve_cell_value(col_id, row_values)
            return str(val) if val is not None else '0'

        expr = CELL_REF_PATTERN.sub(ref_replacer, expr)

        # Evaluate the arithmetic expression safely using recursive-descent parser
        # (no eval() — immune to code injection)
        if not re.match(r'^[\d\s+\-*/().eE]+$', expr):
            return '#INVALID_EXPR'

        result = _safe_eval_arithmetic(expr)
        # Format result
        if isinstance(result, float):
            if result == int(result):
                return str(int(result))
            return f"{result:.4f}".rstrip('0').rstrip('.')
        return str(result)

    except ZeroDivisionError:
        return '#DIV/0!'
    except Exception as e:
        logger.warning("Formula evaluation error: %s for formula: %s", e, formula)
        return '#ERROR'
