const API_URL = "http://localhost:3000";

// Check if logged in
function checkAuth() {
  const token = localStorage.getItem("token");
  const path = window.location.pathname;

  if (
    !token &&
    !path.includes("login.html") &&
    !path.includes("register.html")
  ) {
    window.location.href = "login.html";
  }
}

// Global Headers
function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  };
}

// --- Auth Functions ---
async function login(username, password) {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (response.ok) {
      localStorage.setItem("token", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      localStorage.setItem("username", username);
      window.location.href = "dashboard.html";
    } else {
      alert(data.message || "Login failed");
    }
  } catch (error) {
    console.error("Login error:", error);
  }
}

async function register(username, password) {
  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (response.ok) {
      alert("Registrasi berhasil! Silakan login.");
      window.location.href = "login.html";
    } else {
      alert(data.message || "Registration failed");
    }
  } catch (error) {
    console.error("Register error:", error);
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  window.location.href = "login.html";
}

// --- Task Functions ---
async function fetchTasks() {
  try {
    const response = await fetch(`${API_URL}/tasks`, { headers: getHeaders() });
    if (!response.ok) {
      if (response.status === 401) logout();
      return [];
    }
    return await response.json();
  } catch (error) {
    console.error("Fetch tasks error:", error);
    return [];
  }
}

async function markAsDone(id) {
  try {
    const response = await fetch(`${API_URL}/tasks/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify({ status: "done" }),
    });
    if (response.ok) {
      loadTasksPage();
    }
  } catch (error) {
    console.error("Update task error:", error);
  }
}

async function deleteTask(id) {
  if (!confirm("Apakah Anda yakin ingin menghapus task ini?")) return;
  try {
    const response = await fetch(`${API_URL}/tasks/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (response.ok) {
      if (window.location.pathname.includes("tasks.html")) {
        loadTasksPage();
      } else {
        loadDashboard();
      }
    }
  } catch (error) {
    console.error("Delete task error:", error);
  }
}

// --- UI Loaders ---
let pieChart = null;
let barChart = null;

async function loadDashboard() {
  checkAuth();
  const username = localStorage.getItem("username");
  document.getElementById("username-display").textContent = username;

  const tasks = await fetchTasks();
  const totalTasks = tasks.length;
  const pendingTasks = tasks.filter((t) => t.status === "pending").length;
  const doneTasks = tasks.filter((t) => t.status === "done").length;

  document.getElementById("total-tasks").textContent = totalTasks;
  document.getElementById("user-active").textContent = "1";
  document.getElementById("pending-tasks").textContent = pendingTasks;

  renderTaskCharts(pendingTasks, doneTasks);
}

function renderTaskCharts(pending, done) {
  const pieCtx = document.getElementById("taskPieChart");
  const barCtx = document.getElementById("taskBarChart");

  if (!pieCtx || !barCtx) return;

  // Clear existing charts if any
  if (pieChart) pieChart.destroy();
  if (barChart) barChart.destroy();

  const chartData = {
    labels: ["Pending", "Done"],
    datasets: [
      {
        data: [pending, done],
        backgroundColor: ["#eab308", "#10b981"],
        borderColor: "#1e293b",
        borderWidth: 2,
      },
    ],
  };

  // Render Pie Chart
  pieChart = new Chart(pieCtx, {
    type: "pie",
    data: chartData,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom", labels: { color: "#94a3b8" } },
      },
    },
  });

  // Render Bar Chart
  barChart = new Chart(barCtx, {
    type: "bar",
    data: chartData,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { color: "#94a3b8", stepSize: 1 },
          grid: { color: "rgba(255, 255, 255, 0.05)" },
        },
        x: {
          ticks: { color: "#94a3b8" },
          grid: { display: false },
        },
      },
    },
  });
}

let allTasks = [];

async function loadTasksPage() {
  checkAuth();
  const username = localStorage.getItem("username");
  document.getElementById("username-display").textContent = username;

  allTasks = await fetchTasks();
  const tbody = document.getElementById("tasks-tbody");
  if (!tbody) return;

  tbody.innerHTML = "";
  allTasks.forEach((task) => {
    const statusClass =
      task.status === "done" ? "status-done" : "status-pending";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${task.title}</td>
      <td>${task.description}</td>
      <td><span class="status-badge ${statusClass}">${task.status || "pending"}</span></td>
      <td>
        <div class="action-btns">
          <button class="btn btn-primary btn-sm" onclick="openEditModal(${task.id})" title="Edit">
            <i class="fas fa-edit"></i>
          </button>
          ${
            task.status !== "done"
              ? `
            <button class="btn btn-success btn-sm" onclick="markAsDone(${task.id})" title="Mark as Done">
              <i class="fas fa-check"></i>
            </button>`
              : ""
          }
          <button class="btn btn-danger btn-sm" onclick="deleteTask(${task.id})" title="Delete">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// --- Modal Functions ---
function openModal() {
  document.getElementById("addTaskModal").style.display = "block";
}

function closeModal() {
  document.getElementById("addTaskModal").style.display = "none";
  document.getElementById("add-task-form").reset();
}

let currentEditId = null;

function openEditModal(id) {
  const task = allTasks.find((t) => t.id === id);
  if (!task) return;
  currentEditId = id;
  document.getElementById("edit-title").value = task.title;
  document.getElementById("edit-description").value = task.description;
  document.getElementById("edit-status").value = task.status || "pending";
  document.getElementById("editTaskModal").style.display = "block";
}

function closeEditModal() {
  document.getElementById("editTaskModal").style.display = "none";
  document.getElementById("edit-task-form").reset();
  currentEditId = null;
}

async function submitEditTask(e) {
  e.preventDefault();
  if (!currentEditId) return;
  const title = document.getElementById("edit-title").value;
  const description = document.getElementById("edit-description").value;
  const status = document.getElementById("edit-status").value;

  try {
    const response = await fetch(`${API_URL}/tasks/${currentEditId}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify({ title, description, status }),
    });
    if (response.ok) {
      closeEditModal();
      loadTasksPage();
    }
  } catch (error) {
    console.error("Update task error:", error);
  }
}

async function createTask(title, description) {
  try {
    const response = await fetch(`${API_URL}/tasks`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ title, description }),
    });
    if (response.ok) {
      closeModal();
      loadTasksPage();
    }
  } catch (error) {
    console.error("Create task error:", error);
  }
}

// Initialize based on page
document.addEventListener("DOMContentLoaded", () => {
  const path = window.location.pathname;

  if (path.includes("dashboard.html")) {
    loadDashboard();
  } else if (path.includes("tasks.html")) {
    loadTasksPage();

    // Add Task Form Listener
    const addTaskForm = document.getElementById("add-task-form");
    if (addTaskForm) {
      addTaskForm.addEventListener("submit", (e) => {
        e.preventDefault();
        createTask(e.target.title.value, e.target.description.value);
      });
    }

    // Edit Task Form Listener
    const editTaskForm = document.getElementById("edit-task-form");
    if (editTaskForm) {
      editTaskForm.addEventListener("submit", submitEditTask);
    }
  }

  // Login Form
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      login(e.target.username.value, e.target.password.value);
    });
  }

  // Register Form
  const registerForm = document.getElementById("register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      register(e.target.username.value, e.target.password.value);
    });
  }

  // Close modal when clicking outside
  window.onclick = function (event) {
    const addModal = document.getElementById("addTaskModal");
    const editModal = document.getElementById("editTaskModal");
    if (event.target == addModal) {
      closeModal();
    }
    if (event.target == editModal) {
      closeEditModal();
    }
  };
});
