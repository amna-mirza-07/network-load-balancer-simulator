from concurrent.futures import ThreadPoolExecutor
import socket
import threading
import time

from database import init_db, log_incident, log_request, update_server_health

HOST = "127.0.0.1"
PORT = 9000

BACKENDS = [
    ("Server 1", "127.0.0.1", 9001),
    ("Server 2", "127.0.0.1", 9002),
    ("Server 3", "127.0.0.1", 9003),
]

HEALTH_CHECK_INTERVAL = 2  # seconds
BACKEND_TIMEOUT = 3  # seconds

# Track which backend servers are currently ONLINE (True) or OFFLINE (False)
server_status = {(host, port): False for _, host, port in BACKENDS}
status_lock = threading.Lock()
current_server = 0


def classify_socket_error(error):
    """Map an actual socket exception to a concise, accurate failure reason."""
    if isinstance(error, ConnectionRefusedError):
        return "Connection refused."
    if isinstance(error, (TimeoutError, socket.timeout)):
        return "Connection timeout."
    return "TCP communication error."


def check_backend_health(host, port, timeout=1.5):
    """Return (is_online, failure_reason) for a backend HEALTH_CHECK probe."""
    try:
        with socket.create_connection((host, port), timeout=timeout) as conn:
            conn.sendall(b"HEALTH_CHECK")
            reply = conn.recv(1024).strip()
            if reply == b"OK":
                return True, None
            return False, "Health check failed."
    except OSError as error:
        return False, classify_socket_error(error)


def refresh_health_status(initial=False):
    """Check all backend servers and update their ONLINE/OFFLINE status."""
    for name, host, port in BACKENDS:
        is_online, failure_reason = check_backend_health(host, port)
        key = (host, port)

        with status_lock:
            previous = server_status[key]
            server_status[key] = is_online
            any_other_online = any(
                val for k, val in server_status.items() if k != key
            )

        try:
            update_server_health(
                name, host, port, is_online, failure_reason=failure_reason
            )
        except Exception as error:
            print(f"[DB Error] Failed to update health for {name}: {error}")

        if initial:
            state_text = "ONLINE" if is_online else f"OFFLINE ({failure_reason})"
            print(f"[Health] {name} ({host}:{port}): {state_text}")
        elif is_online != previous:
            if is_online:
                print(f"[Health] {name} ({host}:{port}) back ONLINE")
                try:
                    log_incident(
                        server_name=name,
                        event_type="RECOVERY",
                        reason=f"{name} recovered successfully.",
                        lb_response="Restored to Round Robin pool.",
                        failover_status="RESOLVED",
                        severity="RESOLVED",
                    )
                except Exception as db_err:
                    print(f"[DB Error] Failed to log recovery incident: {db_err}")
            else:
                print(f"[Health] {name} ({host}:{port}) went OFFLINE ({failure_reason})")
                try:
                    lb_msg = (
                        "Requests redirected to available servers."
                        if any_other_online
                        else "No healthy backend servers available."
                    )
                    log_incident(
                        server_name=name,
                        event_type="FAILURE",
                        reason=f"{name} is offline. {failure_reason}",
                        lb_response=lb_msg,
                        failover_status="SUCCESS" if any_other_online else "FAILED",
                        severity="CRITICAL",
                    )
                except Exception as db_err:
                    print(f"[DB Error] Failed to log failure incident: {db_err}")


def health_monitor_loop():
    """Continuously monitor backend servers in the background."""
    while True:
        time.sleep(HEALTH_CHECK_INTERVAL)
        refresh_health_status()


