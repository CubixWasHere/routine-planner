
// ==========================================
// ROUTINEPLANNER
// Main JavaScript functionality
// ==========================================

// Save website data in this browser.
const STORAGE_KEY = 'routineplanner_v1';

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const today = new Date();

const localDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Example information shown to new users.
const starterData = {
  tasks: [
    {
      id: 1,
      title: 'Mathematics — chapter exercises',
      subject: 'Mathematics',
      due: '',
      duration: '45 min',
      priority: 'Normal',
      done: false
    },
    {
      id: 2,
      title: 'English — grammar practice',
      subject: 'English',
      due: '',
      duration: '30 min',
      priority: 'Normal',
      done: true
    },
    {
      id: 3,
      title: 'Science — read textbook',
      subject: 'Science',
      due: '',
      duration: '40 min',
      priority: 'Normal',
      done: false
    },
    {
      id: 4,
      title: 'Bangla — short questions',
      subject: 'Bangla',
      due: '',
      duration: '30 min',
      priority: 'High',
      done: false
    }
  ],
  schedule: [],
  resources: [],
  logs: [],
  exam: null
};

// Load saved information.
function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return structuredClone(starterData);
    }

    const parsed = JSON.parse(saved);

    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
      resources: Array.isArray(parsed.resources) ? parsed.resources : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      exam: parsed.exam || null
    };

  } catch (error) {
    console.warn('Could not load saved RoutinePlanner data:', error);
    return structuredClone(starterData);
  }
}

let data = loadData();

let selectedDay = DAYS[(today.getDay() + 6) % 7];
let toastTimer;

// Save information whenever something changes.
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    showToast('Could not save. Browser storage may be full or disabled.');
    console.error(error);
  }
}

// Protect text inserted into HTML.
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  })[char]);
}

// Only allow ordinary website links.
function safeExternalUrl(value) {
  if (!value) return '';

  try {
    const url = new URL(value);

    return ['http:', 'https:'].includes(url.protocol)
      ? url.href
      : '';

  } catch {
    return '';
  }
}

// Small notification messages.
function showToast(message) {
  const toast = document.getElementById('toast');

  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2400);
}

// Format dates.
function formatDate(dateString) {
  if (!dateString) return 'No due date';

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return 'No due date';
  }

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Format time.
function formatTime(timeString) {
  if (!timeString) return '';

  const [hours, minutes] = timeString.split(':').map(Number);

  const date = new Date();

  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  });
}

// ==========================================
// PAGE NAVIGATION
// ==========================================

function switchPage(pageName) {
  document.querySelectorAll('.page').forEach(page => {
    page.classList.toggle(
      'active',
      page.id === `page-${pageName}`
    );
  });

  document.querySelectorAll('.nav-btn[data-page]').forEach(button => {
    button.classList.toggle(
      'active',
      button.dataset.page === pageName
    );
  });

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });

  if (pageName === 'timetable') {
    renderTimetable();
  }
}

// Main navigation buttons.
document.querySelectorAll('.nav-btn[data-page]').forEach(button => {
  button.addEventListener('click', () => {
    switchPage(button.dataset.page);
  });
});

