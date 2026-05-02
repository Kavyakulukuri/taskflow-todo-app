/**
 * TaskFlow — Frontend Application
 * Communicates with the Flask REST API via fetch()
 * Handles: Create, Read, Update, Delete, Toggle, Search, Filter
 */

// ─────────────────────────────────────────────
//  Config
// ─────────────────────────────────────────────
const API_BASE = "/api/tasks";

// ─────────────────────────────────────────────
//  DOM References
// ─────────────────────────────────────────────
const taskList      = document.getElementById("task-list");
const emptyState    = document.getElementById("empty-state");
const taskCounter   = document.getElementById("task-counter");
const statPending   = document.getElementById("stat-pending");
const statCompleted = document.getElementById("stat-completed");
const progressBar   = document.getElementById("progress-bar");
const listLabel     = document.getElementById("list-label");

// Add form
const titleInput = document.getElementById("task-title");
const descInput  = document.getElementById("task-desc");
const addBtn     = document.getElementById("add-btn");

// Search & filter
const searchInput  = document.getElementById("search-input");
const filterTabs   = document.querySelectorAll(".tab");

// Edit modal
const modalOverlay = document.getElementById("modal-overlay");
const editIdInput  = document.getElementById("edit-id");
const editTitle    = document.getElementById("edit-title");
const editDesc     = document.getElementById("edit-desc");
const editStatus   = document.getElementById("edit-status");
const modalClose   = document.getElementById("modal-close");
const modalCancel  = document.getElementById("modal-cancel");
const modalSave    = document.getElementById("modal-save");

// Delete confirm modal
const confirmOverlay = document.getElementById("confirm-overlay");
const deleteIdInput  = document.getElementById("delete-id");
const confirmCancel  = document.getElementById("confirm-cancel");
const confirmDelete  = document.getElementById("confirm-delete");

// Toast
const toastEl = document.getElementById("toast");

// ─────────────────────────────────────────────
//  State
// ─────────────────────────────────────────────
let currentFilter = "all";   // 'all' | 'pending' | 'completed'
let searchQuery   = "";
let toastTimer    = null;

// ─────────────────────────────────────────────
//  Toast Utility
// ─────────────────────────────────────────────
/**
 * Show a brief toast notification.
 * @param {string} message
 * @param {'success'|'error'|''} type
 */
function showToast(message, type = "") {
  clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.className   = `toast show ${type}`;
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2800);
}

// ─────────────────────────────────────────────
//  Date Formatter
// ─────────────────────────────────────────────
/**
 * Convert an ISO-ish date string to a readable format.
 * e.g. "2024-05-12 14:30:00" → "May 12, 2024 · 14:30"
 */
function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr.replace(" ", "T") + "Z");
  return d.toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  }) + " · " + d.toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
}

// ─────────────────────────────────────────────
//  Stats Updater
// ─────────────────────────────────────────────
function updateStats(tasks) {
  const total     = tasks.length;
  const completed = tasks.filter(t => t.status === "completed").length;
  const pending   = total - completed;

  taskCounter.textContent   = `${total} task${total !== 1 ? "s" : ""}`;
  statPending.textContent   = pending;
  statCompleted.textContent = completed;

  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  progressBar.style.width = `${pct}%`;
}

