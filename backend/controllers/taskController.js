const fs = require("fs");

const taskFile = "./data/tasks.json";

function readTasks() {
  return JSON.parse(fs.readFileSync(taskFile));
}

function saveTasks(data) {
  fs.writeFileSync(taskFile, JSON.stringify(data, null, 2));
}

exports.getTasks = (req, res) => {
  const tasks = readTasks();

  res.json(tasks);
};

exports.createTask = (req, res) => {
  const { title, description } = req.body;

  let tasks = readTasks();

  const task = {
    id: Date.now(),
    title,
    description,
    status: "pending",
  };

  tasks.push(task);

  saveTasks(tasks);

  res.json(task);
};

exports.updateTask = (req, res) => {
  const id = parseInt(req.params.id);

  let tasks = readTasks();

  const taskIndex = tasks.findIndex((t) => t.id === id);

  if (taskIndex === -1) {
    return res.status(404).json({
      message: "Task tidak ditemukan",
    });
  }

  const task = tasks[taskIndex];

  task.title = req.body.title || task.title;
  task.description = req.body.description || task.description;
  task.status = req.body.status || task.status;

  saveTasks(tasks);

  res.json(task);
};

exports.deleteTask = (req, res) => {
  const id = parseInt(req.params.id);

  let tasks = readTasks();

  tasks = tasks.filter((t) => t.id !== id);

  saveTasks(tasks);

  res.json({
    message: "Task berhasil dihapus",
  });
};
