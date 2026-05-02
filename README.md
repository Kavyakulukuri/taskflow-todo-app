# ✦ TaskFlow — Task Management App

A full-stack task management web application built with **Flask** (Python), **SQLite**, and vanilla **HTML/CSS/JavaScript**. Features a clean REST API with full CRUD operations, search, filtering, and a modern dark-themed UI.

---

## 🗂 Project Structure

```
taskflow/
├── backend/
│   ├── app.py          # Flask REST API (all routes & DB logic)
│   └── tasks.db        # SQLite database (auto-created on first run)
├── frontend/
│   ├── templates/
│   │   └── index.html  # Main HTML page
│   └── static/
│       ├── css/
│       │   └── style.css
│       └── js/
│           └── app.js  # Frontend JS (fetch-based API calls)
├── requirements.txt
└── README.md
```

---

## 🚀 Quick Start

### 1. Clone / Download the project
```bash
git clone <your-repo-url>
cd taskflow
```

### 2. Create a virtual environment
```bash
python -m venv venv

# Activate it:
# macOS / Linux:
source venv/bin/activate

# Windows:
venv\Scripts\activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the application
```bash
cd backend
python app.py
```

### 5. Open in browser
```
http://127.0.0.1:5000
```

The SQLite database (`tasks.db`) is created automatically on first run. No extra setup needed!

---

## 🔌 REST API Reference

| Method | Endpoint                       | Description                        |
|--------|--------------------------------|------------------------------------|
| GET    | `/api/tasks`                   | Get all tasks (supports filters)   |
| GET    | `/api/tasks?status=pending`    | Filter by status                   |
| GET    | `/api/tasks?search=keyword`    | Search by title/description        |
| GET    | `/api/tasks/<id>`              | Get a single task                  |
| POST   | `/api/tasks`                   | Create a new task                  |
| PUT    | `/api/tasks/<id>`              | Update a task                      |
| DELETE | `/api/tasks/<id>`              | Delete a task                      |
| PATCH  | `/api/tasks/<id>/toggle`       | Toggle task status                 |

### Example — Create a task
```bash
curl -X POST http://127.0.0.1:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Buy groceries", "description": "Milk, eggs, bread"}'
```

### Example — Update a task
```bash
curl -X PUT http://127.0.0.1:5000/api/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"title": "Buy groceries", "status": "completed"}'
```

---

## ✨ Features

- **Add tasks** with title and description
- **View all tasks** in a real-time list
- **Edit tasks** via a modal dialog
- **Delete tasks** with confirmation
- **Toggle status** between `pending` and `completed`
- **Search** tasks by title or description (debounced)
- **Filter** by All / Pending / Completed
- **Timestamps** on every task
- **Progress bar** showing completion percentage
- **Responsive** layout (works on mobile too)

---

## 🛠 Tech Stack

| Layer     | Technology              |
|-----------|-------------------------|
| Backend   | Python 3.x + Flask      |
| Database  | SQLite (via stdlib)     |
| Frontend  | HTML5, CSS3, Vanilla JS |
| API Style | REST + JSON             |
| Fonts     | Google Fonts (Syne, DM Mono) |

---

## 📦 Task Schema

```json
{
  "id":          1,
  "title":       "Buy groceries",
  "description": "Milk, eggs, bread",
  "status":      "pending",
  "created_at":  "2024-05-12 14:30:00"
}
```

---

## 💡 Resume Highlights

- RESTful API design with proper HTTP methods and status codes
- Separation of concerns: backend/frontend clearly separated
- Input validation and error handling on both client and server
- Debounced search for performance
- CSS animations and accessible UI components
- SQLite with parameterized queries (SQL injection safe)

---

## 📝 License

MIT — free to use for personal and commercial projects.
