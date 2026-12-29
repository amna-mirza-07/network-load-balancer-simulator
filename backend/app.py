import json
import os
import queue
import shlex
import signal
import socket
import subprocess
import sys
import threading
import time
import uuid
from flask import Flask, jsonify, request

from database import (
    count_request_logs,
    current_timestamp,
    get_analytics,
    get_connection,
    get_incidents,
    get_request_logs,
    get_server_health,
    get_stats,
    init_db,
    log_incident,
    log_request,
    update_server_health,
)

# --- Configuration ---
API_HOST = "127.0.0.1"
API_PORT = 5000

LOAD_BALANCER_HOST = "127.0.0.1"
LOAD_BALANCER_PORT = 9000

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))

BACKENDS = [
    {
        "id": 1,
        "name": "Server 1",
        "host": "127.0.0.1",
        "port": 9001,
        "script": "backend_server.py",
    },
    {
        "id": 2,
        "name": "Server 2",
        "host": "127.0.0.1",
        "port": 9002,
        "script": "backend_server2.py",
    },
    {
        "id": 3,
        "name": "Server 3",
        "host": "127.0.0.1",
        "port": 9003,
        "script": "backend_server3.py",
    },
]

ALLOWED_ORIGINS = {
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
}

# Keeps track of backend server processes started through this API
managed_processes = {}

# Short TTL cache prevents duplicate TCP probes when endpoints poll concurrently
_servers_cache_lock = threading.Lock()
_servers_cache_data = None
_servers_cache_time = 0.0
SERVERS_CACHE_TTL = 0.8  # seconds

# Track recent OFFLINE <-> ONLINE transitions
_last_known_online = {}
_recovering_until = {}
RECOVERING_WINDOW_SECONDS = 4.0

# Configurable overload thresholds & controlled queue policy
_config_lock = threading.Lock()
_overload_config = {
    "high_load_queue_threshold": 6,
    "overload_queue_threshold": 18,
    "high_load_latency_ms": 60.0,
    "overload_latency_ms": 150.0,
    "max_queue_limit": 50,
    "excess_policy": "REJECT_EXCESS",  # REJECT_EXCESS | THROTTLE_WAIT
    "worker_concurrency": 3,
}

# Active & recent burst simulation jobs
_jobs_lock = threading.Lock()
_burst_jobs = {}
_active_job_id = None

app = Flask(__name__)


# --- CORS Support for Next.js Frontend (localhost:3000 / localhost:3001) ---
@app.after_request
def add_cors_headers(response):
    origin = request.headers.get("Origin")
    if origin and (
        origin in ALLOWED_ORIGINS
        or origin.startswith("http://localhost:")
        or origin.startswith("http://127.0.0.1:")
    ):
        response.headers["Access-Control-Allow-Origin"] = origin
    else:
        response.headers["Access-Control-Allow-Origin"] = "http://localhost:3001"
    response.headers["Vary"] = "Origin"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Max-Age"] = "600"
    return response


# --- Helper Functions ---
def classify_socket_error(error):
    """Map an actual socket exception to a concise, accurate failure reason."""
    if isinstance(error, ConnectionRefusedError):
        return "Connection refused."
    if isinstance(error, (TimeoutError, socket.timeout)):
        return "Connection timeout."
    return "TCP communication error."


def probe_backend_health(host, port, timeout=1.5):
    """Send HEALTH_CHECK to a backend server and return (is_online, latency_ms, failure_reason)."""
    start_time = time.perf_counter()
    try:
        with socket.create_connection((host, port), timeout=timeout) as conn:
            conn.sendall(b"HEALTH_CHECK")
            reply = conn.recv(1024).strip()
            latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
            if reply == b"OK":
                return True, latency_ms, None
            return False, latency_ms, "Health check failed."
    except OSError as error:
        return False, None, classify_socket_error(error)


def check_backend_online(host, port, timeout=1.5):
    """Send HEALTH_CHECK to a backend server and verify it replies OK."""
    is_online, _, _ = probe_backend_health(host, port, timeout=timeout)
    return is_online


def check_load_balancer_online(timeout=1.5):
    """Return True if the TCP load balancer is accepting connections on port 9000."""
    try:
        with socket.create_connection(
            (LOAD_BALANCER_HOST, LOAD_BALANCER_PORT), timeout=timeout
        ):
            return True
    except OSError:
        return False


def invalidate_servers_cache():
    """Clear the cached server health list after a start/stop action."""
    global _servers_cache_data, _servers_cache_time
    with _servers_cache_lock:
        _servers_cache_data = None
        _servers_cache_time = 0.0


def get_active_workload_snapshot():
    """Return current live queue & per-server workload status from any running burst job."""
    with _jobs_lock:
        if not _active_job_id or _active_job_id not in _burst_jobs:
            return None
        job = _burst_jobs[_active_job_id]
        if not job.get("is_running"):
            return None
        return {
            "queue_length": job.get("waiting", 0),
            "processing": job.get("processing", 0),
            "workload_status": job.get("workload_status", "Healthy"),
            "server_stats": job.get("server_stats", {}),
        }


def compute_workload_status(is_online, queue_length, avg_latency_ms, cfg):
    """Classify server workload into Healthy, High Load, Overloaded, or Unavailable."""
    if not is_online:
        return "Unavailable"

    if queue_length >= cfg["overload_queue_threshold"] or (
        avg_latency_ms is not None and avg_latency_ms >= cfg["overload_latency_ms"]
    ):
        return "Overloaded"

    if queue_length >= cfg["high_load_queue_threshold"] or (
        avg_latency_ms is not None and avg_latency_ms >= cfg["high_load_latency_ms"]
    ):
        return "High Load"

    return "Healthy"