// Buttons that take users to other pages.
document.querySelectorAll('[data-go]').forEach(button => {
  button.addEventListener('click', () => {
    switchPage(button.dataset.go);
  });
});

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {
  const total = data.tasks.length;

  const completed = data.tasks.filter(task => task.done).length;

  const remaining = total - completed;

  const percentage = total
    ? Math.round((completed / total) * 100)
    : 0;

  document.getElementById('statTotal').textContent = total;

  document.getElementById('statCompleted').textContent = completed;

  document.getElementById('statRemaining').textContent = remaining;

  // Count unique days that have at least one log entry.
  const loggedDays = new Set(
    data.logs.map(log => log.date)
  ).size;

  document.getElementById('statDaysLogged').textContent = loggedDays;

  document.getElementById('progressPercent').textContent =
    `${percentage}%`;

  document
    .getElementById('progressRing')
    .style.setProperty('--progress', `${percentage}%`);

  document.getElementById('progressTitle').textContent =
    total === 0
      ? 'A fresh start'
      : percentage === 100
        ? 'All done. Great work!'
        : `${remaining} ${remaining === 1 ? 'task' : 'tasks'} to go`;

  document.getElementById('progressText').textContent =
    total === 0
      ? 'Add a task to start tracking your progress.'
      : `${completed} of ${total} tasks completed.`;

  document.getElementById('progressLabel').textContent =
    total === 0
      ? 'Getting started'
      : `${percentage}% complete`;

  const taskContainer = document.getElementById('dashboardTasks');

  const upcoming = data.tasks
    .filter(task => !task.done)
    .slice(0, 5);

  if (!upcoming.length) {
    taskContainer.innerHTML = `
      <div class="empty">
        <div class="empty-icon">✓</div>
        <strong>Nothing waiting here</strong>
        <p>Add a task or enjoy your free time.</p>
      </div>
    `;
  } else {
    taskContainer.innerHTML = upcoming.map(task => `
      <div class="task-row">
        <label class="check-wrap">
          <input
            type="checkbox"
            data-task-check="${task.id}"
            aria-label="Complete ${escapeHTML(task.title)}"
          >
        </label>

        <div class="task-main">
          <div class="task-name">${escapeHTML(task.title)}</div>

          <div class="task-meta">
            <span>${escapeHTML(task.subject)}</span>
            <span>·</span>
            <span>${escapeHTML(task.duration)}</span>
          </div>
        </div>

        <span class="tag ${task.priority === 'High' ? 'orange' : 'blue'}">
          ${escapeHTML(task.priority)}
        </span>
      </div>
    `).join('');
  }

  taskContainer
    .querySelectorAll('[data-task-check]')
    .forEach(input => {
      input.addEventListener('change', () => {
        toggleTask(input.dataset.taskCheck);
      });
    });

  renderExam();
  renderDashboardSchedule();
}

// ==========================================
// EXAM COUNTDOWN
// ==========================================

function renderExam() {
  const display = document.getElementById('examDisplay');

  const nameInput = document.getElementById('examName');

  const dateInput = document.getElementById('examDate');

  if (data.exam && data.exam.date) {
    nameInput.value = data.exam.name || '';

    dateInput.value = data.exam.date;

    const examDate = new Date(`${data.exam.date}T00:00:00`);

    const todayDate = new Date(`${localDate(today)}T00:00:00`);

    const days = Math.round(
      (examDate - todayDate) / 86400000
    );

    let label;

    if (days > 1) {
      label = `${days} days to go`;
    } else if (days === 1) {
      label = '1 day to go';
    } else if (days === 0) {
      label = 'The day is here!';
    } else {
      label = `${Math.abs(days)} days ago`;
    }

    display.innerHTML = `
      <div class="exam-number">
        ${days < 0 ? 'Passed' : days}
      </div>

      <div class="muted small">
        ${escapeHTML(data.exam.name || 'Your exam')} · ${escapeHTML(label)}
      </div>
    `;

  } else {
    nameInput.value = '';
    dateInput.value = '';

    display.innerHTML = `
      <div class="exam-number">—</div>
      <div class="muted small">
        Set an exam date below to begin.
      </div>
    `;
  }
}

// ==========================================
// TODAY'S TIMETABLE
// ==========================================

function renderDashboardSchedule() {
  const container = document.getElementById('dashboardSchedule');

  const todayName = DAYS[(today.getDay() + 6) % 7];

  const items = data.schedule
    .filter(item => item.day === todayName)
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 4);

  if (!items.length) {
    container.innerHTML = `
      <div class="empty" style="padding:19px 8px">
        <div class="empty-icon">▦</div>
        <strong>No sessions planned for today</strong>
        <p>Add a session to your timetable.</p>
      </div>
    `;

    return;
  }

  container.innerHTML = items.map(item => `
    <div class="schedule-mini">
      <time>${escapeHTML(formatTime(item.time))}</time>
      <div class="schedule-line"></div>

      <div>
        <strong>${escapeHTML(item.title)}</strong>
        <span>
          ${escapeHTML(item.subject)} · ${escapeHTML(item.duration)} min
        </span>
      </div>
    </div>
  `).join('');
}

