import json
import os
import pwd
import subprocess
import time
import signal

APPS_FILE = "/usr/local/cwpsrv/var/services/users/python_apps.json"

running = {}


def load_apps():
    try:
        with open(APPS_FILE, "r") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except:
        return []


def write_apps(apps):
    tmp = APPS_FILE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(apps, f, indent=2)
    os.replace(tmp, APPS_FILE)


def build_command(app, uid, gid):
    """
    Prefer sandbox (bubblewrap) if available, fallback to normal exec.
    """

    path = app["path"].rstrip("/")
    startup = app.get("extra_info", {}).get("startup_file", "app.py")

    python_bin = f"{path}/venv/bin/python3"
    app_file = os.path.join(path, startup)

    env_port = app.get("extra_info", {}).get("port")

    if not os.path.exists(app_file):
        return None, None

    env = os.environ.copy()
    if env_port:
        env["PORT"] = str(env_port)

    # ----------------------------
    # SANDBOX MODE (preferred)
    # ----------------------------
    if os.path.exists("/usr/bin/bwrap"):

        cmd = [
            "bwrap",
            "--unshare-pid",
            "--die-with-parent",

            "--ro-bind", "/usr", "/usr",
            "--ro-bind", "/bin", "/bin",
            "--ro-bind", "/lib", "/lib",
            "--ro-bind", "/lib64", "/lib64",

            "--dev", "/dev",

            "--proc", "/proc",

            "--chdir", path,

            "--bind", path, path,

            "--setenv", "HOME", path,
            "--setenv", "PATH", "/usr/bin:/bin",

            python_bin,
            app_file
        ]

        return cmd, env

    # ----------------------------
    # FALLBACK MODE (no sandbox)
    # ----------------------------
    return [python_bin, app_file], env


def start_app(app):
    app_id = app["id"]

    if app_id in running:
        return

    path = app["path"].rstrip("/")
    user = app["user"]

    try:
        pw = pwd.getpwnam(user)
    except:
        return

    uid, gid = pw.pw_uid, pw.pw_gid

    cmd, env = build_command(app, uid, gid)
    if not cmd:
        return

    log_path = os.path.join(path, "app.log")
    log = open(log_path, "a")

    p = subprocess.Popen(
        cmd,
        cwd=path,                # 🔥 correct working directory
        stdout=log,
        stderr=log,
        preexec_fn=lambda: (os.setgid(gid), os.setuid(uid)),
        env=env
    )

    running[app_id] = {
        "proc": p,
        "log": log
    }


def stop_app(app_id):
    item = running.get(app_id)
    if not item:
        return

    proc = item["proc"]
    log = item["log"]

    try:
        proc.terminate()
        proc.wait(timeout=5)
    except:
        try:
            proc.kill()
        except:
            pass

    try:
        log.close()
    except:
        pass

    running.pop(app_id, None)


def sync_state(apps):
    changed = False

    for app in apps:
        app_id = app.get("id")

        if app_id in running:
            proc = running[app_id]["proc"]

            if proc.poll() is None:
                app["pid"] = proc.pid
                app["status"] = "running"
            else:
                app["status"] = "stopped"
                app["pid"] = ""
                changed = True

    return changed


def monitor():
    while True:
        apps = load_apps()

        running_ids = {
            a["id"] for a in apps if a.get("status") == "running"
        }

        # start apps
        for app in apps:
            if app.get("status") == "running":
                start_app(app)

        # stop removed apps
        for app_id in list(running.keys()):
            if app_id not in running_ids:
                stop_app(app_id)

        # cleanup dead processes
        for app_id in list(running.keys()):
            proc = running[app_id]["proc"]
            if proc.poll() is not None:
                stop_app(app_id)

        if sync_state(apps):
            write_apps(apps)

        time.sleep(3)


if __name__ == "__main__":
    monitor()