def refresh_and_get_servers(force=False):
    """Check live status of all 3 backend servers, sync SQLite, and return details."""
    global _servers_cache_data, _servers_cache_time

    with _servers_cache_lock:
        now = time.monotonic()
        if (
            not force
            and _servers_cache_data is not None
            and (now - _servers_cache_time) < SERVERS_CACHE_TTL
        ):
            return _servers_cache_data

        probe_results = {}
        for backend in BACKENDS:
            is_online, latency_ms, failure_reason = probe_backend_health(
                backend["host"], backend["port"]
            )
            probe_results[backend["name"]] = (is_online, latency_ms, failure_reason)

            prev_online = _last_known_online.get(backend["name"])
            if prev_online is False and is_online:
                _recovering_until[backend["name"]] = now + RECOVERING_WINDOW_SECONDS
            elif not is_online:
                _recovering_until.pop(backend["name"], None)
            _last_known_online[backend["name"]] = is_online

            update_server_health(
                backend["name"],
                backend["host"],
                backend["port"],
                is_online,
                failure_reason=failure_reason,
            )

        db_rows = {row["server_name"]: row for row in get_server_health()}
        raw_stats = get_stats()
        stats_by_server = {
            item["server"]: item for item in raw_stats["distribution"]
        }
        active_workload = get_active_workload_snapshot()
        with _config_lock:
            cfg = dict(_overload_config)

        servers = []
        for backend in BACKENDS:
            row = db_rows.get(backend["name"], {})
            status_text = row.get("status", "OFFLINE")
            recover_deadline = _recovering_until.get(backend["name"], 0.0)
            if status_text == "ONLINE" and time.monotonic() < recover_deadline:
                health_state = "RECOVERING"
            else:
                health_state = status_text

            srv_stats = stats_by_server.get(backend["name"], {})
            _, probe_ms, _ = probe_results[backend["name"]]
            avg_req_ms = srv_stats.get("avg_response_time_ms")

            live_srv_wl = None
            queue_len = 0
            if active_workload:
                queue_len = active_workload.get("queue_length", 0)
                live_srv_wl = active_workload.get("server_stats", {}).get(
                    backend["name"], {}
                )

            effective_ms = (
                live_srv_wl.get("avg_response_time_ms")
                if live_srv_wl and live_srv_wl.get("avg_response_time_ms") is not None
                else (probe_ms if probe_ms is not None else avg_req_ms)
            )
            workload_status = (
                live_srv_wl.get("workload_status")
                if live_srv_wl and live_srv_wl.get("workload_status")
                else compute_workload_status(
                    status_text == "ONLINE", queue_len, effective_ms, cfg
                )
            )

            servers.append(
                {
                    "id": backend["id"],
                    "name": backend["name"],
                    "ip": backend["host"],
                    "host": backend["host"],
                    "port": backend["port"],
                    "status": status_text,
                    "health_state": health_state,
                    "workload_status": workload_status,
                    "failure_reason": (
                        None if status_text == "ONLINE" else row.get("failure_reason")
                    ),
                    "response_time_ms": effective_ms,
                    "probe_latency_ms": probe_ms,
                    "avg_response_time_ms": avg_req_ms,
                    "requests_handled": srv_stats.get("requests", 0),
                    "last_activity": srv_stats.get("last_activity"),
                    "last_checked": row.get("last_checked"),
                }
            )

        _servers_cache_data = servers
        _servers_cache_time = time.monotonic()
        return servers


def find_backend_by_id(server_id):
    """Look up backend config dictionary by numeric ID (1, 2, or 3)."""
    for backend in BACKENDS:
        if backend["id"] == server_id:
            return backend
    return None


def parse_server_from_response(response_text):
    """Determine which backend server answered based on its response text."""
    for backend in BACKENDS:
        if f"Backend {backend['name']}" in response_text:
            return backend["name"]
    return "None"


