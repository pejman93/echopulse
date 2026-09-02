"""Production WSGI entry point used by Gunicorn and hosting platforms."""

from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent / "src"))

from hopes_sorrows.web.api.app import create_app


app = create_app()
