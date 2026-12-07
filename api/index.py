"""Vercel entry point: serves the FastAPI app in server/app.py as one Python function.

vercel.json sends every /api/* request here; FastAPI then routes it by path.
"""

import os
import sys
from pathlib import Path

# DuckDB wants a home folder; serverless functions may not set one.
os.environ.setdefault("HOME", "/tmp")

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))

from app import app  # noqa: E402,F401  (Vercel looks for `app`)
