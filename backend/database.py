import os
import sqlite3
from datetime import datetime

# Store the SQLite database inside the backend/ folder regardless of working directory
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "load_balancer.db")


class ClosingConnection(sqlite3.Connection):
    """SQLite connection that commits/rolls back AND closes its FDs on exit."""

    def __exit__(self, exc_type, exc_val, exc_tb):
        try:
            return super().__exit__(exc_type, exc_val, exc_tb)
        finally:
            self.close()


def get_connection():
    """Open a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH, timeout=5.0, factory=ClosingConnection)
    conn.row_factory = sqlite3.Row
    return conn


def current_timestamp():
    """Return the current local timestamp formatted as YYYY-MM-DD HH:MM:SS."""
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def init_db():
    """Create database tables if they do not already exist and run safe migrations."""
    with get_connection() as conn:
        # WAL mode lets multiple scripts (load balancer, health checker, API)
        # read and write safely at the same time.
        conn.execute("PRAGMA journal_mode=WAL;")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS request_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                client_address TEXT,
                request_message TEXT,
                selected_server TEXT,
                response TEXT NOT NULL,
                status TEXT NOT NULL,
                response_time_ms REAL
            )
            """
        )

        # Safe non-destructive migration for existing databases
        columns = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(request_logs)").fetchall()
        }
        if "response_time_ms" not in columns:
            conn.execute(
                "ALTER TABLE request_logs ADD COLUMN response_time_ms REAL"
            )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS server_health (
                server_name TEXT PRIMARY KEY,
                host TEXT NOT NULL,
                port INTEGER NOT NULL,
                status TEXT NOT NULL,
                last_checked TEXT NOT NULL,
                failure_reason TEXT
            )
            """
        )

        health_cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(server_health)").fetchall()
        }
        if "failure_reason" not in health_cols:
            conn.execute(
                "ALTER TABLE server_health ADD COLUMN failure_reason TEXT"
            )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS incidents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                server_name TEXT NOT NULL,
                event_type TEXT NOT NULL,
                reason TEXT NOT NULL,
                lb_response TEXT NOT NULL,
                failover_status TEXT NOT NULL,
                severity TEXT NOT NULL
            )
            """
        )

        conn.commit()


def log_request(
    client_address,
    request_message,
    selected_server,
    response,
    status,
    response_time_ms=None,
):
    """Insert a handled request into request_logs and return its request ID."""
    timestamp = current_timestamp()
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO request_logs (
                timestamp,
                client_address,
                request_message,
                selected_server,
                response,
                status,
                response_time_ms
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                timestamp,
                client_address,
                request_message,
                selected_server,
                response,
                status,
                response_time_ms,
            ),
        )
        conn.commit()
        return cursor.lastrowid


def update_server_health(
    server_name,
    host,
    port,
    is_online,
    failure_reason=None,
):
    """Save the latest ONLINE/OFFLINE status and optional failure reason."""
    status_text = "ONLINE" if is_online else "OFFLINE"
    checked_at = current_timestamp()
    reason_val = None if is_online else failure_reason

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO server_health (server_name, host, port, status, last_checked, failure_reason)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(server_name) DO UPDATE SET
                host = excluded.host,
                port = excluded.port,
                status = excluded.status,
                last_checked = excluded.last_checked,
                failure_reason = CASE
                    WHEN excluded.status = 'ONLINE' THEN NULL
                    WHEN excluded.failure_reason IS NOT NULL THEN excluded.failure_reason
                    ELSE server_health.failure_reason
                END
            """,
            (server_name, host, port, status_text, checked_at, reason_val),
        )
        conn.commit()


def log_incident(
    server_name,
    event_type,
    reason,
    lb_response,
    failover_status,
    severity="WARNING",
):
    """Insert an incident event (failure, recovery, overload, failover) into incidents."""
    timestamp = current_timestamp()
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO incidents (
                timestamp,
                server_name,
                event_type,
                reason,
                lb_response,
                failover_status,
                severity
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                timestamp,
                server_name,
                event_type,
                reason,
                lb_response,
                failover_status,
                severity,
            ),
        )
        conn.commit()
        return cursor.lastrowid


def get_incidents(limit=30):
    """Return recent incidents (newest first)."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, timestamp, server_name, event_type,
                   reason, lb_response, failover_status, severity
            FROM incidents
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        return [dict(row) for row in rows]


def get_server_health():
    """Return the latest status of all tracked backend servers."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT server_name, host, port, status, last_checked, failure_reason
            FROM server_health
            ORDER BY port ASC
            """
        ).fetchall()
        return [dict(row) for row in rows]