def get_latest_log_id():
    """Return the highest request_logs.id currently stored in SQLite."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT COALESCE(MAX(id), 0) AS max_id FROM request_logs"
        ).fetchone()
        return row["max_id"] if row else 0


def lookup_log_by_client_address(client_address, min_id=0):
    """Find the newly created SQLite log row for a given client_address."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id, timestamp, selected_server, response, status, response_time_ms
            FROM request_logs
            WHERE client_address = ? AND id > ?
            ORDER BY id DESC
            LIMIT 1
            """,
            (client_address, min_id),
        ).fetchone()
        return dict(row) if row else None


def _matches_backend_script(parts, script_name):
    """Return True if parsed command-line args execute the target backend script."""
    if len(parts) < 2:
        return False

    expected_path = os.path.normcase(
        os.path.abspath(os.path.join(BACKEND_DIR, script_name))
    )

    for part in parts[1:]:
        cleaned = part.strip().strip('"').strip("'")
        if not cleaned or cleaned.startswith("-"):
            continue

        base = os.path.basename(os.path.normpath(cleaned))
        if os.name == "nt":
            if base.lower() != script_name.lower():
                continue
        elif base != script_name:
            continue

        if os.path.isabs(cleaned):
            if os.path.normcase(os.path.abspath(cleaned)) != expected_path:
                continue

        return True

    return False


def _find_pids_windows(script_name):
    """Find Python PIDs running the target backend script on Windows."""
    ps_command = (
        "@(Get-CimInstance Win32_Process "
        "| Where-Object { $_.Name -like 'python*' -or $_.Name -eq 'py.exe' } "
        "| Select-Object ProcessId,CommandLine) "
        "| ConvertTo-Json -Compress"
    )
    try:
        result = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", ps_command],
            capture_output=True,
            text=True,
            timeout=5,
        )
    except (OSError, subprocess.SubprocessError):
        return []

    if result.returncode != 0 or not result.stdout.strip():
        return []

    try:
        processes = json.loads(result.stdout)
    except ValueError:
        return []

    if isinstance(processes, dict):
        processes = [processes]
    if not isinstance(processes, list):
        return []

    matching_pids = []
    my_pid = os.getpid()

    for proc in processes:
        if not isinstance(proc, dict):
            continue
        pid = proc.get("ProcessId")
        cmdline = proc.get("CommandLine")
        if not isinstance(pid, int) or pid == my_pid or not cmdline:
            continue

        try:
            parts = shlex.split(cmdline, posix=False)
        except ValueError:
            continue

        if _matches_backend_script(parts, script_name):
            matching_pids.append(pid)

    return matching_pids


def _find_pids_posix(script_name):
    """Safely find PIDs owned by the current user running a script on Linux/POSIX."""
    matching_pids = []
    my_uid = os.getuid()
    my_pid = os.getpid()

    for entry in os.listdir("/proc"):
        if not entry.isdigit():
            continue
        pid = int(entry)
        if pid == my_pid:
            continue

        try:
            stat_info = os.stat(f"/proc/{pid}")
            if stat_info.st_uid != my_uid:
                continue

            with open(f"/proc/{pid}/cmdline", "rb") as cmd_file:
                raw_parts = cmd_file.read().split(b"\x00")
            parts = [p.decode(errors="ignore") for p in raw_parts if p]

            if _matches_backend_script(parts, script_name):
                matching_pids.append(pid)
        except OSError:
            continue

    return matching_pids


def find_pids_for_script(script_name):
    """Safely find PIDs running a specific backend script on Windows or Linux."""
    if os.name == "nt":
        return _find_pids_windows(script_name)
    if hasattr(os, "getuid") and os.path.isdir("/proc"):
        return _find_pids_posix(script_name)
    return []


def send_request_through_load_balancer(message):
    """Forward one TCP request through port 9000 and return structured result."""
    last_id_before = get_latest_log_id()
    start_time = time.perf_counter()
    try:
        with socket.create_connection(
            (LOAD_BALANCER_HOST, LOAD_BALANCER_PORT), timeout=5
        ) as client_socket:
            local_ip, local_port = client_socket.getsockname()
            client_address = f"{local_ip}:{local_port}"

            client_socket.sendall(message.encode())
            response_bytes = client_socket.recv(1024)
            response_text = response_bytes.decode(errors="replace").strip()
        measured_ms = round((time.perf_counter() - start_time) * 1000, 2)

        log_row = None
        for _ in range(10):
            log_row = lookup_log_by_client_address(client_address, min_id=last_id_before)
            if log_row is not None:
                break
            time.sleep(0.03)

        if log_row is not None:
            return {
                "request_id": log_row["id"],
                "timestamp": log_row["timestamp"],
                "request_message": message,
                "selected_server": log_row["selected_server"],
                "response": log_row["response"],
                "status": log_row["status"],
                "response_time_ms": (
                    log_row["response_time_ms"]
                    if log_row.get("response_time_ms") is not None
                    else measured_ms
                ),
            }

        is_failed = response_text.startswith("503") or not response_text
        status = "FAILED" if is_failed else "SUCCESS"
        selected_server = "None" if is_failed else parse_server_from_response(response_text)

        return {
            "request_id": None,
            "timestamp": None,
            "request_message": message,
            "selected_server": selected_server,
            "response": response_text or "Empty response from Load Balancer",
            "status": status,
            "response_time_ms": measured_ms,
        }

    except OSError as error:
        measured_ms = round((time.perf_counter() - start_time) * 1000, 2)
        reason = classify_socket_error(error)
        error_response = f"Load Balancer unreachable on {LOAD_BALANCER_HOST}:{LOAD_BALANCER_PORT} ({reason})"
        request_id = log_request(
            client_address="api-client",
            request_message=message,
            selected_server="None",
            response=error_response,
            status="FAILED",
            response_time_ms=measured_ms,
        )
        return {
            "request_id": request_id,
            "timestamp": current_timestamp(),
            "request_message": message,
            "selected_server": "None",
            "response": error_response,
            "status": "FAILED",
            "response_time_ms": measured_ms,
        }


def start_single_backend(backend):
    """Start one backend server process if offline and return (started, already_online)."""
    if check_backend_online(backend["host"], backend["port"]):
        update_server_health(backend["name"], backend["host"], backend["port"], True)
        return True, True

    script_path = os.path.join(BACKEND_DIR, backend["script"])
    proc = subprocess.Popen(
        [sys.executable, script_path],
        cwd=BACKEND_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    managed_processes[backend["id"]] = proc

    started = False
    for _ in range(25):
        if check_backend_online(backend["host"], backend["port"], timeout=0.5):
            started = True
            break
        time.sleep(0.1)

    if started:
        _recovering_until[backend["name"]] = (
            time.monotonic() + RECOVERING_WINDOW_SECONDS
        )
        _last_known_online[backend["name"]] = True
        update_server_health(backend["name"], backend["host"], backend["port"], True)
        log_incident(
            server_name=backend["name"],
            event_type="RECOVERY",
            reason=f"{backend['name']} recovered successfully.",
            lb_response="Restored to Round Robin pool.",
            failover_status="RESOLVED",
            severity="RESOLVED",
        )
    else:
        update_server_health(
            backend["name"],
            backend["host"],
            backend["port"],
            False,
            failure_reason="Health check failed.",
        )

    invalidate_servers_cache()
    return started, False


def _run_burst_job(job_id, message, count, pace_ms, cfg):
    """Execute a bounded-queue TCP burst job against Load Balancer port 9000."""
    max_q = cfg["max_queue_limit"]
    excess_policy = cfg["excess_policy"]
    concurrency = max(1, min(8, cfg["worker_concurrency"]))

    work_queue = queue.Queue(maxsize=max_q) if max_q > 0 else queue.Queue()
    job_lock = threading.Lock()

    with _jobs_lock:
        job = _burst_jobs[job_id]

    def update_job_metrics():
        with job_lock:
            reqs = job["requests"]
            completed_items = [r for r in reqs if r["status"] in ("COMPLETED", "FAILED")]
            timed = [
                r["response_time_ms"]
                for r in completed_items
                if r.get("response_time_ms") is not None
                and r.get("raw_status") != "REJECTED"
            ]
            avg_ms = round(sum(timed) / len(timed), 2) if timed else None
            waiting_cnt = sum(1 for r in reqs if r["status"] == "WAITING")
            proc_cnt = sum(1 for r in reqs if r["status"] == "PROCESSING")
            comp_cnt = sum(1 for r in reqs if r["status"] == "COMPLETED")
            fail_cnt = sum(1 for r in reqs if r["status"] == "FAILED")

            any_online = any(
                s["status"] == "ONLINE" for s in job["initial_servers"]
            )
            wl_status = compute_workload_status(
                any_online, waiting_cnt, avg_ms, cfg
            )

            # Update per-server workload status cleanly
            for name, sstat in job["server_stats"].items():
                if sstat["offline"]:
                    sstat["workload_status"] = "Unavailable"
                else:
                    srv_timed = sstat["latencies"]
                    srv_avg = (
                        round(sum(srv_timed) / len(srv_timed), 2)
                        if srv_timed
                        else None
                    )
                    sstat["avg_response_time_ms"] = srv_avg
                    # Distribute waiting queue visibility across active servers
                    online_count = max(
                        1,
                        sum(
                            1
                            for item in job["server_stats"].values()
                            if not item["offline"]
                        ),
                    )
                    per_srv_q = waiting_cnt / online_count
                    sstat["workload_status"] = compute_workload_status(
                        True, per_srv_q, srv_avg, cfg
                    )

            warnings = list(job["warnings"])
            if waiting_cnt >= cfg["overload_queue_threshold"] and not job["logged_overload"]:
                job["logged_overload"] = True
                active_names = [
                    n for n, s in job["server_stats"].items() if not s["offline"]
                ]
                target_label = (
                    active_names[0] if len(active_names) == 1 else "Backend pool"
                )
                msg = f"High traffic detected on {target_label}. Queue at {waiting_cnt} requests."
                if msg not in warnings:
                    warnings.append(msg)
                log_incident(
                    server_name=target_label,
                    event_type="OVERLOAD",
                    reason=f"High traffic detected on {target_label}.",
                    lb_response=f"Queue length reached {waiting_cnt}/{max_q}.",
                    failover_status="ACTIVE",
                    severity="WARNING",
                )
            elif waiting_cnt >= cfg["high_load_queue_threshold"] and not job["logged_high_load"]:
                job["logged_high_load"] = True
                active_names = [
                    n for n, s in job["server_stats"].items() if not s["offline"]
                ]
                target_label = (
                    active_names[0] if len(active_names) == 1 else "Backend pool"
                )
                msg = f"Elevated load on {target_label}. Response time rising."
                if msg not in warnings:
                    warnings.append(msg)

            if avg_ms is not None and avg_ms >= cfg["overload_latency_ms"] and not job["logged_latency_warn"]:
                job["logged_latency_warn"] = True
                msg = f"Response latency climbed to {avg_ms} ms under load."
                if msg not in warnings:
                    warnings.append(msg)

            job["waiting"] = waiting_cnt
            job["queue_length"] = waiting_cnt
            job["processing"] = proc_cnt
            job["completed"] = comp_cnt
            job["failed"] = fail_cnt
            job["avg_response_time_ms"] = avg_ms
            job["workload_status"] = wl_status
            job["warnings"] = warnings

    def worker():
        while True:
            item = work_queue.get()
            if item is None:
                work_queue.task_done()
                break

            idx, enqueued_at, req_msg = item
            with job_lock:
                job["requests"][idx]["status"] = "PROCESSING"
                job["current_index"] = max(job["current_index"], idx + 1)
            update_job_metrics()

            if pace_ms > 0:
                time.sleep(pace_ms / 1000.0)

            res = send_request_through_load_balancer(req_msg)
            turnaround_ms = round((time.perf_counter() - enqueued_at) * 1000, 2)
            tcp_ms = res.get("response_time_ms")
            # Report actual turnaround when queued, keeping real TCP ms visible
            measured_ms = turnaround_ms if turnaround_ms >= (tcp_ms or 0) else tcp_ms

            assigned = res.get("selected_server") or "None"
            is_ok = res.get("status") == "SUCCESS"

            with job_lock:
                job["requests"][idx].update(
                    {
                        "status": "COMPLETED" if is_ok else "FAILED",
                        "raw_status": res.get("status"),
                        "request_id": res.get("request_id"),
                        "selected_server": assigned,
                        "response": res.get("response"),
                        "tcp_time_ms": tcp_ms,
                        "response_time_ms": measured_ms,
                        "timestamp": res.get("timestamp") or current_timestamp(),
                    }
                )
                job["active_server"] = assigned if is_ok else None
                job["active_seq"] = idx + 1

                if assigned in job["server_stats"]:
                    sstat = job["server_stats"][assigned]
                    sstat["received"] += 1
                    if is_ok:
                        sstat["success"] += 1
                    else:
                        sstat["failed"] += 1
                    sstat["request_numbers"].append(idx + 1)
                    if res.get("request_id") is not None:
                        sstat["db_ids"].append(res["request_id"])
                    if measured_ms is not None:
                        sstat["latencies"].append(measured_ms)
                elif not is_ok:
                    # All servers offline or LB unreachable
                    if not job["logged_outage_warn"]:
                        job["logged_outage_warn"] = True
                        job["warnings"].append("No healthy backend servers available.")

            update_job_metrics()
            work_queue.task_done()

    threads = [threading.Thread(target=worker, daemon=True) for _ in range(concurrency)]
    for t in threads:
        t.start()

    # Enqueue requests into controlled queue
    for idx in range(count):
        req_msg = message if count == 1 else f"{message} #{idx + 1}"
        now_t = time.perf_counter()

        if excess_policy == "REJECT_EXCESS":
            try:
                work_queue.put_nowait((idx, now_t, req_msg))
            except queue.Full:
                with job_lock:
                    job["requests"][idx].update(
                        {
                            "status": "FAILED",
                            "raw_status": "REJECTED",
                            "selected_server": "None",
                            "response": "503 Queue Limit Exceeded: Excess request dropped.",
                            "response_time_ms": 0.0,
                            "timestamp": current_timestamp(),
                        }
                    )
                    job["rejected"] += 1
                    if not job["logged_drop_warn"]:
                        job["logged_drop_warn"] = True
                        job["warnings"].append(
                            f"Queue limit ({max_q}) reached. Excess requests dropped."
                        )
                        log_incident(
                            server_name="Load Balancer",
                            event_type="QUEUE_DROP",
                            reason=f"Queue limit ({max_q}) exceeded.",
                            lb_response="Excess requests rejected (503).",
                            failover_status="ACTIVE",
                            severity="WARNING",
                        )
                update_job_metrics()
        else:
            work_queue.put((idx, now_t, req_msg))

    for _ in range(concurrency):
        work_queue.put(None)

    work_queue.join()
    for t in threads:
        t.join(timeout=1.0)

    # Finalize status mapping so "COMPLETED" aligns cleanly with SUCCESS counts
    with job_lock:
        for req in job["requests"]:
            if req["status"] == "COMPLETED":
                req["status"] = "COMPLETED"
        job["is_running"] = False
        job["processing"] = 0
        job["waiting"] = 0
        job["queue_length"] = 0
        job["finished_at"] = current_timestamp()

    update_job_metrics()


# --- REST API Endpoints ---
@app.route("/api/health", methods=["GET"])
def api_health():
    """Return overall system status and live status of all 3 backend servers."""
    lb_online = check_load_balancer_online()
    servers = refresh_and_get_servers()
    online_count = sum(1 for server in servers if server["status"] == "ONLINE")

    if lb_online and online_count == len(servers):
        overall_status = "HEALTHY"
    elif lb_online and online_count > 0:
        overall_status = "DEGRADED"
    else:
        overall_status = "OFFLINE"

    return jsonify(
        {
            "status": overall_status,
            "load_balancer": {
                "host": LOAD_BALANCER_HOST,
                "port": LOAD_BALANCER_PORT,
                "status": "ONLINE" if lb_online else "OFFLINE",
            },
            "online_servers": online_count,
            "total_servers": len(servers),
            "servers": servers,
        }
    ), 200


@app.route("/api/servers", methods=["GET"])
def api_servers():
    """Return individual details and live ONLINE/OFFLINE status for all 3 servers."""
    servers = refresh_and_get_servers()
    return jsonify({"servers": servers}), 200


@app.route("/api/stats", methods=["GET"])
def api_stats():
    """Return total, successful, failed request counts and per-server distribution."""
    raw_stats = get_stats()
    total = raw_stats["total_requests"]
    success = raw_stats["successful_requests"]
    failed = raw_stats["failed_requests"]
    success_rate = round((success / total) * 100, 2) if total > 0 else 0.0

    by_server = {item["server"]: item for item in raw_stats["distribution"]}
    distribution = []
    for backend in BACKENDS:
        entry = by_server.get(backend["name"], {})
        req_count = entry.get("requests", 0)
        share_pct = round((req_count / success) * 100, 1) if success > 0 else 0.0
        distribution.append(
            {
                "server": backend["name"],
                "port": backend["port"],
                "requests": req_count,
                "share_pct": share_pct,
                "avg_response_time_ms": entry.get("avg_response_time_ms"),
                "last_activity": entry.get("last_activity"),
            }
        )

    return jsonify(
        {
            "algorithm": "Round Robin",
            "total_requests": total,
            "successful_requests": success,
            "failed_requests": failed,
            "success_rate": success_rate,
            "avg_response_time_ms": raw_stats.get("avg_response_time_ms"),
            "distribution": distribution,
        }
    ), 200


@app.route("/api/analytics", methods=["GET"])
def api_analytics():
    """Return real historical traffic buckets, latency trends, and server workload metrics."""
    raw_stats = get_stats()
    analytics = get_analytics(bucket_limit=24, latency_limit=40)
    servers = refresh_and_get_servers()
    total = raw_stats["total_requests"]
    success = raw_stats["successful_requests"]
    failed = raw_stats["failed_requests"]
    success_rate = round((success / total) * 100, 2) if total > 0 else 0.0

    by_server = {item["server"]: item for item in raw_stats["distribution"]}
    server_by_name = {srv["name"]: srv for srv in servers}

    workload = []
    for backend in BACKENDS:
        entry = by_server.get(backend["name"], {})
        srv = server_by_name.get(backend["name"], {})
        req_count = entry.get("requests", 0)
        share_pct = round((req_count / success) * 100, 1) if success > 0 else 0.0
        workload.append(
            {
                "server": backend["name"],
                "port": backend["port"],
                "status": srv.get("health_state", srv.get("status", "OFFLINE")),
                "workload_status": srv.get("workload_status", "Healthy"),
                "requests": req_count,
                "share_pct": share_pct,
                "avg_response_time_ms": entry.get("avg_response_time_ms"),
                "probe_latency_ms": srv.get("probe_latency_ms"),
                "last_activity": entry.get("last_activity"),
            }
        )

    return jsonify(
        {
            "algorithm": "Round Robin",
            "total_requests": total,
            "successful_requests": success,
            "failed_requests": failed,
            "success_rate": success_rate,
            "avg_response_time_ms": raw_stats.get("avg_response_time_ms"),
            "workload": workload,
            "traffic_series": analytics["traffic_series"],
            "latency_series": analytics["latency_series"],
        }
    ), 200


@app.route("/api/incidents", methods=["GET"])
def api_incidents():
    """Return recent failure, recovery, failover, and overload incidents."""
    limit_param = request.args.get("limit", default="30")
    try:
        limit = int(limit_param)
        if limit < 1 or limit > 200:
            raise ValueError("limit out of range")
    except ValueError:
        return jsonify({"error": "Invalid 'limit' parameter (1-200)."}), 400

    incidents = get_incidents(limit=limit)
    return jsonify({"count": len(incidents), "incidents": incidents}), 200


@app.route("/api/config", methods=["GET", "POST"])
def api_config():
    """Read or update overload thresholds, queue limit, and excess request policy."""
    if request.method == "GET":
        with _config_lock:
            return jsonify(dict(_overload_config)), 200

    if not request.is_json:
        return jsonify({"error": "Request body must be valid JSON."}), 400

    payload = request.get_json(silent=True) or {}
    with _config_lock:
        if "high_load_queue_threshold" in payload:
            val = int(payload["high_load_queue_threshold"])
            if val < 1 or val > 200:
                return jsonify({"error": "high_load_queue_threshold must be 1–200."}), 400
            _overload_config["high_load_queue_threshold"] = val

        if "overload_queue_threshold" in payload:
            val = int(payload["overload_queue_threshold"])
            if val < 2 or val > 300:
                return jsonify({"error": "overload_queue_threshold must be 2–300."}), 400
            _overload_config["overload_queue_threshold"] = val

        if "high_load_latency_ms" in payload:
            val = float(payload["high_load_latency_ms"])
            if val < 5 or val > 5000:
                return jsonify({"error": "high_load_latency_ms must be 5–5000."}), 400
            _overload_config["high_load_latency_ms"] = val

        if "overload_latency_ms" in payload:
            val = float(payload["overload_latency_ms"])
            if val < 10 or val > 10000:
                return jsonify({"error": "overload_latency_ms must be 10–10000."}), 400
            _overload_config["overload_latency_ms"] = val

        if "max_queue_limit" in payload:
            val = int(payload["max_queue_limit"])
            if val < 5 or val > 300:
                return jsonify({"error": "max_queue_limit must be 5–300."}), 400
            _overload_config["max_queue_limit"] = val

        if "worker_concurrency" in payload:
            val = int(payload["worker_concurrency"])
            if val < 1 or val > 8:
                return jsonify({"error": "worker_concurrency must be 1–8."}), 400
            _overload_config["worker_concurrency"] = val

        if "excess_policy" in payload:
            policy = str(payload["excess_policy"]).strip().upper()
            if policy not in {"REJECT_EXCESS", "THROTTLE_WAIT"}:
                return jsonify(
                    {"error": "excess_policy must be REJECT_EXCESS or THROTTLE_WAIT."}
                ), 400
            _overload_config["excess_policy"] = policy

        return jsonify(dict(_overload_config)), 200


@app.route("/api/logs", methods=["GET"])
def api_logs():
    """Return recent request logs from SQLite with optional search, filter, and pagination."""
    limit_param = request.args.get("limit", default="50")
    offset_param = request.args.get("offset", default="0")
    status_filter = request.args.get("status", default="ALL").strip().upper()
    server_filter = request.args.get("server", default="ALL").strip()
    search_query = request.args.get("search", default="").strip()

    try:
        limit = int(limit_param)
        if limit < 1 or limit > 500:
            raise ValueError("limit out of range")
    except ValueError:
        return jsonify(
            {"error": "Invalid 'limit' query parameter. Use an integer between 1 and 500."}
        ), 400

    try:
        offset = int(offset_param)
        if offset < 0:
            raise ValueError("offset out of range")
    except ValueError:
        return jsonify(
            {"error": "Invalid 'offset' query parameter. Use an integer >= 0."}
        ), 400

    if status_filter not in {"ALL", "SUCCESS", "FAILED"}:
        return jsonify(
            {"error": "Invalid 'status' filter. Use ALL, SUCCESS, or FAILED."}
        ), 400

    logs = get_request_logs(
        limit=limit,
        offset=offset,
        status=status_filter,
        server=server_filter or "ALL",
        search=search_query or None,
    )
    total = count_request_logs(
        status=status_filter,
        server=server_filter or "ALL",
        search=search_query or None,
    )
    return jsonify(
        {
            "count": len(logs),
            "total": total,
            "limit": limit,
            "offset": offset,
            "logs": logs,
        }
    ), 200


@app.route("/api/simulate", methods=["POST"])
def api_simulate():
    """Accept a JSON request, forward it through the Load Balancer, and return the result."""
    if not request.is_json:
        return jsonify(
            {"error": "Request body must be valid JSON with 'Content-Type: application/json'."}
        ), 400

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Invalid JSON payload."}), 400

    message = payload.get("message")
    if not isinstance(message, str) or not message.strip():
        return jsonify(
            {"error": "Field 'message' is required and must be a non-empty string."}
        ), 400

    count = payload.get("count", 1)
    if not isinstance(count, int) or isinstance(count, bool) or count < 1 or count > 200:
        return jsonify(
            {"error": "Field 'count' must be an integer between 1 and 200."}
        ), 400

    clean_message = message.strip()

    if count == 1:
        result = send_request_through_load_balancer(clean_message)
        http_code = 200 if result["status"] == "SUCCESS" else 503
        return jsonify(result), http_code

    results = []
    for index in range(1, count + 1):
        numbered_message = f"{clean_message} #{index}"
        results.append(send_request_through_load_balancer(numbered_message))

    succeeded = sum(1 for item in results if item["status"] == "SUCCESS")
    http_code = 200 if succeeded > 0 else 503
    return jsonify(
        {
            "count": len(results),
            "successful": succeeded,
            "failed": len(results) - succeeded,
            "results": results,
        }
    ), http_code


@app.route("/api/burst", methods=["POST"])
def api_burst_start():
    """Start an asynchronous bounded-queue TCP burst job (1–300 requests)."""
    global _active_job_id

    if not request.is_json:
        return jsonify({"error": "Request body must be valid JSON."}), 400

    payload = request.get_json(silent=True) or {}
    message = payload.get("message", "Burst Request")
    if not isinstance(message, str) or not message.strip():
        return jsonify({"error": "Field 'message' must be a non-empty string."}), 400

    count = payload.get("count", 50)
    if not isinstance(count, int) or isinstance(count, bool) or count < 1 or count > 300:
        return jsonify({"error": "Field 'count' must be an integer between 1 and 300."}), 400

    default_pace = 35 if count <= 25 else 15
    pace_ms = payload.get("pace_ms", default_pace)
    if not isinstance(pace_ms, int) or isinstance(pace_ms, bool) or pace_ms < 0 or pace_ms > 500:
        return jsonify({"error": "Field 'pace_ms' must be an integer between 0 and 500."}), 400

    servers_snapshot = refresh_and_get_servers(force=True)
    offline_names = [s["name"] for s in servers_snapshot if s["status"] == "OFFLINE"]

    with _config_lock:
        cfg = dict(_overload_config)

    job_id = str(uuid.uuid4())[:8]
    initial_requests = [
        {
            "seq": idx + 1,
            "message": message.strip() if count == 1 else f"{message.strip()} #{idx + 1}",
            "status": "WAITING",
            "raw_status": "WAITING",
            "request_id": None,
            "selected_server": None,
            "response": None,
            "tcp_time_ms": None,
            "response_time_ms": None,
            "timestamp": None,
        }
        for idx in range(count)
    ]

    server_stats = {}
    for backend in BACKENDS:
        is_off = backend["name"] in offline_names
        server_stats[backend["name"]] = {
            "server": backend["name"],
            "port": backend["port"],
            "offline": is_off,
            "received": 0,
            "success": 0,
            "failed": 0,
            "request_numbers": [],
            "db_ids": [],
            "latencies": [],
            "avg_response_time_ms": None,
            "workload_status": "Unavailable" if is_off else "Healthy",
        }

    job_obj = {
        "job_id": job_id,
        "started_at": current_timestamp(),
        "finished_at": None,
        "is_running": True,
        "incoming": count,
        "processing": 0,
        "waiting": min(count, cfg["max_queue_limit"]),
        "queue_length": min(count, cfg["max_queue_limit"]),
        "completed": 0,
        "failed": 0,
        "rejected": 0,
        "current_index": 0,
        "active_server": None,
        "active_seq": None,
        "avg_response_time_ms": None,
        "workload_status": "Healthy",
        "max_queue_limit": cfg["max_queue_limit"],
        "excess_policy": cfg["excess_policy"],
        "warnings": [],
        "logged_high_load": False,
        "logged_overload": False,
        "logged_latency_warn": False,
        "logged_drop_warn": False,
        "logged_outage_warn": False,
        "initial_servers": servers_snapshot,
        "offline_servers": offline_names,
        "server_stats": server_stats,
        "requests": initial_requests,
    }

    with _jobs_lock:
        # Keep only the latest 5 jobs in memory
        if len(_burst_jobs) >= 5:
            oldest_key = next(iter(_burst_jobs))
            if oldest_key != _active_job_id:
                _burst_jobs.pop(oldest_key, None)
        _burst_jobs[job_id] = job_obj
        _active_job_id = job_id

    t = threading.Thread(
        target=_run_burst_job,
        args=(job_id, message.strip(), count, pace_ms, cfg),
        daemon=True,
    )
    t.start()

    return jsonify({"job_id": job_id, "incoming": count, "status": "STARTED"}), 202


@app.route("/api/burst/<job_id>", methods=["GET"])
def api_burst_status(job_id):
    """Return live progress, queue metrics, and numbered request assignments for a burst job."""
    with _jobs_lock:
        job = _burst_jobs.get(job_id)
        if not job:
            return jsonify({"error": "Burst job not found."}), 404

        safe_server_stats = {}
        for name, stat in job["server_stats"].items():
            safe_server_stats[name] = {
                "server": stat["server"],
                "port": stat["port"],
                "offline": stat["offline"],
                "received": stat["received"],
                "success": stat["success"],
                "failed": stat["failed"],
                "request_numbers": list(stat["request_numbers"]),
                "db_ids": list(stat["db_ids"]),
                "avg_response_time_ms": stat["avg_response_time_ms"],
                "workload_status": stat["workload_status"],
            }

        return jsonify(
            {
                "job_id": job["job_id"],
                "started_at": job["started_at"],
                "finished_at": job["finished_at"],
                "is_running": job["is_running"],
                "incoming": job["incoming"],
                "processing": job["processing"],
                "waiting": job["waiting"],
                "queue_length": job["queue_length"],
                "completed": job["completed"],
                "failed": job["failed"],
                "rejected": job["rejected"],
                "current_index": job["current_index"],
                "active_server": job["active_server"],
                "active_seq": job["active_seq"],
                "avg_response_time_ms": job["avg_response_time_ms"],
                "workload_status": job["workload_status"],
                "max_queue_limit": job["max_queue_limit"],
                "excess_policy": job["excess_policy"],
                "warnings": list(job["warnings"]),
                "offline_servers": list(job["offline_servers"]),
                "server_stats": safe_server_stats,
                "requests": list(job["requests"]),
            }
        ), 200


@app.route("/api/servers/<int:server_id>/start", methods=["POST"])
def api_start_server(server_id):
    """Safely start one of the 3 backend TCP servers."""
    backend = find_backend_by_id(server_id)
    if not backend:
        return jsonify({"error": "Invalid server ID. Use 1, 2, or 3."}), 404

    started, already_online = start_single_backend(backend)
    if already_online:
        return jsonify(
            {
                "message": f"{backend['name']} is already ONLINE.",
                "server": backend["name"],
                "port": backend["port"],
                "status": "ONLINE",
            }
        ), 200

    if not started:
        return jsonify(
            {
                "error": f"Failed to start {backend['name']} on port {backend['port']}.",
                "server": backend["name"],
                "status": "OFFLINE",
            }
        ), 500

    return jsonify(
        {
            "message": f"{backend['name']} recovered successfully.",
            "server": backend["name"],
            "port": backend["port"],
            "status": "ONLINE",
        }
    ), 200


@app.route("/api/servers/<int:server_id>/stop", methods=["POST"])
def api_stop_server(server_id):
    """Safely stop one of the 3 backend TCP servers."""
    backend = find_backend_by_id(server_id)
    if not backend:
        return jsonify({"error": "Invalid server ID. Use 1, 2, or 3."}), 404

    if not check_backend_online(backend["host"], backend["port"]):
        update_server_health(
            backend["name"],
            backend["host"],
            backend["port"],
            False,
            failure_reason="Connection refused.",
        )
        return jsonify(
            {
                "message": f"{backend['name']} is already OFFLINE.",
                "server": backend["name"],
                "port": backend["port"],
                "status": "OFFLINE",
            }
        ), 200

    proc = managed_processes.pop(server_id, None)
    if proc is not None and proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=2)
        except subprocess.TimeoutExpired:
            proc.kill()

    if check_backend_online(backend["host"], backend["port"]):
        for pid in find_pids_for_script(backend["script"]):
            try:
                os.kill(pid, signal.SIGTERM)
            except (OSError, ValueError):
                pass

    stopped = False
    for _ in range(20):
        if not check_backend_online(backend["host"], backend["port"], timeout=0.5):
            stopped = True
            break
        time.sleep(0.1)

    if stopped:
        _recovering_until.pop(backend["name"], None)
        _last_known_online[backend["name"]] = False
        reason = "Server process stopped. Connection refused."
        update_server_health(
            backend["name"],
            backend["host"],
            backend["port"],
            False,
            failure_reason=reason,
        )
        any_other_online = any(
            check_backend_online(b["host"], b["port"], timeout=0.5)
            for b in BACKENDS
            if b["id"] != server_id
        )
        log_incident(
            server_name=backend["name"],
            event_type="FAILURE",
            reason=f"{backend['name']} is offline. {reason}",
            lb_response=(
                "Requests redirected to available servers."
                if any_other_online
                else "No healthy backend servers available."
            ),
            failover_status="SUCCESS" if any_other_online else "FAILED",
            severity="CRITICAL",
        )
    else:
        update_server_health(backend["name"], backend["host"], backend["port"], True)

    invalidate_servers_cache()

    if not stopped:
        return jsonify(
            {
                "error": f"Could not stop {backend['name']} on port {backend['port']}.",
                "server": backend["name"],
                "status": "ONLINE",
            }
        ), 500

    return jsonify(
        {
            "message": f"{backend['name']} stopped. Connection refused.",
            "server": backend["name"],
            "port": backend["port"],
            "status": "OFFLINE",
            "failure_reason": "Server process stopped. Connection refused.",
        }
    ), 200


@app.route("/api/servers/restart-all", methods=["POST"])
def api_restart_all_servers():
    """Start any offline backend servers (1–3) and return updated health."""
    results = []
    for backend in BACKENDS:
        started, already_online = start_single_backend(backend)
        results.append(
            {
                "id": backend["id"],
                "server": backend["name"],
                "port": backend["port"],
                "status": "ONLINE" if started else "OFFLINE",
                "already_online": already_online,
            }
        )

    servers = refresh_and_get_servers(force=True)
    online_count = sum(1 for s in servers if s["status"] == "ONLINE")
    return jsonify(
        {
            "message": "All servers restarted." if online_count == 3 else "Partial recovery.",
            "online_servers": online_count,
            "total_servers": len(servers),
            "results": results,
            "servers": servers,
        }
    ), 200


@app.route("/api/demo/reset", methods=["POST"])
def api_demo_reset():
    """Clear active in-memory burst job state without deleting SQLite request logs."""
    global _active_job_id
    with _jobs_lock:
        _burst_jobs.clear()
        _active_job_id = None
    return jsonify({"message": "Demo session state reset."}), 200


# --- Error Handlers ---
@app.errorhandler(404)
def handle_not_found(_error):
    return jsonify({"error": "Endpoint not found."}), 404


@app.errorhandler(405)
def handle_method_not_allowed(_error):
    return jsonify({"error": "HTTP method not allowed for this endpoint."}), 405


@app.errorhandler(500)
def handle_internal_error(_error):
    return jsonify({"error": "Internal server error."}), 500


if __name__ == "__main__":
    init_db()
    print(f"Flask REST API running on http://{API_HOST}:{API_PORT}")
    app.run(host=API_HOST, port=API_PORT, debug=False, threaded=True)