// ==========================================
// TASK MANAGEMENT
// ==========================================

// Mark a task complete or incomplete.
function toggleTask(id) {
  data.tasks = data.tasks.map(task =>
    String(task.id) === String(id)
      ? { ...task, done: !task.done }
      : task
  );

  saveData();
  renderAll();
}

// Display and filter tasks.
function renderTasks() {
  const query = document
    .getElementById('taskSearch')
    .value
    .trim()
    .toLowerCase();

  const status = document.getElementById('taskFilter').value;

  const subject = document.getElementById('subjectFilter').value;

  let tasks = [...data.tasks];

  if (status === 'active') {
    tasks = tasks.filter(task => !task.done);
  }

  if (status === 'done') {
    tasks = tasks.filter(task => task.done);
  }

  if (subject !== 'all') {
    tasks = tasks.filter(task => task.subject === subject);
  }

  if (query) {
    tasks = tasks.filter(task =>
      `${task.title} ${task.subject}`
        .toLowerCase()
        .includes(query)
    );
  }

  document.getElementById('taskCountLine').textContent =
    `${data.tasks.length} total · ${data.tasks.filter(task => task.done).length} completed`;

  const list = document.getElementById('taskPageList');

  if (!tasks.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">☷</div>
        <strong>No matching tasks</strong>
        <p>Try changing your filters or add a new task above.</p>
      </div>
    `;

    return;
  }

  list.innerHTML = tasks.map(task => `
    <div class="card task-item">
      <label class="check-wrap">
        <input
          type="checkbox"
          data-task-check="${task.id}"
          ${task.done ? 'checked' : ''}
          aria-label="Complete ${escapeHTML(task.title)}"
        >
      </label>

      <div class="task-main">
        <div class="task-name ${task.done ? 'done' : ''}">
          ${escapeHTML(task.title)}
        </div>

        <div class="task-meta">
          <span>${escapeHTML(task.subject)}</span>
          <span>·</span>
          <span>${escapeHTML(task.duration)}</span>
          <span>·</span>
          <span class="task-date">${escapeHTML(formatDate(task.due))}</span>
        </div>
      </div>

      <span class="tag ${
        task.priority === 'High'
          ? 'orange'
          : task.priority === 'Low'
            ? ''
            : 'blue'
      }">
        ${escapeHTML(task.priority)}
      </span>

      <button
        class="icon-btn"
        data-delete-task="${task.id}"
        aria-label="Delete task"
      >×</button>
    </div>
  `).join('');

  list.querySelectorAll('[data-task-check]').forEach(input => {
    input.addEventListener('change', () => {
      toggleTask(input.dataset.taskCheck);
    });
  });

  list.querySelectorAll('[data-delete-task]').forEach(button => {
    button.addEventListener('click', () => {
      data.tasks = data.tasks.filter(
        task => String(task.id) !== String(button.dataset.deleteTask)
      );

      saveData();
      renderAll();
      showToast('Task deleted.');
    });
  });
}

// Add a new task.
document.getElementById('taskForm').addEventListener('submit', event => {
  event.preventDefault();

  const title = document.getElementById('taskTitle').value.trim();

  if (!title) return;

  data.tasks.unshift({
    id: Date.now(),
    title,
    subject: document.getElementById('taskSubject').value,
    due: document.getElementById('taskDue').value,
    duration: document.getElementById('taskDuration').value,
    priority: document.getElementById('taskPriority').value,
    done: false
  });

  saveData();

  event.target.reset();

  renderAll();

  showToast('Task added to your list.');
});

// Task search and filters.
['taskSearch', 'taskFilter', 'subjectFilter'].forEach(id => {
  document.getElementById(id).addEventListener(
    id === 'taskSearch' ? 'input' : 'change',
    renderTasks
  );
});

// ==========================================
// EXAM FORM
// ==========================================

document.getElementById('examForm').addEventListener('submit', event => {
  event.preventDefault();

  const name = document.getElementById('examName').value.trim();

  const date = document.getElementById('examDate').value;

  if (!date) {
    showToast('Choose an exam date first.');
    return;
  }

  data.exam = {
    name: name || 'Upcoming exam',
    date
  };

  saveData();

  renderExam();

  showToast('Exam countdown saved.');
});

// Clear exam countdown.
document.getElementById('clearExam').addEventListener('click', () => {
  data.exam = null;

  saveData();

  renderExam();

  showToast('Exam countdown cleared.');
});

// ==========================================
// STUDY LOG — daily entries & yearly history
// ==========================================

// Fill the year filter with every year found in the log.
function renderLogYearFilter() {
  const select = document.getElementById('logYearFilter');

  const current = select.value;

  const years = [...new Set(
    data.logs.map(log => log.date.slice(0, 4))
  )].sort().reverse();

  select.innerHTML =
    '<option value="all">All years</option>' +
    years.map(year =>
      `<option value="${escapeHTML(year)}">${escapeHTML(year)}</option>`
    ).join('');

  if ([...select.options].some(option => option.value === current)) {
    select.value = current;
  }
}

// Count consecutive days with at least one entry, ending today (or yesterday).
function calculateStreak() {
  const daysWithLogs = new Set(data.logs.map(log => log.date));

  if (!daysWithLogs.size) return 0;

  const cursor = new Date();

  // Allow the streak to count from yesterday if today is not logged yet.
  if (!daysWithLogs.has(localDate(cursor))) {
    cursor.setDate(cursor.getDate() - 1);

    if (!daysWithLogs.has(localDate(cursor))) {
      return 0;
    }
  }

  let streak = 0;

  while (daysWithLogs.has(localDate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

// Display the log entries, summary chips, and filters.
function renderLog() {
  renderLogYearFilter();

  const year = document.getElementById('logYearFilter').value;

  const month = document.getElementById('logMonthFilter').value;

  let logs = [...data.logs].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  if (year !== 'all') {
    logs = logs.filter(log => log.date.startsWith(year));
  }

  if (month !== 'all') {
    logs = logs.filter(
      log => String(new Date(`${log.date}T00:00:00`).getMonth()) === month
    );
  }

  document.getElementById('logCountLine').textContent =
    `${logs.length} ${logs.length === 1 ? 'entry' : 'entries'} shown · ${data.logs.length} total`;

  // Summary chips for what is currently being viewed.
  const summary = document.getElementById('logSummary');

  if (!data.logs.length) {
    summary.innerHTML = '';
  } else {
    const totalMinutes = logs.reduce(
      (sum, log) => sum + (Number(log.minutes) || 0),
      0
    );

    const hours = Math.floor(totalMinutes / 60);

    const minutes = totalMinutes % 60;

    const timeText = hours
      ? `${hours}h ${minutes}m studied`
      : `${minutes} min studied`;

    const bySubject = {};

    logs.forEach(log => {
      bySubject[log.subject] =
        (bySubject[log.subject] || 0) + (Number(log.minutes) || 0);
    });

    const topSubject = Object.entries(bySubject).sort(
      (a, b) => b[1] - a[1]
    )[0];

    const streak = calculateStreak();

    summary.innerHTML = `
      <span class="log-chip">✎ ${logs.length} ${logs.length === 1 ? 'entry' : 'entries'}</span>
      <span class="log-chip green">◷ ${escapeHTML(timeText)}</span>
      <span class="log-chip orange">✦ ${streak} day${streak === 1 ? '' : 's'} streak</span>
      ${
        topSubject
          ? `<span class="log-chip plain">▤ Most studied: ${escapeHTML(topSubject[0])}</span>`
          : ''
      }
    `;
  }

  const list = document.getElementById('logList');

  if (!logs.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">✎</div>
        <strong>No log entries here yet</strong>
        <p>Save your first entry above — even 15 minutes counts.</p>
      </div>
    `;

    return;
  }

  list.innerHTML = logs.map(log => {
    const entryDate = new Date(`${log.date}T00:00:00`);

    const dayNumber = entryDate.getDate();

    const monthName = MONTHS[entryDate.getMonth()].slice(0, 3);

    const moodClass =
      log.mood === 'Good'
        ? 'green'
        : log.mood === 'Hard'
          ? 'orange'
          : 'blue';

    return `
      <div class="card log-item">
        <div class="log-date">
          <strong>${dayNumber}</strong>
          <span>${monthName} ${entryDate.getFullYear()}</span>
        </div>

        <div class="task-main">
          <div class="task-name">${escapeHTML(log.text)}</div>

          <div class="task-meta">
            <span>${escapeHTML(log.subject)}</span>
            <span>·</span>
            <span>${escapeHTML(String(log.minutes))} min</span>
            <span>·</span>
            <span class="tag ${moodClass}">${escapeHTML(log.mood)}</span>
          </div>
        </div>

        <button
          class="icon-btn"
          data-delete-log="${log.id}"
          aria-label="Delete log entry"
        >×</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-delete-log]').forEach(button => {
    button.addEventListener('click', () => {
      data.logs = data.logs.filter(
        log => String(log.id) !== String(button.dataset.deleteLog)
      );

      saveData();

      renderLog();
      renderDashboard();

      showToast('Log entry deleted.');
    });
  });
}

// Add a new log entry.
document.getElementById('logForm').addEventListener('submit', event => {
  event.preventDefault();

  const date = document.getElementById('logDate').value;

  const text = document.getElementById('logText').value.trim();

  const minutes = Number(document.getElementById('logMinutes').value);

  if (!date || !text || !minutes || minutes < 1) {
    showToast('Fill in the date, what you studied, and the time.');
    return;
  }

  data.logs.unshift({
    id: Date.now(),
    date,
    subject: document.getElementById('logSubject').value,
    minutes,
    mood: document.getElementById('logMood').value,
    text
  });

  saveData();

  document.getElementById('logText').value = '';
  document.getElementById('logMinutes').value = '';

  renderLog();
  renderDashboard();

  showToast('Saved to your study log.');
});

// Log year and month filters.
['logYearFilter', 'logMonthFilter'].forEach(id => {
  document.getElementById(id).addEventListener('change', renderLog);
});

// ==========================================
// WEEKLY TIMETABLE
// ==========================================

function renderTimetable() {
  const tabs = document.getElementById('dayTabs');

  tabs.innerHTML = DAYS.map(day => `
    <button
      class="day-tab ${day === selectedDay ? 'active' : ''}"
      data-day="${day}"
    >
      ${day.slice(0, 3)}
    </button>
  `).join('');

  tabs.querySelectorAll('[data-day]').forEach(button => {
    button.addEventListener('click', () => {
      selectedDay = button.dataset.day;
      renderTimetable();
    });
  });

  const container = document.getElementById('daySchedule');

  const items = data.schedule
    .filter(item => item.day === selectedDay)
    .sort((a, b) => a.time.localeCompare(b.time));

  if (!items.length) {
    container.innerHTML = `
      <div class="empty">
        <div class="empty-icon">▦</div>
        <strong>No study sessions planned</strong>
        <p>Add one using the form on the left.</p>
      </div>
    `;

    return;
  }

  container.innerHTML = items.map(item => `
    <div class="card timetable-item">
      <div class="timetable-time">
        ${escapeHTML(formatTime(item.time))}
      </div>

      <div class="timetable-color"></div>

      <div>
        <strong>${escapeHTML(item.title)}</strong>
        <span>
          ${escapeHTML(item.subject)} · ${escapeHTML(item.duration)} minutes
        </span>
      </div>

      <button
        class="icon-btn"
        data-delete-session="${item.id}"
        aria-label="Delete session"
      >×</button>
    </div>
  `).join('');

  container.querySelectorAll('[data-delete-session]').forEach(button => {
    button.addEventListener('click', () => {
      data.schedule = data.schedule.filter(
        item => String(item.id) !== String(button.dataset.deleteSession)
      );

      saveData();

      renderTimetable();
      renderDashboard();

      showToast('Study session removed.');
    });
  });
}

// Add a timetable session.
document.getElementById('scheduleForm').addEventListener('submit', event => {
  event.preventDefault();

  const title = document.getElementById('scheduleTitle').value.trim();

  if (!title) return;

  data.schedule.push({
    id: Date.now(),
    title,
    subject: document.getElementById('scheduleSubject').value,
    day: document.getElementById('scheduleDay').value,
    time: document.getElementById('scheduleTime').value,
    duration: document.getElementById('scheduleLength').value
  });

  saveData();

  event.target.reset();

  document.getElementById('scheduleTime').value = '16:00';

  selectedDay = data.schedule[data.schedule.length - 1].day;

  renderTimetable();
  renderDashboard();

  showToast('Session added to your timetable.');
});

// ==========================================
// STUDY RESOURCES
// ==========================================

function renderResources() {
  const query = document
    .getElementById('resourceSearch')
    .value
    .trim()
    .toLowerCase();

  const subject = document.getElementById('resourceFilter').value;

  let resources = [...data.resources];

  if (subject !== 'all') {
    resources = resources.filter(
      resource => resource.subject === subject
    );
  }

  if (query) {
    resources = resources.filter(resource =>
      `${resource.title} ${resource.subject} ${resource.notes}`
        .toLowerCase()
        .includes(query)
    );
  }

  document.getElementById('resourceCountLine').textContent =
    `${data.resources.length} saved ${
      data.resources.length === 1 ? 'resource' : 'resources'
    }`;

  const list = document.getElementById('resourceList');

  if (!resources.length) {
    list.innerHTML = `
      <div class="empty" style="grid-column:1/-1">
        <div class="empty-icon">▤</div>
        <strong>Your library is waiting</strong>
        <p>Save a website, class note, or useful study link above.</p>
      </div>
    `;

    return;
  }

  list.innerHTML = resources.map(resource => {
    const url = safeExternalUrl(resource.url);

    return `
      <article class="card resource-card">
        <div class="resource-symbol">▤</div>

        <div class="resource-copy">
          <strong>${escapeHTML(resource.title)}</strong>

          <span class="tag blue" style="margin-top:6px">
            ${escapeHTML(resource.subject)}
          </span>

          ${
            resource.notes
              ? `<p>${escapeHTML(resource.notes)}</p>`
              : ''
          }

          ${
            url
              ? `<a class="resource-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">Open resource ↗</a>`
              : '<p>No link added</p>'
          }
        </div>

        <button
          class="icon-btn"
          data-delete-resource="${resource.id}"
          aria-label="Delete resource"
        >×</button>
      </article>
    `;
  }).join('');

  list.querySelectorAll('[data-delete-resource]').forEach(button => {
    button.addEventListener('click', () => {
      data.resources = data.resources.filter(
        resource => String(resource.id) !== String(button.dataset.deleteResource)
      );

      saveData();

      renderResources();
      renderDashboard();

      showToast('Resource deleted.');
    });
  });
}

// Add a new study resource.
document.getElementById('resourceForm').addEventListener('submit', event => {
  event.preventDefault();

  const title = document.getElementById('resourceTitle').value.trim();

  const rawUrl = document.getElementById('resourceUrl').value.trim();

  if (!title) return;

  if (rawUrl && !safeExternalUrl(rawUrl)) {
    showToast('Please enter a valid http:// or https:// link.');
    return;
  }

  data.resources.unshift({
    id: Date.now(),
    title,
    subject: document.getElementById('resourceSubject').value,
    url: rawUrl,
    notes: document.getElementById('resourceNotes').value.trim()
  });

  saveData();

  event.target.reset();

  renderResources();
  renderDashboard();

  showToast('Resource saved to your library.');
});

// Resource search and filters.
['resourceSearch', 'resourceFilter'].forEach(id => {
  document.getElementById(id).addEventListener(
    id === 'resourceSearch' ? 'input' : 'change',
    renderResources
  );
});

// ==========================================
// POMODORO FOCUS TIMER
// ==========================================

const timerModes = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60
};

let currentMode = 'focus';

let remainingSeconds = timerModes.focus;

let timerInterval = null;

let timerRunning = false;

let endTimestamp = null;

function renderTimer() {
  const mins = Math.floor(remainingSeconds / 60)
    .toString()
    .padStart(2, '0');

  const secs = (remainingSeconds % 60)
    .toString()
    .padStart(2, '0');

  document.getElementById('timerTime').textContent =
    `${mins}:${secs}`;

  const percent =
    (remainingSeconds / timerModes[currentMode]) * 100;

  document
    .getElementById('timerCircle')
    .style.setProperty('--timer-progress', `${percent}%`);

  document.getElementById('timerCaption').textContent =
    currentMode === 'focus'
      ? 'Time to focus'
      : 'Time for a break';

  document.getElementById('timerStart').textContent =
    timerRunning
      ? 'Pause timer'
      : remainingSeconds === 0
        ? 'Start again'
        : 'Start focus';

  document.getElementById('timerStatus').textContent =
    timerRunning
      ? 'Timer is running. Stay with one task.'
      : 'Your timer is ready when you are.';
}

function pauseTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
  }

  timerInterval = null;
  timerRunning = false;
  endTimestamp = null;

  renderTimer();
}

function startTimer() {
  if (timerRunning) {
    pauseTimer();
    return;
  }

  if (remainingSeconds <= 0) {
    remainingSeconds = timerModes[currentMode];
  }

  timerRunning = true;

  endTimestamp = Date.now() + remainingSeconds * 1000;

  renderTimer();

  timerInterval = setInterval(() => {
    remainingSeconds = Math.max(
      0,
      Math.ceil((endTimestamp - Date.now()) / 1000)
    );

    if (remainingSeconds <= 0) {
      pauseTimer();

      document.getElementById('timerStatus').textContent =
        'Session complete. Take a moment before the next one.';

      showToast(
        currentMode === 'focus'
          ? 'Focus session complete. Time for a break!'
          : 'Break finished. Ready when you are.'
      );

    } else {
      renderTimer();
    }
  }, 250);
}

// Switch timer modes.
document.querySelectorAll('[data-mode]').forEach(button => {
  button.addEventListener('click', () => {
    pauseTimer();

    currentMode = button.dataset.mode;

    remainingSeconds = timerModes[currentMode];

    document.querySelectorAll('[data-mode]').forEach(item => {
      item.classList.toggle('active', item === button);
    });

    renderTimer();
  });
});

// Start or pause timer.
document.getElementById('timerStart').addEventListener('click', startTimer);

// Reset timer.
document.getElementById('timerReset').addEventListener('click', () => {
  pauseTimer();

  remainingSeconds = timerModes[currentMode];

  renderTimer();

  showToast('Timer reset.');
});

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

function renderAll() {
  renderDashboard();
  renderTasks();
  renderLog();
  renderResources();
  renderTimetable();
}

// Display today's date.
const dateText = today.toLocaleDateString(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});

document.getElementById('topDate').textContent = dateText;

document.getElementById('bannerDate').textContent = dateText;

// Prevent selecting past dates.
document.getElementById('taskDue').min = localDate(today);

document.getElementById('examDate').min = localDate(today);

// Study log: default to today, no future dates.
document.getElementById('logDate').value = localDate(today);

document.getElementById('logDate').max = localDate(today);

// Start the website.
renderAll();

renderTimer();
