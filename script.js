const todayList = document.querySelector('#today-tasks');
const todoList = document.querySelector('#todo-list');
const taskForm = document.querySelector('#task-form');
const taskInput = document.querySelector('#task-input');
const todoForm = document.querySelector('#todo-form');
const todoInput = document.querySelector('#todo-input');
const workMinutesInput = document.querySelector('#work-minutes');
const breakMinutesInput = document.querySelector('#break-minutes');
const timerText = document.querySelector('#timer-text');
const playBtn = document.querySelector('#play-btn');
const pauseBtn = document.querySelector('#pause-btn');
const miniProgressBar = document.querySelector('#mini-progress-bar');

const STORAGE_KEYS = {
  today: 'minimal-tasklist-today',
  todo: 'minimal-tasklist-todo',
};

function getStoredTasks(key, fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    return Array.isArray(saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}

const todayTasks = getStoredTasks(STORAGE_KEYS.today, []);
const todoTasks = getStoredTasks(STORAGE_KEYS.todo, []);

function saveTasks(listKey, tasks) {
  localStorage.setItem(listKey, JSON.stringify(tasks));
}

function removeTask(listKey, index, listElement) {
  const taskCollection = listKey === STORAGE_KEYS.today ? todayTasks : todoTasks;
  taskCollection.splice(index, 1);
  saveTasks(listKey, taskCollection);
  renderList(listElement, taskCollection, listKey);
  updateTaskProgressBar();
  updateTodoProgress();
}

function updateTaskProgressBar() {
  const tasks = todayTasks;
  const checked = tasks.filter((task) => task.done).length;
  const total = tasks.length;
  const percent = total ? Math.round((checked / total) * 100) : 0;

  document.querySelector('#today-progress-text').textContent = `${checked} OF ${total}`;
  document.querySelector('#today-percent-text').textContent = `${percent}%`;
  document.querySelector('#today-progress-fill').style.width = `${percent}%`;
}

function renderList(listElement, tasks, listKey) {
  listElement.innerHTML = '';

  if (!tasks.length) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'empty-task';
    emptyItem.textContent = 'Görev yok';
    listElement.appendChild(emptyItem);
    return;
  }

  tasks.forEach((task, index) => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    const text = document.createElement('span');
    const removeBtn = document.createElement('button');

    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => {
      tasks[index].done = checkbox.checked;
      saveTasks(listKey, tasks);
      updateTaskProgressBar();
      updateTodoProgress();
    });

    text.textContent = task.text;

    removeBtn.type = 'button';
    removeBtn.className = 'remove-task';
    removeBtn.textContent = '×';
    removeBtn.setAttribute('aria-label', 'Görevi sil');
    removeBtn.addEventListener('click', () => {
      removeTask(listKey, index, listElement);
    });

    label.appendChild(checkbox);
    label.appendChild(text);
    item.appendChild(label);
    item.appendChild(removeBtn);
    listElement.appendChild(item);
  });
}

function updateTodoProgress() {
  const tasks = todoTasks;
  const checked = tasks.filter((task) => task.done).length;
  const total = tasks.length;
  const percent = total ? Math.round((checked / total) * 100) : 0;

  document.querySelector('#todo-progress-text').textContent = `${checked} OF ${total}`;
  document.querySelector('#todo-percent-text').textContent = `${percent}%`;
  document.querySelector('#todo-progress-fill').style.width = `${percent}%`;
}

function enableScrollIndicator(listElement) {
  let scrollTimeout;

  listElement.addEventListener('scroll', () => {
    listElement.classList.add('is-scrolling');
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      listElement.classList.remove('is-scrolling');
    }, 700);
  });
}

function addTaskFromForm(event) {
  event.preventDefault();
  const value = taskInput.value.trim();

  if (!value) {
    taskInput.focus();
    return;
  }

  todayTasks.unshift({ text: value, done: false });
  saveTasks(STORAGE_KEYS.today, todayTasks);
  renderList(todayList, todayTasks, STORAGE_KEYS.today);
  updateTaskProgressBar();
  taskInput.value = '';
  taskInput.focus();
}