def forward_request(message):
    """Select the next ONLINE backend using Round Robin and fail over if needed."""
    global current_server

    total_backends = len(BACKENDS)
    failed_during_attempt = []

    with status_lock:
        start_idx = current_server
        current_server = (current_server + 1) % total_backends
        candidate_order = [
            BACKENDS[(start_idx + offset) % total_backends]
            for offset in range(total_backends)
        ]

    for name, backend_host, backend_port in candidate_order:
        with status_lock:
            is_online = server_status[(backend_host, backend_port)]

        if not is_online:
            print(f"Skipping {name} ({backend_host}:{backend_port}) - OFFLINE")
            continue

        print(f"Forwarding request to {name} ({backend_host}:{backend_port})")

        try:
            start_time = time.perf_counter()
            with socket.create_connection(
                (backend_host, backend_port), timeout=BACKEND_TIMEOUT
            ) as backend:
                backend.sendall(message)
                response = backend.recv(1024)
                if not response:
                    raise OSError("Empty response from backend server")
                elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

                if failed_during_attempt:
                    for failed_name, reason in failed_during_attempt:
                        try:
                            log_incident(
                                server_name=failed_name,
                                event_type="FAILOVER",
                                reason=f"{failed_name} is offline. {reason}",
                                lb_response=f"Requests redirected to {name}.",
                                failover_status="SUCCESS",
                                severity="WARNING",
                            )
                        except Exception:
                            pass

                return name, response, "SUCCESS", elapsed_ms

        except OSError as error:
            reason = classify_socket_error(error)
            print(f"[Failover] {name} failed ({reason}). Marking OFFLINE and trying next server...")
            failed_during_attempt.append((name, reason))
            with status_lock:
                server_status[(backend_host, backend_port)] = False
            try:
                update_server_health(
                    name, backend_host, backend_port, False, failure_reason=reason
                )
            except Exception as db_error:
                print(f"[DB Error] Failed to update health for {name}: {db_error}")

    if failed_during_attempt:
        for failed_name, reason in failed_during_attempt:
            try:
                log_incident(
                    server_name=failed_name,
                    event_type="FAILURE",
                    reason=f"{failed_name} is offline. {reason}",
                    lb_response="No healthy backend servers available.",
                    failover_status="FAILED",
                    severity="CRITICAL",
                )
            except Exception:
                pass

    return (
        "None",
        b"503 Service Unavailable: All backend servers are offline",
        "FAILED",
        None,
    )


def handle_client(client, address):
    """Handle one client TCP connection safely inside a worker thread."""
    try:
        with client:
            client.settimeout(5)
            print(f"Client connected: {address}")

            message = client.recv(1024)
            if not message:
                return

            request_start = time.perf_counter()
            selected_server, response, status, backend_ms = forward_request(message)
            client.sendall(response)
            total_ms = (
                backend_ms
                if backend_ms is not None
                else round((time.perf_counter() - request_start) * 1000, 2)
            )

            try:
                request_id = log_request(
                    client_address=f"{address[0]}:{address[1]}",
                    request_message=message.decode(errors="replace").strip(),
                    selected_server=selected_server,
                    response=response.decode(errors="replace").strip(),
                    status=status,
                    response_time_ms=total_ms,
                )
                print(f"[Log #{request_id}] {status} -> {selected_server} ({total_ms} ms)")
            except Exception as db_error:
                print(f"[DB Error] Failed to log request: {db_error}")

    except OSError as error:
        print(f"Client connection error with {address}: {error}")


def main():
    init_db()
    refresh_health_status(initial=True)

    monitor_thread = threading.Thread(target=health_monitor_loop, daemon=True)
    monitor_thread.start()

    load_balancer = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    load_balancer.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)

    load_balancer.bind((HOST, PORT))
    load_balancer.listen(128)

    print(f"Load Balancer running on {HOST}:{PORT}")

    executor = ThreadPoolExecutor(max_workers=16)

    try:
        while True:
            client, address = load_balancer.accept()
            executor.submit(handle_client, client, address)

    except KeyboardInterrupt:
        print("\nStopping Load Balancer...")
    finally:
        executor.shutdown(wait=False)
        load_balancer.close()


if __name__ == "__main__":
    main()
