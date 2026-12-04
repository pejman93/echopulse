"""Simple in-memory, per-client rate limiting for costly endpoints."""

import threading
import time
from collections import defaultdict, deque
from functools import wraps

from flask import jsonify, request


class RateLimiter:
    """Allow at most `limit` calls per client within `window` seconds."""

    def __init__(self, limit: int, window: int = 3600):
        self.limit = limit
        self.window = window
        self._hits = defaultdict(deque)
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        if self.limit <= 0:
            return True
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] > self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                return False
            hits.append(now)
            return True

    def limit_route(self, view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            if not self.allow(request.remote_addr or "unknown"):
                return jsonify({
                    'success': False,
                    'error': 'Too many requests. Please try again later.',
                    'status': 'rate_limited',
                }), 429
            return view(*args, **kwargs)
        return wrapper