function addTodoFromForm(event) {
  event.preventDefault();
  const value = todoInput.value.trim();

  if (!value) {
    todoInput.focus();
    return;
  }

  todoTasks.unshift({ text: value, done: false });
  saveTasks(STORAGE_KEYS.todo, todoTasks);
  renderList(todoList, todoTasks, STORAGE_KEYS.todo);
  updateTodoProgress();
  todoInput.value = '';
  todoInput.focus();
}

taskForm.addEventListener('submit', addTaskFromForm);
todoForm.addEventListener('submit', addTodoFromForm);
enableScrollIndicator(todayList);
enableScrollIndicator(todoList);

renderList(todayList, todayTasks, STORAGE_KEYS.today);
renderList(todoList, todoTasks, STORAGE_KEYS.todo);
updateTaskProgressBar();
updateTodoProgress();

const timerState = {
  mode: 'work',
  workMinutes: 25,
  breakMinutes: 5,
  totalSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  running: false,
  timerId: null,
};

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function applyTimerColors() {
  const isWorkMode = timerState.mode === 'work';
  miniProgressBar.style.background = isWorkMode
    ? 'linear-gradient(90deg, #7bc0ff 0%, #d9c7ff 100%)'
    : 'linear-gradient(90deg, #c6f0d9 0%, #dfe8ff 100%)';
}

function renderTimer() {
  const percent = timerState.totalSeconds ? (timerState.remainingSeconds / timerState.totalSeconds) * 100 : 0;
  timerText.textContent = formatTime(timerState.remainingSeconds);
  miniProgressBar.style.width = `${percent}%`;
  applyTimerColors();
}

function normalizeMinutes(rawValue, fallback, maxValue) {
  const text = String(rawValue).trim();
  if (text === '') return null;
  const digits = text.replace(/\D/g, '');
  if (digits === '') return null;
  const number = Number(digits);
  return Math.min(Math.max(number, 1), maxValue);
}

function updateTimerFromInputs() {
  const workMinutes = normalizeMinutes(workMinutesInput.value, 25, 90);
  const breakMinutes = normalizeMinutes(breakMinutesInput.value, 5, 30);

  if (workMinutes !== null) {
    timerState.workMinutes = workMinutes;
    workMinutesInput.value = String(timerState.workMinutes);
  }

  if (breakMinutes !== null) {
    timerState.breakMinutes = breakMinutes;
    breakMinutesInput.value = String(timerState.breakMinutes);
  }

  if (!timerState.running) {
    const selectedMinutes = timerState.mode === 'work' ? timerState.workMinutes : timerState.breakMinutes;
    timerState.totalSeconds = selectedMinutes * 60;
    timerState.remainingSeconds = selectedMinutes * 60;
    renderTimer();
  }
}

function pauseTimer() {
  timerState.running = false;
  if (timerState.timerId) {
    clearInterval(timerState.timerId);
    timerState.timerId = null;
  }
}

function startTimer() {
  if (timerState.running) return;
  timerState.running = true;
  timerState.timerId = setInterval(() => {
    if (timerState.remainingSeconds > 0) {
      timerState.remainingSeconds -= 1;
      renderTimer();
      return;
    }

    pauseTimer();

    if (timerState.mode === 'work') {
      timerState.mode = 'break';
    } else {
      timerState.mode = 'work';
    }

    const nextMinutes = timerState.mode === 'work' ? timerState.workMinutes : timerState.breakMinutes;
    timerState.totalSeconds = nextMinutes * 60;
    timerState.remainingSeconds = nextMinutes * 60;
    renderTimer();
  }, 1000);
}

workMinutesInput.addEventListener('input', () => {
  updateTimerFromInputs();
});

breakMinutesInput.addEventListener('input', () => {
  updateTimerFromInputs();
});

playBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);

updateTimerFromInputs();
renderTimer();
