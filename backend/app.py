"""
TaskFlow - Task Management REST API
Backend built with Flask + SQLite
Supports full CRUD: Create, Read, Update, Delete
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import sqlite3
import os
from datetime import datetime

# ─────────────────────────────────────────────
#  App Configuration
# ─────────────────────────────────────────────
app = Flask(
    __name__,
    static_folder=os.path.join(os.path.dirname(__file__), "../frontend/static"),
    template_folder=os.path.join(os.path.dirname(__file__), "../frontend/templates"),
)
CORS(app)  # Enable Cross-Origin requests (for frontend ↔ backend communication)

# SQLite database file path
DB_PATH = os.path.join(os.path.dirname(__file__), "tasks.db")


# ─────────────────────────────────────────────
#  Database Helpers
# ─────────────────────────────────────────────
def get_db():
    """Open a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Return rows as dict-like objects
    return conn


def init_db():
    """Create the tasks table if it doesn't already exist."""
    conn = get_db()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tasks (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT    NOT NULL,
            description TEXT    DEFAULT '',
            status      TEXT    DEFAULT 'pending',   -- 'pending' | 'completed'
            created_at  TEXT    NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


def row_to_dict(row):
    """Convert a sqlite3.Row object to a plain Python dict."""
    return dict(row)


# ─────────────────────────────────────────────
#  Serve Frontend
# ─────────────────────────────────────────────
@app.route("/")
def index():
    """Serve the main HTML page."""
    return send_from_directory(
        os.path.join(os.path.dirname(__file__), "../frontend/templates"),
        "index.html",
    )


# ─────────────────────────────────────────────
#  API Routes — CRUD
# ─────────────────────────────────────────────

# ── CREATE ──────────────────────────────────
@app.route("/api/tasks", methods=["POST"])
def create_task():
    """
    POST /api/tasks
    Body: { "title": str, "description": str }
    Creates a new task with status='pending'.
    """
    data = request.get_json()

    # Validate required field
    if not data or not data.get("title", "").strip():
        return jsonify({"error": "Title is required"}), 400

    title = data["title"].strip()
    description = data.get("description", "").strip()
    created_at = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    conn = get_db()
    cursor = conn.execute(
        "INSERT INTO tasks (title, description, status, created_at) VALUES (?, ?, 'pending', ?)",
        (title, description, created_at),
    )
    conn.commit()
    task_id = cursor.lastrowid

    # Fetch and return the newly created task
    task = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    conn.close()

    return jsonify(row_to_dict(task)), 201


# ── READ ALL ─────────────────────────────────
@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    """
    GET /api/tasks?status=pending|completed&search=keyword
    Returns all tasks, optionally filtered by status and/or search query.
    """
    status_filter = request.args.get("status", "")      # e.g. 'pending' or 'completed'
    search_query  = request.args.get("search", "").strip()  # keyword search

    conn = get_db()
    query  = "SELECT * FROM tasks WHERE 1=1"
    params = []

    # Apply status filter
    if status_filter in ("pending", "completed"):
        query += " AND status = ?"
        params.append(status_filter)

    # Apply keyword search on title + description
    if search_query:
        query += " AND (title LIKE ? OR description LIKE ?)"
        like = f"%{search_query}%"
        params.extend([like, like])

    query += " ORDER BY created_at DESC"

    tasks = conn.execute(query, params).fetchall()
    conn.close()

    return jsonify([row_to_dict(t) for t in tasks]), 200


# ── READ ONE ─────────────────────────────────
@app.route("/api/tasks/<int:task_id>", methods=["GET"])
def get_task(task_id):
    """
    GET /api/tasks/<id>
    Returns a single task by ID.
    """
    conn = get_db()
    task = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    conn.close()

    if not task:
        return jsonify({"error": "Task not found"}), 404

    return jsonify(row_to_dict(task)), 200


# ── UPDATE ───────────────────────────────────
@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    """
    PUT /api/tasks/<id>
    Body: { "title": str, "description": str, "status": "pending"|"completed" }
    Updates any fields provided in the request body.
    """
    conn = get_db()
    task = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()

    if not task:
        conn.close()
        return jsonify({"error": "Task not found"}), 404

    data = request.get_json() or {}

    # Only update fields that were sent; fall back to existing values
    new_title       = data.get("title",       task["title"]).strip()
    new_description = data.get("description", task["description"]).strip()
    new_status      = data.get("status",      task["status"])

    # Validate
    if not new_title:
        conn.close()
        return jsonify({"error": "Title cannot be empty"}), 400

    if new_status not in ("pending", "completed"):
        conn.close()
        return jsonify({"error": "Status must be 'pending' or 'completed'"}), 400

    conn.execute(
        "UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ?",
        (new_title, new_description, new_status, task_id),
    )
    conn.commit()

    updated = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    conn.close()

    return jsonify(row_to_dict(updated)), 200


# ── DELETE ───────────────────────────────────
@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    """
    DELETE /api/tasks/<id>
    Permanently removes a task from the database.
    """
    conn = get_db()
    task = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()

    if not task:
        conn.close()
        return jsonify({"error": "Task not found"}), 404

    conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    conn.commit()
    conn.close()

    return jsonify({"message": f"Task {task_id} deleted successfully"}), 200


# ── TOGGLE STATUS ────────────────────────────
@app.route("/api/tasks/<int:task_id>/toggle", methods=["PATCH"])
def toggle_task(task_id):
    """
    PATCH /api/tasks/<id>/toggle
    Flips the task's status between 'pending' and 'completed'.
    """
    conn = get_db()
    task = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()

    if not task:
        conn.close()
        return jsonify({"error": "Task not found"}), 404

    new_status = "completed" if task["status"] == "pending" else "pending"
    conn.execute("UPDATE tasks SET status = ? WHERE id = ?", (new_status, task_id))
    conn.commit()

    updated = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    conn.close()

    return jsonify(row_to_dict(updated)), 200


# ─────────────────────────────────────────────
#  Entry Point
# ─────────────────────────────────────────────
if __name__ == "__main__":
    init_db()   # Ensure DB + table exist before serving
    print("✅  TaskFlow API running → http://127.0.0.1:5000")
    app.run(debug=True, host="0.0.0.0", port=5000)