def _build_log_filters(status=None, server=None, search=None):
    """Build parameterized SQL WHERE clause and bindings for request_logs."""
    clauses = []
    params = []

    if status and status != "ALL":
        clauses.append("status = ?")
        params.append(status)

    if server and server != "ALL":
        clauses.append("selected_server = ?")
        params.append(server)

    if search:
        term = f"%{search.strip()}%"
        clauses.append(
            "("
            "CAST(id AS TEXT) LIKE ? OR "
            "COALESCE(request_message, '') LIKE ? OR "
            "COALESCE(response, '') LIKE ? OR "
            "COALESCE(selected_server, '') LIKE ? OR "
            "COALESCE(client_address, '') LIKE ?"
            ")"
        )
        params.extend([term, term, term, term, term])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params


def count_request_logs(status=None, server=None, search=None):
    """Return the total count of request_logs matching optional filters."""
    where_sql, params = _build_log_filters(status=status, server=server, search=search)
    with get_connection() as conn:
        row = conn.execute(
            f"SELECT COUNT(*) AS cnt FROM request_logs {where_sql}",
            params,
        ).fetchone()
        return row["cnt"] if row else 0


def get_request_logs(limit=50, offset=0, status=None, server=None, search=None):
    """Return recent request logs (newest first) with optional filtering and pagination."""
    where_sql, params = _build_log_filters(status=status, server=server, search=search)
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT id, timestamp, client_address, request_message,
                   selected_server, response, status, response_time_ms
            FROM request_logs
            {where_sql}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
        return [dict(row) for row in rows]


def get_stats():
    """Return overall request statistics and per-server request distribution."""
    with get_connection() as conn:
        totals = conn.execute(
            """
            SELECT
                COUNT(*) AS total_requests,
                SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) AS successful_requests,
                SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed_requests,
                AVG(CASE WHEN response_time_ms IS NOT NULL THEN response_time_ms END) AS avg_response_time_ms
            FROM request_logs
            """
        ).fetchone()

        distribution_rows = conn.execute(
            """
            SELECT
                selected_server,
                COUNT(*) AS request_count,
                AVG(CASE WHEN response_time_ms IS NOT NULL THEN response_time_ms END) AS avg_response_time_ms,
                MAX(timestamp) AS last_activity
            FROM request_logs
            WHERE status = 'SUCCESS' AND selected_server IS NOT NULL
            GROUP BY selected_server
            ORDER BY selected_server ASC
            """
        ).fetchall()

        avg_ms = totals["avg_response_time_ms"]

        return {
            "total_requests": totals["total_requests"] or 0,
            "successful_requests": totals["successful_requests"] or 0,
            "failed_requests": totals["failed_requests"] or 0,
            "avg_response_time_ms": round(avg_ms, 2) if avg_ms is not None else None,
            "distribution": [
                {
                    "server": row["selected_server"],
                    "requests": row["request_count"],
                    "avg_response_time_ms": (
                        round(row["avg_response_time_ms"], 2)
                        if row["avg_response_time_ms"] is not None
                        else None
                    ),
                    "last_activity": row["last_activity"],
                }
                for row in distribution_rows
            ],
        }


def get_analytics(bucket_limit=24, latency_limit=40):
    """Return historical traffic buckets and recent latency samples from SQLite."""
    with get_connection() as conn:
        bucket_rows = conn.execute(
            """
            SELECT
                substr(timestamp, 1, 16) AS time_bucket,
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) AS success,
                SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed,
                AVG(CASE WHEN response_time_ms IS NOT NULL THEN response_time_ms END) AS avg_response_time_ms
            FROM request_logs
            GROUP BY time_bucket
            ORDER BY time_bucket DESC
            LIMIT ?
            """,
            (bucket_limit,),
        ).fetchall()

        latency_rows = conn.execute(
            """
            SELECT id, timestamp, selected_server, status, response_time_ms
            FROM request_logs
            WHERE response_time_ms IS NOT NULL
            ORDER BY id DESC
            LIMIT ?
            """,
            (latency_limit,),
        ).fetchall()

        traffic_series = [
            {
                "bucket": row["time_bucket"],
                "label": (
                    row["time_bucket"][11:]
                    if len(row["time_bucket"]) >= 16
                    else row["time_bucket"]
                ),
                "total": row["total"] or 0,
                "success": row["success"] or 0,
                "failed": row["failed"] or 0,
                "avg_response_time_ms": (
                    round(row["avg_response_time_ms"], 2)
                    if row["avg_response_time_ms"] is not None
                    else None
                ),
            }
            for row in reversed(bucket_rows)
        ]

        latency_series = [
            {
                "id": row["id"],
                "label": f"#{row['id']}",
                "timestamp": row["timestamp"],
                "server": row["selected_server"],
                "status": row["status"],
                "response_time_ms": round(row["response_time_ms"], 2),
            }
            for row in reversed(latency_rows)
        ]

        return {
            "traffic_series": traffic_series,
            "latency_series": latency_series,
        }
