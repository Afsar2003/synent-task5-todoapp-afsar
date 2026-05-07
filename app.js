const input = document.getElementById("task-input");
const addBtn = document.getElementById("add-btn");
const list = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const pendingCount = document.getElementById("pending-count");
const doneCount = document.getElementById("done-count");
const clearDoneBtn = document.getElementById("clear-done-btn");
const progressFill = document.getElementById("progress-fill");
const progressPct = document.getElementById("progress-pct");
const clockEl = document.getElementById("clock");

let tasks = JSON.parse(localStorage.getItem("woosh_tasks") || "[]");

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");
  clockEl.textContent = `${h}:${m}:${s}`;
}
setInterval(updateClock, 1000);
updateClock();

const canvas = document.getElementById("particle-canvas");
const ctx = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function createAmbientParticle() {
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.3,
    vy: -Math.random() * 0.4 - 0.1,
    size: Math.random() * 1.5 + 0.5,
    alpha: Math.random() * 0.4 + 0.1,
    color: Math.random() > 0.5 ? "0, 212, 255" : "0, 255, 136",
    life: 1,
    decay: Math.random() * 0.003 + 0.001,
    type: "ambient",
  };
}

function createBurstParticles(x, y) {
  for (let i = 0; i < 18; i++) {
    const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
    const speed = Math.random() * 4 + 1.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      size: Math.random() * 3 + 1,
      alpha: 1,
      color: "0, 255, 136",
      life: 1,
      decay: Math.random() * 0.03 + 0.02,
      type: "burst",
    });
  }
}

for (let i = 0; i < 60; i++) {
  const p = createAmbientParticle();
  p.y = Math.random() * canvas.height;
  particles.push(p);
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles = particles.filter((p) => p.life > 0);

  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;

    if (p.type === "ambient" && p.y < -10) {
      p.y = canvas.height + 10;
      p.x = Math.random() * canvas.width;
      p.life = 1;
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color}, ${p.alpha * p.life})`;
    ctx.fill();

    if (p.type === "burst") {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, ${p.alpha * p.life * 0.15})`;
      ctx.fill();
    }
  });

  if (particles.filter((p) => p.type === "ambient").length < 60) {
    particles.push(createAmbientParticle());
  }

  requestAnimationFrame(animateParticles);
}
animateParticles();

function saveTasks() {
  localStorage.setItem("woosh_tasks", JSON.stringify(tasks));
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function updateStats() {
  const pending = tasks.filter((t) => !t.done).length;
  const done = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  pendingCount.textContent = pad(pending);
  doneCount.textContent = pad(done);
  progressFill.style.width = pct + "%";
  progressPct.textContent = pct + "%";
  emptyState.style.display = total === 0 ? "block" : "none";
}

function renderTask(task, index, prepend = false) {
  const li = document.createElement("li");
  li.className = "task-item" + (task.done ? " completed" : "");
  li.dataset.id = task.id;

  li.innerHTML = `
    <span class="task-index">${pad(index + 1)}</span>
    <button class="check-btn" aria-label="toggle complete">
      <svg class="check-icon" viewBox="0 0 9 9" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 4.5L3.5 7L8 1.5" stroke="#020812" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
    <span class="task-text">${escapeHTML(task.text)}</span>
    <span class="task-badge ${task.done ? "badge-done" : "badge-active"}">${task.done ? "DONE" : "ACTIVE"}</span>
    <button class="delete-btn" aria-label="delete task">✕</button>
  `;

  const checkBtn = li.querySelector(".check-btn");
  const delBtn = li.querySelector(".delete-btn");

  checkBtn.addEventListener("click", () => toggleTask(task.id, li, checkBtn));
  delBtn.addEventListener("click", () => removeTask(task.id, li));

  if (prepend && list.firstChild) {
    list.insertBefore(li, list.firstChild);
  } else {
    list.appendChild(li);
  }
}

function addTask() {
  const text = input.value.trim();
  if (!text) {
    input.focus();
    shakInput();
    return;
  }

  const task = { id: Date.now(), text, done: false };
  tasks.unshift(task);
  saveTasks();
  rebuildList();
  updateStats();
  input.value = "";
  input.focus();

  const row = document.getElementById("input-row");
  row.style.borderColor = "var(--green)";
  row.style.boxShadow = "0 0 20px rgba(0,255,136,0.2)";
  setTimeout(() => {
    row.style.borderColor = "";
    row.style.boxShadow = "";
  }, 600);
}

function shakInput() {
  const row = document.getElementById("input-row");
  row.style.animation = "none";
  row.style.transform = "translateX(-6px)";
  row.style.borderColor = "var(--red)";
  setTimeout(() => {
    row.style.transform = "translateX(6px)";
  }, 80);
  setTimeout(() => {
    row.style.transform = "translateX(-4px)";
  }, 160);
  setTimeout(() => {
    row.style.transform = "";
    row.style.borderColor = "";
  }, 240);
}

function toggleTask(id, li, checkBtn) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();

  li.classList.toggle("completed", task.done);

  const badge = li.querySelector(".task-badge");
  if (badge) {
    badge.textContent = task.done ? "DONE" : "ACTIVE";
    badge.className =
      "task-badge " + (task.done ? "badge-done" : "badge-active");
  }

  if (task.done) {
    const rect = checkBtn.getBoundingClientRect();
    createBurstParticles(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
  }

  updateStats();
}

function removeTask(id, li) {
  li.classList.add("removing");
  setTimeout(() => {
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
    rebuildList();
    updateStats();
  }, 320);
}

function clearCompleted() {
  const doneEls = list.querySelectorAll(".task-item.completed");
  doneEls.forEach((el) => el.classList.add("removing"));
  setTimeout(() => {
    tasks = tasks.filter((t) => !t.done);
    saveTasks();
    rebuildList();
    updateStats();
  }, 350);
}

function rebuildList() {
  list.innerHTML = "";
  tasks.forEach((task, i) => renderTask(task, i));
}

function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

addBtn.addEventListener("click", addTask);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addTask();
});
clearDoneBtn.addEventListener("click", clearCompleted);

rebuildList();
updateStats();