// ─────────────────────────────────────────────
//  Render a Single Task Item
// ─────────────────────────────────────────────
function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.status === "completed" ? " completed" : ""}`;
  li.dataset.id = task.id;

  li.innerHTML = `
    <button class="task-check" title="Toggle complete" aria-label="Toggle task status"></button>
    <div class="task-body">
      <div class="task-title">${escapeHtml(task.title)}</div>
      ${task.description
        ? `<div class="task-desc">${escapeHtml(task.description)}</div>`
        : ""}
      <div class="task-meta">
        <span class="task-date">${formatDate(task.created_at)}</span>
        <span class="task-status-badge badge-${task.status}">
          ${task.status}
        </span>
      </div>
    </div>
    <div class="task-actions">
      <button class="icon-btn edit-btn" title="Edit task" aria-label="Edit">✎</button>
      <button class="icon-btn del-btn"  title="Delete task" aria-label="Delete">✕</button>
    </div>
  `;

  // Toggle complete
  li.querySelector(".task-check").addEventListener("click", () => toggleTask(task.id));

  // Edit
  li.querySelector(".edit-btn").addEventListener("click", () => openEditModal(task));

  // Delete
  li.querySelector(".del-btn").addEventListener("click", () => openDeleteConfirm(task.id));

  return li;
}

// ─────────────────────────────────────────────
//  Escape HTML to prevent XSS
// ─────────────────────────────────────────────
function escapeHtml(text) {
  const div = document.createElement("div");
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}

// ─────────────────────────────────────────────
//  Fetch & Render All Tasks
// ─────────────────────────────────────────────
async function loadTasks() {
  // Build query string with current filter + search
  const params = new URLSearchParams();
  if (currentFilter !== "all") params.set("status", currentFilter);
  if (searchQuery)             params.set("search", searchQuery);

  try {
    const res   = await fetch(`${API_BASE}?${params}`);
    const tasks = await res.json();

    // Re-render list
    taskList.innerHTML = "";
    tasks.forEach(task => taskList.appendChild(createTaskElement(task)));

    // Show/hide empty state
    emptyState.classList.toggle("hidden", tasks.length > 0);

    // Update stats (always fetch all for accurate counts)
    const allRes   = await fetch(API_BASE);
    const allTasks = await allRes.json();
    updateStats(allTasks);

    // Update label
    const labels = { all: "All tasks", pending: "Pending tasks", completed: "Completed tasks" };
    listLabel.textContent = labels[currentFilter] || "All tasks";

  } catch (err) {
    showToast("Failed to load tasks. Is the server running?", "error");
    console.error("loadTasks:", err);
  }
}

// ─────────────────────────────────────────────
//  Create Task
// ─────────────────────────────────────────────
async function addTask() {
  const title = titleInput.value.trim();
  const desc  = descInput.value.trim();

  if (!title) {
    showToast("Please enter a task title.", "error");
    titleInput.focus();
    return;
  }

  addBtn.disabled    = true;
  addBtn.textContent = "Adding…";

  try {
    const res  = await fetch(API_BASE, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ title, description: desc }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to add task");
    }

    // Clear form
    titleInput.value = "";
    descInput.value  = "";

    await loadTasks();
    showToast("Task added!", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    addBtn.disabled    = false;
    addBtn.innerHTML   = '<span class="btn-icon">+</span> Add Task';
  }
}

// ─────────────────────────────────────────────
//  Toggle Task Status
// ─────────────────────────────────────────────
async function toggleTask(id) {
  try {
    const res = await fetch(`${API_BASE}/${id}/toggle`, { method: "PATCH" });
    if (!res.ok) throw new Error("Toggle failed");
    await loadTasks();
  } catch (err) {
    showToast("Could not update task.", "error");
  }
}

// ─────────────────────────────────────────────
//  Edit Modal
// ─────────────────────────────────────────────
function openEditModal(task) {
  editIdInput.value    = task.id;
  editTitle.value      = task.title;
  editDesc.value       = task.description || "";
  editStatus.value     = task.status;
  modalOverlay.classList.remove("hidden");
  editTitle.focus();
}

function closeEditModal() {
  modalOverlay.classList.add("hidden");
}

async function saveEdit() {
  const id    = editIdInput.value;
  const title = editTitle.value.trim();
  const desc  = editDesc.value.trim();
  const status = editStatus.value;

  if (!title) {
    showToast("Title cannot be empty.", "error");
    return;
  }

  modalSave.disabled    = true;
  modalSave.textContent = "Saving…";

  try {
    const res = await fetch(`${API_BASE}/${id}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ title, description: desc, status }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Update failed");
    }

    closeEditModal();
    await loadTasks();
    showToast("Task updated!", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    modalSave.disabled    = false;
    modalSave.textContent = "Save Changes";
  }
}

// ─────────────────────────────────────────────
//  Delete Modal
// ─────────────────────────────────────────────
function openDeleteConfirm(id) {
  deleteIdInput.value = id;
  confirmOverlay.classList.remove("hidden");
}

function closeDeleteConfirm() {
  confirmOverlay.classList.add("hidden");
}

async function deleteTask() {
  const id = deleteIdInput.value;
  confirmDelete.disabled    = true;
  confirmDelete.textContent = "Deleting…";

  try {
    const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Delete failed");

    closeDeleteConfirm();
    await loadTasks();
    showToast("Task deleted.", "success");
  } catch (err) {
    showToast("Could not delete task.", "error");
  } finally {
    confirmDelete.disabled    = false;
    confirmDelete.textContent = "Delete";
  }
}

// ─────────────────────────────────────────────
//  Search (debounced)
// ─────────────────────────────────────────────
let searchTimer = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    searchQuery = searchInput.value.trim();
    loadTasks();
  }, 300);
});

// ─────────────────────────────────────────────
//  Filter Tabs
// ─────────────────────────────────────────────
filterTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    filterTabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    currentFilter = tab.dataset.filter;
    loadTasks();
  });
});

// ─────────────────────────────────────────────
//  Event Listeners
// ─────────────────────────────────────────────
addBtn.addEventListener("click", addTask);

// Allow Enter key in title field to add task
titleInput.addEventListener("keydown", e => {
  if (e.key === "Enter") addTask();
});

// Edit modal controls
modalClose.addEventListener("click",  closeEditModal);
modalCancel.addEventListener("click", closeEditModal);
modalSave.addEventListener("click",   saveEdit);

// Allow Enter in edit title to save
editTitle.addEventListener("keydown", e => {
  if (e.key === "Enter") saveEdit();
});

// Delete confirm modal controls
confirmCancel.addEventListener("click", closeDeleteConfirm);
confirmDelete.addEventListener("click", deleteTask);

// Close modals on overlay click
modalOverlay.addEventListener("click",  e => { if (e.target === modalOverlay)  closeEditModal(); });
confirmOverlay.addEventListener("click", e => { if (e.target === confirmOverlay) closeDeleteConfirm(); });

// Close modals on Escape
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeEditModal();
    closeDeleteConfirm();
  }
});

// ─────────────────────────────────────────────
//  Init — Load tasks on page load
// ─────────────────────────────────────────────
loadTasks();
