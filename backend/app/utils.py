import re
from decimal import Decimal, InvalidOperation
from flask import jsonify

def error(message, status=400):
    return jsonify({"success": False, "message": message}), status

def slugify(value):
    value = re.sub(r"[^a-zA-Z0-9]+", "-", (value or "").strip().lower()).strip("-")
    return value or "item"

def money(value, default="0"):
    try:
        amount = Decimal(str(value if value is not None else default))
        if amount < 0:
            raise InvalidOperation
        return amount
    except (InvalidOperation, ValueError):
        raise ValueError("Price must be a valid non-negative number")
