const defaultLightBg = '#f4f1de';
const defaultDarkBg = '#141622';
const priorityRank = { high: 3, medium: 2, low: 1 };
const validStatuses = ['Not started', 'In progress', 'Pending', 'Completed'];
const validMoods = ['happy', 'sad', 'angry', 'anxious', 'calm', 'excited'];

const moodLabels = {
  happy: ':) Happy',
  sad: ':( Sad',
  angry: ':{ Angry',
  anxious: ':S Anxious',
  calm: ':| Calm',
  excited: ':D Excited'
};

const moodColors = {
  happy: '#66bb6a',
  sad: '#42a5f5',
  angry: '#ef5350',
  anxious: '#ffa726',
  calm: '#26c6da',
  excited: '#ab47bc'
};

const statusClassMap = {
  'Not started': 'status-ns',
  'In progress': 'status-ip',
  Pending: 'status-pn',
  Completed: 'status-cp'
};

function getToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDate(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

function getDayDiff(dueStr, todayStr) {
  const [y1, m1, d1] = dueStr.split('-').map(Number);
  const [y2, m2, d2] = todayStr.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t1 - t2) / 86400000);
}

function getUrgency(task, todayStr) {
  if (!task.dueDate) return { key: 'none', label: '', cls: 'urg-none' };
  if (task.done) return { key: 'done', label: `Due ${task.dueDate}`, cls: 'urg-none' };
  const diff = getDayDiff(task.dueDate, todayStr);
  if (diff < 0) return { key: 'overdue', label: `OVERDUE (${task.dueDate})`, cls: 'urg-overdue' };
  if (diff <= 1) return { key: 'urgent', label: `URGENT (${task.dueDate})`, cls: 'urg-urgent' };
  return { key: 'upcoming', label: `UPCOMING (${task.dueDate})`, cls: 'urg-upcoming' };
}

function cleanTag(raw) {
  return String(raw || '')
    .replace(/#/g, '')
    .replace(/,/g, '')
    .trim()
    .toLowerCase();
}

function normalizeTasks(rawList, fallbackDate) {
  if (!Array.isArray(rawList)) return [];
  const today = fallbackDate || getToday();

  return rawList
    .filter((t) => t && typeof (t.title ?? t.text) === 'string' && (t.title ?? t.text).trim() !== '')
    .map((t, i) => {
      const done = Boolean(t.done || t.status === 'Completed');
      let status = validStatuses.includes(t.status) ? t.status : done ? 'Completed' : 'Not started';
      if (done) status = 'Completed';
      if (!done && status === 'Completed') status = 'Not started';

      let tags = [];
      if (Array.isArray(t.tags)) {
        tags = t.tags.map(cleanTag).filter(Boolean);
      } else if (typeof t.tag === 'string' && t.tag.trim()) {
        tags = [cleanTag(t.tag)].filter(Boolean);
      }
      tags = [...new Set(tags)];

      return {
        id: Number(t.id) || Date.now() + i,
        title: (t.title ?? t.text).trim(),
        notes: typeof t.notes === 'string' ? t.notes.trim() : '',
        date: typeof t.date === 'string' && t.date ? t.date : today,
        dueDate: typeof t.dueDate === 'string' ? t.dueDate : '',
        status,
        previousStatus:
          validStatuses.includes(t.previousStatus) && t.previousStatus !== 'Completed'
            ? t.previousStatus
            : status !== 'Completed'
              ? status
              : 'Not started',
        done,
        priority: ['low', 'medium', 'high'].includes(t.priority) ? t.priority : 'medium',
        tags
      };
    });
}

function normalizeDiaries(rawDiaries) {
  const result = {};
  if (!rawDiaries || typeof rawDiaries !== 'object') return result;

  Object.keys(rawDiaries).forEach((dateKey) => {
    const d = rawDiaries[dateKey];
    if (!d || typeof d !== 'object') return;
    result[dateKey] = {
      date: dateKey,
      title: typeof d.title === 'string' ? d.title : '',
      contentHtml: typeof d.contentHtml === 'string' ? d.contentHtml : '',
      contentText: typeof d.contentText === 'string' ? d.contentText : '',
      mood: validMoods.includes(d.mood) ? d.mood : '',
      isFavorite: Boolean(d.isFavorite),
      isLocked: Boolean(d.isLocked),
      password: typeof d.password === 'string' ? d.password : '',
      updatedAt: Number(d.updatedAt) || Date.now()
    };
  });
  return result;
}

function loadState() {
  let local = null;
  let win = null;

  try {
    local = JSON.parse(localStorage.getItem('ilrlPixelState'));
  } catch {}

  try {
    if (window.name && window.name.startsWith('{')) {
      const parsed = JSON.parse(window.name);
      if (parsed && parsed.isIlrlPixel) win = parsed;
    }
  } catch {}

  let state = win && (!local || win.updatedAt > local.updatedAt) ? win : local;

  if (!state) {
    let oldState = null;
    try {
      oldState = JSON.parse(localStorage.getItem('pixelTodoState'));
    } catch {}

    let legacyTasks = [];
    try {
      legacyTasks = oldState?.tasks || JSON.parse(localStorage.getItem('tasks')) || [];
    } catch {}

    state = {
      isIlrlPixel: true,
      users: [],
      currentUser: '',
      selectedDate: getToday(),
      pendingFilter: null,
      userData: {},
      legacyTasks: normalizeTasks(legacyTasks, getToday()),
      bgColor: oldState?.bgColor || localStorage.getItem('bgColor') || '',
      darkMode: oldState ? Boolean(oldState.darkMode) : localStorage.getItem('darkMode') === 'true',
      fontSize: oldState?.fontSize || localStorage.getItem('fontSize') || 'normal',
      updatedAt: Date.now()
    };
  }

  state.isIlrlPixel = true;
  state.users = Array.isArray(state.users) ? state.users : [];
  state.currentUser = typeof state.currentUser === 'string' ? state.currentUser : '';
  state.selectedDate = typeof state.selectedDate === 'string' && state.selectedDate ? state.selectedDate : getToday();
  state.userData = state.userData && typeof state.userData === 'object' ? state.userData : {};
  state.darkMode = Boolean(state.darkMode);
  state.fontSize = ['small', 'normal', 'large'].includes(state.fontSize) ? state.fontSize : 'normal';
  state.bgColor = state.bgColor || (state.darkMode ? defaultDarkBg : defaultLightBg);

  Object.keys(state.userData).forEach((u) => {
    state.userData[u] = {
      tasks: normalizeTasks(state.userData[u]?.tasks || [], state.selectedDate),
      diaries: normalizeDiaries(state.userData[u]?.diaries || {})
    };
  });

  const raw = JSON.stringify(state);
  localStorage.setItem('ilrlPixelState', raw);
  window.name = raw;
  return state;
}

const appState = loadState();
let editingId = null;
let draggedId = null;
let undoSnapshot = null;
let undoTimer = null;

function saveState() {
  appState.updatedAt = Date.now();
  const raw = JSON.stringify(appState);
  localStorage.setItem('ilrlPixelState', raw);
  window.name = raw;
}

function getUserStore() {
  const user = appState.currentUser;
  if (!appState.userData[user]) {
    appState.userData[user] = { tasks: [], diaries: {} };
  }
  return appState.userData[user];
}

function getAllUserTags() {
  const { tasks } = getUserStore();
  const set = new Set();
  tasks.forEach((t) => t.tags.forEach((tag) => set.add(tag)));
  return [...set].sort();
}

function applyTheme() {
  document.body.classList.toggle('dark', appState.darkMode);
  document.body.style.backgroundColor = appState.bgColor;
  document.body.classList.remove('size-small', 'size-normal', 'size-large');
  document.body.classList.add(`size-${appState.fontSize}`);
}

function updateHeaderUI() {
  const meta = document.getElementById('header-meta');
  if (!meta || !appState.currentUser) return;
  const left = getUserStore().tasks.filter((t) => !t.done).length;
  const countText = left === 1 ? '1 active task' : `${left} active tasks`;
  meta.textContent = `${appState.currentUser}  |  ${countText}`;
}

function logOut() {
  appState.currentUser = '';
  saveState();
  window.location.href = 'login.html';
}

function createSelect(options, selectedValue, className) {
  const select = document.createElement('select');
  select.className = className;
  options.forEach((opt) => {
    const option = document.createElement('option');
    option.value = opt.value;
    option.textContent = opt.label;
    if (opt.value === selectedValue) option.selected = true;
    select.appendChild(option);
  });
  return select;
}

function setTaskStatus(task, newStatus) {
  if (newStatus === 'Completed') {
    if (task.status !== 'Completed') task.previousStatus = task.status;
    task.status = 'Completed';
    task.done = true;
  } else {
    task.status = newStatus;
    task.previousStatus = newStatus;
    task.done = false;
  }
}

function setupTaskUndo(onRestore) {
  const undoBar = document.getElementById('undo-bar');
  const undoText = document.getElementById('undo-text');
  const undoBtn = document.getElementById('undo-btn');
  if (!undoBar || !undoBtn) return () => {};

  undoBtn.addEventListener('click', () => {
    if (!undoSnapshot) return;
    getUserStore().tasks = undoSnapshot;
    undoSnapshot = null;
    clearTimeout(undoTimer);
    undoBar.classList.add('hidden');
    saveState();
    onRestore();
  });

  return (message, snapshot) => {
    undoSnapshot = snapshot;
    undoText.textContent = message;
    undoBar.classList.remove('hidden');
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      undoBar.classList.add('hidden');
      undoSnapshot = null;
    }, 6000);
  };
}

function cloneTasks(list) {
  return list.map((t) => ({ ...t, tags: [...t.tags] }));
}

function renderTaskList(listEl, visibleTasks, options) {
  const { allowReorder, showDateBadge, refresh, showUndo } = options;
  const store = getUserStore();
  listEl.innerHTML = '';
  const today = getToday();

  visibleTasks.forEach((task, visIndex) => {
    const li = document.createElement('li');
    li.draggable = Boolean(allowReorder && editingId !== task.id);
    if (task.done) li.classList.add('done');

    if (allowReorder) {
      li.addEventListener('dragstart', () => {
        draggedId = task.id;
        li.classList.add('dragging');
      });

      li.addEventListener('dragend', () => {
        draggedId = null;
        li.classList.remove('dragging');
        listEl.querySelectorAll('li').forEach((item) => item.classList.remove('drag-over'));
      });

      li.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (draggedId !== task.id) li.classList.add('drag-over');
      });

      li.addEventListener('dragleave', () => {
        li.classList.remove('drag-over');
      });

      li.addEventListener('drop', (e) => {
        e.preventDefault();
        li.classList.remove('drag-over');
        if (draggedId === null || draggedId === task.id) return;

        const fromIndex = store.tasks.findIndex((t) => t.id === draggedId);
        const toIndex = store.tasks.findIndex((t) => t.id === task.id);
        if (fromIndex === -1 || toIndex === -1) return;

        const [moved] = store.tasks.splice(fromIndex, 1);
        store.tasks.splice(toIndex, 0, moved);
        saveState();
        refresh();
      });
    }

    const left = document.createElement('div');
    left.className = 'task-left';

    if (allowReorder) {
      const handle = document.createElement('span');
      handle.className = 'drag-handle';
      handle.textContent = '::';
      handle.title = 'Drag to reorder';
      left.appendChild(handle);
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = task.done;
    checkbox.ariaLabel = `Mark "${task.title}" complete`;
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        setTaskStatus(task, 'Completed');
      } else {
        setTaskStatus(task, task.previousStatus || 'Not started');
      }
      saveState();
      refresh();
    });
    left.appendChild(checkbox);

    const body = document.createElement('div');
    body.className = 'task-body';

    if (editingId === task.id) {
      const editTitle = document.createElement('input');
      editTitle.type = 'text';
      editTitle.className = 'edit-input';
      editTitle.value = task.title;
      editTitle.placeholder = 'Task title';

      const editNotes = document.createElement('input');
      editNotes.type = 'text';
      editNotes.className = 'edit-input';
      editNotes.value = task.notes;
      editNotes.placeholder = 'Notes (optional)';

      const editTags = document.createElement('input');
      editTags.type = 'text';
      editTags.className = 'edit-input';
      editTags.value = task.tags.join(', ');
      editTags.placeholder = 'Tags separated by commas';

      const editOptions = document.createElement('div');
      editOptions.className = 'edit-options';

      const makeEditField = (labelText, control) => {
        const wrap = document.createElement('label');
        wrap.className = 'edit-field';
        const cap = document.createElement('span');
        cap.textContent = labelText;
        wrap.appendChild(cap);
        wrap.appendChild(control);
        return wrap;
      };

      const editEntryDate = document.createElement('input');
      editEntryDate.type = 'date';
      editEntryDate.value = task.date;

      const editDate = document.createElement('input');
      editDate.type = 'date';
      editDate.value = task.dueDate;

      const editStatus = createSelect(
        validStatuses.map((s) => ({ value: s, label: s })),
        task.status,
        'edit-status'
      );

      const editPriority = createSelect(
        [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' }
        ],
        task.priority,
        'edit-priority'
      );

      editOptions.appendChild(makeEditField('TASK DATE', editEntryDate));
      editOptions.appendChild(makeEditField('DUE DATE', editDate));
      editOptions.appendChild(makeEditField('STATUS', editStatus));
      editOptions.appendChild(makeEditField('PRIORITY', editPriority));

      const finishEdit = () => {
        const newTitle = editTitle.value.trim();
        if (newTitle) {
          task.title = newTitle;
          task.notes = editNotes.value.trim();
          task.date = editEntryDate.value || task.date;
          task.dueDate = editDate.value;
          task.priority = editPriority.value;
          task.tags = [
            ...new Set(
              editTags.value
                .split(',')
                .map(cleanTag)
                .filter(Boolean)
            )
          ];
          setTaskStatus(task, editStatus.value);
        }
        editingId = null;
        saveState();
        refresh();
      };

      const cancelEdit = () => {
        editingId = null;
        refresh();
      };

      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
          e.preventDefault();
          finishEdit();
        }
        if (e.key === 'Escape') cancelEdit();
      });

      body.appendChild(editTitle);
      body.appendChild(editNotes);
      body.appendChild(editTags);
      body.appendChild(editOptions);
      left.appendChild(body);
      setTimeout(() => editTitle.focus(), 0);

      const actions = document.createElement('div');
      actions.className = 'task-actions';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'save-btn';
      saveBtn.textContent = 'Save';
      saveBtn.addEventListener('click', finishEdit);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'cancel-btn';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', cancelEdit);

      actions.appendChild(saveBtn);
      actions.appendChild(cancelBtn);
      li.appendChild(left);
      li.appendChild(actions);
      listEl.appendChild(li);
      return;
    }

    const titleSpan = document.createElement('span');
    titleSpan.className = 'task-text';
    titleSpan.textContent = task.title;
    titleSpan.addEventListener('click', () => {
      if (task.done) {
        setTaskStatus(task, task.previousStatus || 'Not started');
      } else {
        setTaskStatus(task, 'Completed');
      }
      saveState();
      refresh();
    });
    body.appendChild(titleSpan);

    if (task.notes) {
      const notesP = document.createElement('p');
      notesP.className = 'task-notes';
      notesP.textContent = task.notes;
      body.appendChild(notesP);
    }

    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const statusBtn = document.createElement('button');
    statusBtn.type = 'button';
    statusBtn.className = `status-badge ${statusClassMap[task.status] || 'status-ns'}`;
    statusBtn.textContent = task.status;
    statusBtn.title = 'Click to cycle status';
    statusBtn.addEventListener('click', () => {
      const idx = validStatuses.indexOf(task.status);
      const nextStatus = validStatuses[(idx + 1) % validStatuses.length];
      setTaskStatus(task, nextStatus);
      saveState();
      refresh();
    });
    meta.appendChild(statusBtn);

    const prioBadge = document.createElement('span');
    prioBadge.className = `badge priority-${task.priority}`;
    prioBadge.textContent = task.priority.toUpperCase();
    meta.appendChild(prioBadge);

    const urg = getUrgency(task, today);
    if (urg.label) {
      const urgBadge = document.createElement('span');
      urgBadge.className = `badge ${urg.cls}`;
      urgBadge.textContent = urg.label;
      meta.appendChild(urgBadge);
    }

    if (showDateBadge) {
      const dayBadge = document.createElement('button');
      dayBadge.type = 'button';
      dayBadge.className = 'badge';
      dayBadge.style.boxShadow = 'none';
      dayBadge.textContent = task.date;
      dayBadge.title = 'Open Day View for this date';
      dayBadge.addEventListener('click', () => {
        appState.selectedDate = task.date;
        saveState();
        window.location.href = 'dashboard.html';
      });
      meta.appendChild(dayBadge);
    }

    task.tags.forEach((t) => {
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.textContent = `#${t}`;
      meta.appendChild(chip);
    });

    body.appendChild(meta);
    left.appendChild(body);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    if (allowReorder) {
      const swapWithVisible = (neighborIdx) => {
        const neighbor = visibleTasks[neighborIdx];
        if (!neighbor) return;
        const fromIdx = store.tasks.findIndex((t) => t.id === task.id);
        const toIdx = store.tasks.findIndex((t) => t.id === neighbor.id);
        if (fromIdx === -1 || toIdx === -1) return;
        const [moved] = store.tasks.splice(fromIdx, 1);
        store.tasks.splice(toIdx, 0, moved);
        saveState();
        refresh();
      };

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'move-btn';
      upBtn.textContent = '^';
      upBtn.title = 'Move up';
      upBtn.disabled = visIndex === 0;
      upBtn.addEventListener('click', () => swapWithVisible(visIndex - 1));

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'move-btn';
      downBtn.textContent = 'v';
      downBtn.title = 'Move down';
      downBtn.disabled = visIndex === visibleTasks.length - 1;
      downBtn.addEventListener('click', () => swapWithVisible(visIndex + 1));

      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
    }

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'edit-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      editingId = task.id;
      refresh();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'delete-btn';
    delBtn.textContent = 'X';
    delBtn.title = 'Delete task';
    delBtn.addEventListener('click', () => {
      const snapshot = cloneTasks(store.tasks);
      store.tasks = store.tasks.filter((t) => t.id !== task.id);
      saveState();
      refresh();
      if (showUndo) showUndo('Task deleted.', snapshot);
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(left);
    li.appendChild(actions);
    listEl.appendChild(li);
  });
}

/* 1. Login & Registration (login.html) */
function initLoginPage() {
  if (appState.currentUser) {
    window.location.href = 'index.html';
    return;
  }

  const tabSignIn = document.getElementById('tab-signin');
  const tabSignUp = document.getElementById('tab-signup');
  const signInForm = document.getElementById('signin-form');
  const signUpForm = document.getElementById('signup-form');
  const errBox = document.getElementById('auth-error');
  const noticeBox = document.getElementById('auth-notice');
  const showPassToggle = document.getElementById('show-pass-toggle');
  const guestBtn = document.getElementById('guest-btn');

  function showError(msg) {
    errBox.textContent = msg;
    errBox.classList.remove('hidden');
    noticeBox.classList.add('hidden');
  }

  function switchTab(mode) {
    errBox.classList.add('hidden');
    const isSignIn = mode === 'signin';
    tabSignIn.classList.toggle('active', isSignIn);
    tabSignUp.classList.toggle('active', !isSignIn);
    signInForm.classList.toggle('hidden', !isSignIn);
    signUpForm.classList.toggle('hidden', isSignIn);
  }

  if (appState.users.length === 0) {
    switchTab('signup');
  }

  tabSignIn.addEventListener('click', () => switchTab('signin'));
  tabSignUp.addEventListener('click', () => switchTab('signup'));

  showPassToggle.addEventListener('change', () => {
    const inputType = showPassToggle.checked ? 'text' : 'password';
    ['login-pass', 'reg-pass', 'reg-confirm'].forEach((id) => {
      document.getElementById(id).type = inputType;
    });
  });

  signInForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('login-user').value.trim();
    const password = document.getElementById('login-pass').value;

    if (!username) return showError('Please enter username.');
    if (!password) return showError('Please enter password.');

    const match = appState.users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password
    );

    if (!match) {
      document.getElementById('login-pass').value = '';
      return showError('Invalid username or password.');
    }

    appState.currentUser = match.username;
    saveState();
    window.location.href = 'index.html';
  });

  signUpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-user').value.trim();
    const password = document.getElementById('reg-pass').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (!username) return showError('Please enter a username.');
    if (!password) return showError('Please enter a password.');
    if (password.length < 6) return showError('Password must be at least 6 characters.');
    if (password !== confirm) return showError('Passwords do not match.');

    const exists = appState.users.some((u) => u.username.toLowerCase() === username.toLowerCase());
    if (exists) return showError('Username already exists.');

    appState.users.push({ username, password, createdAt: getToday() });

    const starterTasks =
      Array.isArray(appState.legacyTasks) && appState.legacyTasks.length > 0
        ? cloneTasks(appState.legacyTasks)
        : [];
    appState.legacyTasks = [];
    appState.userData[username] = { tasks: starterTasks, diaries: {} };
    appState.currentUser = username;
    saveState();
    window.location.href = 'index.html';
  });

  guestBtn.addEventListener('click', () => {
    const today = getToday();
    let guestUser = appState.users.find((u) => u.username.toLowerCase() === 'guest');
    if (!guestUser) {
      guestUser = { username: 'Guest', password: 'guestuser', createdAt: today };
      appState.users.push(guestUser);
      appState.userData.Guest = {
        tasks: normalizeTasks(
          [
            {
              id: Date.now(),
              title: 'Explore Bit by Bit calendar and daily dashboard',
              notes: 'Double-click any calendar date to view its tasks and diary.',
              date: today,
              dueDate: today,
              status: 'In progress',
              priority: 'high',
              tags: ['welcome', 'demo']
            },
            {
              id: Date.now() + 1,
              title: 'Try custom background colors in Settings',
              notes: '',
              date: today,
              dueDate: shiftDate(today, 2),
              status: 'Not started',
              priority: 'medium',
              tags: ['theme']
            },
            {
              id: Date.now() + 2,
              title: 'Write a daily journal reflection',
              notes: '',
              date: today,
              dueDate: '',
              status: 'Completed',
              done: true,
              priority: 'low',
              tags: ['journal']
            }
          ],
          today
        ),
        diaries: {
          [today]: {
            date: today,
            title: 'Welcome to Bit by Bit',
            contentHtml:
              'Taking life one small step at a time. Use <b>Tasks</b> to plan your day and <b>Diary</b> to log your mood and thoughts!',
            contentText:
              'Taking life one small step at a time. Use Tasks to plan your day and Diary to log your mood and thoughts!',
            mood: 'happy',
            isFavorite: true,
            isLocked: false,
            password: '',
            updatedAt: Date.now()
          }
        }
      };
    }

    appState.currentUser = guestUser.username;
    appState.selectedDate = today;
    saveState();
    window.location.href = 'index.html';
  });
}

/* 2. Monthly Calendar & Filter Drawer (index.html) */
function initCalendarPage() {
  const grid = document.getElementById('cal-grid');
  const monthLabel = document.getElementById('cal-month-label');
  const selectedLabel = document.getElementById('selected-date-label');
  const filterDrawer = document.getElementById('filter-drawer');
  const sidebarBtn = document.getElementById('sidebar-btn');
  const accTags = document.getElementById('acc-tags');

  const [initY, initM] = appState.selectedDate.split('-').map(Number);
  let viewYear = initY;
  let viewMonth = initM - 1;

  const monthNames = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ];

  function populateDynamicTags() {
    accTags.innerHTML = '';
    const tags = getAllUserTags();
    if (tags.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'small-note';
      empty.textContent = '(No #tags yet)';
      accTags.appendChild(empty);
      return;
    }

    tags.forEach((tag) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'acc-item';
      btn.textContent = `#${tag}`;
      btn.addEventListener('click', () => {
        appState.pendingFilter = { type: 'tag', value: tag };
        saveState();
        window.location.href = 'search.html';
      });
      accTags.appendChild(btn);
    });
  }

  function renderCalendar() {
    updateHeaderUI();
    populateDynamicTags();
    grid.innerHTML = '';
    monthLabel.textContent = `${monthNames[viewMonth]} ${viewYear}`;
    selectedLabel.textContent = `Selected: ${appState.selectedDate}`;

    const { tasks, diaries } = getUserStore();
    const today = getToday();
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const dt = new Date(viewYear, viewMonth - 1, prevMonthDays - i);
      cells.push({ dt, other: true });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ dt, other: false });
    }

    let nextDay = 1;
    while (cells.length < 42) {
      const dt = new Date(viewYear, viewMonth + 1, nextDay++);
      cells.push({ dt, other: true });
    }

    cells.forEach(({ dt, other }) => {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;

      const cell = document.createElement('div');
      cell.className = 'cal-day';
      if (other) cell.classList.add('other-month');
      if (dateStr === today) cell.classList.add('today');
      if (dateStr === appState.selectedDate) cell.classList.add('selected-day');

      const num = document.createElement('span');
      num.className = 'day-num';
      num.textContent = String(dt.getDate());
      cell.appendChild(num);

      const markers = document.createElement('div');
      markers.className = 'day-markers';

      const dayTasks = tasks.filter((t) => t.date === dateStr || t.dueDate === dateStr);
      if (dayTasks.length > 0) {
        const allDone = dayTasks.every((t) => t.done);
        const tBadge = document.createElement('span');
        tBadge.className = `day-tag ${allDone ? 'done-marker' : ''}`;
        tBadge.textContent = `${dayTasks.length}T`;
        markers.appendChild(tBadge);
      }

      const diary = diaries[dateStr];
      if (diary) {
        const dBadge = document.createElement('span');
        dBadge.className = 'day-tag diary-marker';
        dBadge.textContent = diary.isLocked ? 'LOCK' : diary.isFavorite ? 'D*' : 'D';
        markers.appendChild(dBadge);
      }

      cell.appendChild(markers);

      cell.addEventListener('click', () => {
        appState.selectedDate = dateStr;
        if (other) {
          viewYear = dt.getFullYear();
          viewMonth = dt.getMonth();
        }
        saveState();
        renderCalendar();
      });

      cell.addEventListener('dblclick', () => {
        appState.selectedDate = dateStr;
        saveState();
        window.location.href = 'dashboard.html';
      });

      grid.appendChild(cell);
    });
  }

  sidebarBtn.addEventListener('click', () => {
    const isHidden = filterDrawer.classList.toggle('hidden');
    sidebarBtn.classList.toggle('active', !isHidden);
  });

  document.querySelectorAll('.acc-item[data-ftype]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.pendingFilter = { type: btn.dataset.ftype, value: btn.dataset.fval };
      saveState();
      window.location.href = 'search.html';
    });
  });

  document.getElementById('prev-month').addEventListener('click', () => {
    viewMonth--;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear--;
    }
    renderCalendar();
  });

  document.getElementById('next-month').addEventListener('click', () => {
    viewMonth++;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear++;
    }
    renderCalendar();
  });

  document.getElementById('today-btn').addEventListener('click', () => {
    const today = getToday();
    appState.selectedDate = today;
    const [ty, tm] = today.split('-').map(Number);
    viewYear = ty;
    viewMonth = tm - 1;
    saveState();
    renderCalendar();
  });

  document.getElementById('open-day-btn').addEventListener('click', () => {
    window.location.href = 'dashboard.html';
  });

  document.getElementById('open-tasks-btn').addEventListener('click', () => {
    window.location.href = 'tasks.html';
  });

  document.getElementById('open-diary-btn').addEventListener('click', () => {
    window.location.href = 'diary.html';
  });

  renderCalendar();
}

/* 3. Unified Daily Dashboard (dashboard.html) */
function initDashboardPage() {
  const dateInput = document.getElementById('dash-date');
  const statDate = document.getElementById('stat-date');
  const statTasks = document.getElementById('stat-tasks');
  const statDiary = document.getElementById('stat-diary');
  const statMood = document.getElementById('stat-mood');

  const diaryEmpty = document.getElementById('dash-diary-empty');
  const diaryView = document.getElementById('dash-diary-view');
  const diaryTitle = document.getElementById('dash-diary-title');
  const diaryBadges = document.getElementById('dash-diary-badges');
  const diaryBody = document.getElementById('dash-diary-body');
  const unlockBox = document.getElementById('dash-unlock-box');
  const unlockPass = document.getElementById('dash-unlock-pass');
  const unlockBtn = document.getElementById('dash-unlock-btn');
  const unlockErr = document.getElementById('dash-unlock-err');

  const taskList = document.getElementById('todo-list');
  const tasksEmpty = document.getElementById('dash-tasks-empty');

  let sessionUnlocked = false;

  function refresh() {
    updateHeaderUI();
    const dateStr = appState.selectedDate;
    dateInput.value = dateStr;
    statDate.textContent = dateStr;

    const { tasks, diaries } = getUserStore();
    const dayTasks = tasks.filter((t) => t.date === dateStr || t.dueDate === dateStr);
    const pendingCount = dayTasks.filter((t) => !t.done).length;
    statTasks.textContent = pendingCount === 1 ? '1 Task' : `${pendingCount} Tasks`;

    if (dayTasks.length === 0) {
      taskList.innerHTML = '';
      tasksEmpty.classList.remove('hidden');
    } else {
      tasksEmpty.classList.add('hidden');
      renderTaskList(taskList, dayTasks, {
        allowReorder: false,
        showDateBadge: false,
        refresh,
        showUndo
      });
    }

    const entry = diaries[dateStr];
    diaryBadges.innerHTML = '';

    if (!entry) {
      statDiary.textContent = 'Empty';
      statMood.textContent = 'None';
      diaryEmpty.classList.remove('hidden');
      diaryView.classList.add('hidden');
      return;
    }

    diaryEmpty.classList.add('hidden');
    diaryView.classList.remove('hidden');

    if (entry.isFavorite) {
      const favBadge = document.createElement('span');
      favBadge.className = 'badge priority-medium';
      favBadge.textContent = '[*] FAVORITE';
      diaryBadges.appendChild(favBadge);
    }

    if (entry.isLocked && sessionUnlocked) {
      const relockBtn = document.createElement('button');
      relockBtn.type = 'button';
      relockBtn.textContent = 'Lock View';
      relockBtn.addEventListener('click', () => {
        sessionUnlocked = false;
        refresh();
      });
      diaryBadges.appendChild(relockBtn);
    }

    const editLink = document.createElement('a');
    editLink.href = 'diary.html';
    editLink.className = 'btn-link';
    editLink.textContent = 'Edit';
    diaryBadges.appendChild(editLink);

    const titleText = entry.title.trim() || 'Untitled Entry';

    if (entry.isLocked && !sessionUnlocked) {
      statDiary.textContent = 'Locked';
      statMood.textContent = '-';
      diaryTitle.textContent = `[LOCKED] ${titleText}`;
      diaryBody.classList.add('hidden');
      unlockBox.classList.remove('hidden');
    } else {
      statDiary.textContent = entry.isLocked ? 'Locked (Viewing)' : 'Unlocked';
      statMood.textContent = entry.mood ? moodLabels[entry.mood] : 'None';
      diaryTitle.textContent = titleText;
      unlockBox.classList.add('hidden');
      diaryBody.classList.remove('hidden');
      diaryBody.innerHTML = entry.contentHtml || '';
    }
  }

  unlockBtn.addEventListener('click', () => {
    const entry = getUserStore().diaries[appState.selectedDate];
    if (!entry) return;

    if (unlockPass.value === entry.password) {
      sessionUnlocked = true;
      unlockPass.value = '';
      unlockErr.classList.add('hidden');
      refresh();
    } else {
      unlockErr.classList.remove('hidden');
      unlockPass.value = '';
      unlockPass.focus();
    }
  });

  unlockPass.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') unlockBtn.click();
  });

  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    appState.selectedDate = dateInput.value;
    sessionUnlocked = false;
    unlockErr.classList.add('hidden');
    saveState();
    refresh();
  });

  document.getElementById('prev-day').addEventListener('click', () => {
    appState.selectedDate = shiftDate(appState.selectedDate, -1);
    sessionUnlocked = false;
    unlockErr.classList.add('hidden');
    saveState();
    refresh();
  });

  document.getElementById('next-day').addEventListener('click', () => {
    appState.selectedDate = shiftDate(appState.selectedDate, 1);
    sessionUnlocked = false;
    unlockErr.classList.add('hidden');
    saveState();
    refresh();
  });

  const showUndo = setupTaskUndo(refresh);
  refresh();
}

/* 4. Task List Page (tasks.html) */
function initTasksPage() {
  const scopeDateBtn = document.getElementById('scope-date-btn');
  const scopeAllBtn = document.getElementById('scope-all-btn');
  const taskDateInput = document.getElementById('task-date');
  const trashTasksBtn = document.getElementById('trash-tasks-btn');
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  const listEl = document.getElementById('todo-list');
  const emptyBox = document.getElementById('empty-box');
  const emptyMsg = document.getElementById('empty-msg');

  let scope = 'date';
  taskDateInput.value = appState.selectedDate;

  function getScopedTasks() {
    const { tasks } = getUserStore();
    if (scope === 'all') return tasks;
    return tasks.filter((t) => t.date === appState.selectedDate);
  }

  function refresh() {
    updateHeaderUI();
    taskDateInput.value = appState.selectedDate;
    taskDateInput.classList.toggle('hidden', scope === 'all');

    const visible = getScopedTasks();
    const total = visible.length;
    const doneCount = visible.filter((t) => t.done).length;
    const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    progressFill.style.width = `${percent}%`;
    progressText.textContent = `${doneCount}/${total} DONE (${percent}%)`;
    trashTasksBtn.disabled = total === 0;

    if (total === 0) {
      listEl.innerHTML = '';
      emptyMsg.textContent =
        scope === 'date' ? `No tasks logged for ${appState.selectedDate}.` : 'No tasks added yet.';
      emptyBox.classList.remove('hidden');
      return;
    }

    emptyBox.classList.add('hidden');
    renderTaskList(listEl, visible, {
      allowReorder: true,
      showDateBadge: scope === 'all',
      refresh,
      showUndo
    });
  }

  const showUndo = setupTaskUndo(refresh);

  scopeDateBtn.addEventListener('click', () => {
    scope = 'date';
    scopeDateBtn.classList.add('active');
    scopeAllBtn.classList.remove('active');
    refresh();
  });

  scopeAllBtn.addEventListener('click', () => {
    scope = 'all';
    scopeAllBtn.classList.add('active');
    scopeDateBtn.classList.remove('active');
    refresh();
  });

  taskDateInput.addEventListener('change', () => {
    if (!taskDateInput.value) return;
    appState.selectedDate = taskDateInput.value;
    saveState();
    refresh();
  });

  trashTasksBtn.addEventListener('click', () => {
    const store = getUserStore();
    const visible = getScopedTasks();
    if (visible.length === 0) return;

    const snapshot = cloneTasks(store.tasks);
    if (scope === 'all') {
      store.tasks = [];
    } else {
      store.tasks = store.tasks.filter((t) => t.date !== appState.selectedDate);
    }
    saveState();
    refresh();
    showUndo(`Cleared ${visible.length} task${visible.length === 1 ? '' : 's'}.`, snapshot);
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      window.location.href = 'add-task.html';
    }
  });

  refresh();
}

/* 5. Add Task Page (add-task.html) */
function initAddTaskPage() {
  const form = document.getElementById('add-task-form');
  const titleInput = document.getElementById('todo-input');
  const notesInput = document.getElementById('todo-notes');
  const entryDateInput = document.getElementById('entry-date');
  const dueInput = document.getElementById('due-date');
  const statusSelect = document.getElementById('task-status');
  const prioritySelect = document.getElementById('priority');
  const tagInput = document.getElementById('tag-input');
  const addTagBtn = document.getElementById('add-tag-btn');
  const draftTagsEl = document.getElementById('draft-tags');
  const noticeBar = document.getElementById('task-notice');
  const recentList = document.getElementById('recent-list');
  const recentEmpty = document.getElementById('recent-empty');

  let draftTags = [];
  entryDateInput.value = appState.selectedDate;

  function renderDraftTags() {
    draftTagsEl.innerHTML = '';
    draftTags.forEach((tag) => {
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.textContent = `#${tag}`;

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'chip-remove';
      rm.textContent = 'x';
      rm.addEventListener('click', () => {
        draftTags = draftTags.filter((t) => t !== tag);
        renderDraftTags();
      });

      chip.appendChild(rm);
      draftTagsEl.appendChild(chip);
    });
  }

  function pushDraftTagFromInput() {
    const parts = tagInput.value.split(',').map(cleanTag).filter(Boolean);
    parts.forEach((p) => {
      if (!draftTags.includes(p)) draftTags.push(p);
    });
    tagInput.value = '';
    renderDraftTags();
  }

  function renderRecent() {
    updateHeaderUI();
    recentList.innerHTML = '';
    const latest = getUserStore().tasks.slice(0, 4);

    if (latest.length === 0) {
      recentEmpty.classList.remove('hidden');
      return;
    }

    recentEmpty.classList.add('hidden');
    latest.forEach((task) => {
      const li = document.createElement('li');
      const title = document.createElement('span');
      title.style.fontSize = '10px';
      title.textContent = task.title;

      const right = document.createElement('div');
      right.className = 'header-right';

      const dateSpan = document.createElement('span');
      dateSpan.className = 'badge';
      dateSpan.textContent = task.date;

      const stSpan = document.createElement('span');
      stSpan.className = `badge ${statusClassMap[task.status] || 'status-ns'}`;
      stSpan.textContent = task.status;

      right.appendChild(dateSpan);
      right.appendChild(stSpan);
      li.appendChild(title);
      li.appendChild(right);
      recentList.appendChild(li);
    });
  }

  addTagBtn.addEventListener('click', pushDraftTagFromInput);

  tagInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      pushDraftTagFromInput();
    }
  });

  entryDateInput.addEventListener('change', () => {
    if (entryDateInput.value) {
      appState.selectedDate = entryDateInput.value;
      saveState();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    if (!title) return;

    if (tagInput.value.trim()) pushDraftTagFromInput();

    const chosenDate = entryDateInput.value || appState.selectedDate;
    appState.selectedDate = chosenDate;
    const chosenStatus = statusSelect.value;
    const isDone = chosenStatus === 'Completed';

    getUserStore().tasks.unshift({
      id: Date.now(),
      title,
      notes: notesInput.value.trim(),
      date: chosenDate,
      dueDate: dueInput.value,
      status: chosenStatus,
      previousStatus: isDone ? 'Not started' : chosenStatus,
      done: isDone,
      priority: prioritySelect.value,
      tags: [...draftTags]
    });

    saveState();
    titleInput.value = '';
    notesInput.value = '';
    dueInput.value = '';
    draftTags = [];
    renderDraftTags();
    titleInput.focus();
    noticeBar.classList.remove('hidden');
    renderRecent();
  });

  renderRecent();
}

/* 6. Diary / Journal Editor (diary.html) */
function initDiaryPage() {
  const dateInput = document.getElementById('diary-date');
  const starBtn = document.getElementById('star-btn');
  const lockBtn = document.getElementById('lock-btn');
  const lockPanel = document.getElementById('lock-panel');
  const lockPanelTitle = document.getElementById('lock-panel-title');
  const lockPassInput = document.getElementById('lock-pass-input');
  const lockConfirmBtn = document.getElementById('lock-confirm-btn');
  const lockCancelBtn = document.getElementById('lock-cancel-btn');
  const lockErr = document.getElementById('lock-err');

  const titleInput = document.getElementById('diary-title');
  const moodIndicator = document.getElementById('mood-indicator');
  const moodBtns = document.querySelectorAll('.mood-btn');
  const toolbar = document.getElementById('rte-toolbar');
  const rteBtns = document.querySelectorAll('.rte-btn');
  const editor = document.getElementById('diary-editor');
  const lockedMsg = document.getElementById('diary-locked-msg');
  const wordCountEl = document.getElementById('word-count');
  const charCountEl = document.getElementById('char-count');
  const saveStateEl = document.getElementById('save-state');
  const saveBtn = document.getElementById('save-diary-btn');
  const clearBtn = document.getElementById('clear-diary-btn');
  const noticeBar = document.getElementById('diary-notice');
  const undoBar = document.getElementById('undo-bar');
  const undoBtn = document.getElementById('undo-btn');

  let currentMood = '';
  let isFavorite = false;
  let isLocked = false;
  let lockPassword = '';
  let hiddenTitle = '';
  let hiddenHtml = '';
  let hiddenText = '';
  let lockAction = 'lock';
  let activeDiaryDate = appState.selectedDate;
  let isDirty = false;
  let deletedDiarySnapshot = null;
  let diaryUndoTimer = null;

  function setDirty(dirty) {
    isDirty = dirty;
    if (dirty) {
      saveStateEl.textContent = ' | Unsaved *';
      saveStateEl.className = 'unsaved-tag';
    } else {
      saveStateEl.textContent = '';
      saveStateEl.className = '';
    }
  }

  function updateToolbarState() {
    if (isLocked) return;
    rteBtns.forEach((btn) => {
      const cmd = btn.dataset.cmd;
      if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
        try {
          btn.classList.toggle('active', document.queryCommandState(cmd));
        } catch {}
      }
    });
  }

  function showNotice(msg) {
    noticeBar.textContent = msg;
    noticeBar.classList.remove('hidden');
    setTimeout(() => noticeBar.classList.add('hidden'), 3000);
  }

  function updateWordCount() {
    const text = isLocked ? hiddenText : editor.innerText.trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const chars = text.length;
    wordCountEl.textContent = words === 1 ? '1 word' : `${words} words`;
    charCountEl.textContent = chars === 1 ? '1 character' : `${chars} characters`;
  }

  function syncMoodUI() {
    moodBtns.forEach((btn) => {
      btn.classList.toggle('active', !isLocked && btn.dataset.mood === currentMood);
      btn.disabled = isLocked;
    });
    moodIndicator.textContent =
      !isLocked && currentMood ? `(- Feeling ${moodLabels[currentMood]})` : '';
  }

  function syncHeaderButtons() {
    starBtn.textContent = isFavorite ? '[*] Favorited' : '[ ] Favorite';
    starBtn.classList.toggle('active', isFavorite);
    starBtn.disabled = isLocked;

    lockBtn.textContent = isLocked ? '[LOCKED] Unlock' : 'Lock Entry';
    lockBtn.classList.toggle('active', isLocked);
  }

  function syncLockView() {
    titleInput.disabled = isLocked;
    toolbar.classList.toggle('hidden', isLocked);
    editor.classList.toggle('hidden', isLocked);
    lockedMsg.classList.toggle('hidden', !isLocked);
    if (isLocked) {
      titleInput.value = '[LOCKED] Protected Entry';
    } else {
      titleInput.value = hiddenTitle;
      editor.innerHTML = hiddenHtml;
    }
    syncMoodUI();
    syncHeaderButtons();
    updateWordCount();
  }

  function loadEntryForDate(dateStr) {
    updateHeaderUI();
    activeDiaryDate = dateStr;
    dateInput.value = dateStr;
    lockPanel.classList.add('hidden');
    const existing = getUserStore().diaries[dateStr];

    if (existing) {
      hiddenTitle = existing.title;
      hiddenHtml = existing.contentHtml;
      hiddenText = existing.contentText;
      currentMood = existing.mood;
      isFavorite = existing.isFavorite;
      isLocked = existing.isLocked;
      lockPassword = existing.password;
    } else {
      hiddenTitle = '';
      hiddenHtml = '';
      hiddenText = '';
      currentMood = '';
      isFavorite = false;
      isLocked = false;
      lockPassword = '';
    }

    syncLockView();
    setDirty(false);
  }

  function saveCurrentEntry(silent, targetDate) {
    const dateKey = targetDate || activeDiaryDate;
    if (!isLocked) {
      hiddenTitle = titleInput.value.trim();
      hiddenHtml = editor.innerHTML.trim();
      hiddenText = editor.innerText.trim();
    }

    if (!hiddenText && !hiddenTitle) {
      if (!silent) showNotice('Write a title or entry before saving.');
      return false;
    }

    getUserStore().diaries[dateKey] = {
      date: dateKey,
      title: hiddenTitle,
      contentHtml: hiddenHtml,
      contentText: hiddenText,
      mood: currentMood,
      isFavorite,
      isLocked,
      password: lockPassword,
      updatedAt: Date.now()
    };

    setDirty(false);
    saveState();
    if (!silent) showNotice(`Diary saved for ${dateKey}!`);
    return true;
  }

  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    if (isDirty) {
      const shouldSave = window.confirm('You have unsaved diary changes. Save them before switching dates?');
      if (shouldSave) saveCurrentEntry(true, activeDiaryDate);
    }
    appState.selectedDate = dateInput.value;
    saveState();
    loadEntryForDate(appState.selectedDate);
  });

  titleInput.addEventListener('input', () => {
    if (!isLocked) setDirty(true);
  });

  moodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (isLocked) return;
      currentMood = currentMood === btn.dataset.mood ? '' : btn.dataset.mood;
      syncMoodUI();
      setDirty(true);
    });
  });

  rteBtns.forEach((btn) => {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      if (isLocked) return;
      editor.focus();
      const cmd = btn.dataset.cmd;
      if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
        document.execCommand(cmd, false, null);
      } else if (cmd === 'h1') {
        document.execCommand('formatBlock', false, 'H1');
      } else if (cmd === 'h2') {
        document.execCommand('formatBlock', false, 'H2');
      } else if (cmd === 'quote') {
        document.execCommand('formatBlock', false, 'BLOCKQUOTE');
      } else if (cmd === 'hr') {
        document.execCommand('insertHorizontalRule', false, null);
      }
      updateWordCount();
      updateToolbarState();
      setDirty(true);
    });
  });

  editor.addEventListener('input', () => {
    updateWordCount();
    setDirty(true);
  });

  editor.addEventListener('keyup', updateToolbarState);
  editor.addEventListener('mouseup', updateToolbarState);
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === editor) updateToolbarState();
  });

  editor.addEventListener('paste', (e) => {
    if (isLocked) return;
    e.preventDefault();
    const plain = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, plain);
  });

  document.querySelectorAll('.navbar a').forEach((link) => {
    link.addEventListener('click', () => {
      if (isDirty) {
        const shouldSave = window.confirm('You have unsaved diary changes. Save before leaving?');
        if (shouldSave) saveCurrentEntry(true, activeDiaryDate);
        setDirty(false);
      }
    });
  });

  window.addEventListener('beforeunload', (e) => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  starBtn.addEventListener('click', () => {
    if (isLocked) return;
    isFavorite = !isFavorite;
    syncHeaderButtons();
    if (getUserStore().diaries[appState.selectedDate]) {
      saveCurrentEntry(true);
    }
  });

  lockBtn.addEventListener('click', () => {
    lockErr.classList.add('hidden');
    lockPassInput.value = '';
    if (!isLocked) {
      lockAction = 'lock';
      lockPanelTitle.textContent = 'Set Password to Lock Entry';
    } else {
      lockAction = 'unlock';
      lockPanelTitle.textContent = 'Enter Password to Unlock Entry';
    }
    lockPanel.classList.remove('hidden');
    lockPassInput.focus();
  });

  lockCancelBtn.addEventListener('click', () => {
    lockPanel.classList.add('hidden');
  });

  lockConfirmBtn.addEventListener('click', () => {
    const pw = lockPassInput.value;
    if (!pw.trim()) {
      lockErr.textContent = 'Password cannot be empty.';
      lockErr.classList.remove('hidden');
      return;
    }

    if (lockAction === 'lock') {
      hiddenTitle = titleInput.value.trim();
      hiddenHtml = editor.innerHTML.trim();
      hiddenText = editor.innerText.trim();
      lockPassword = pw;
      isLocked = true;
      lockPanel.classList.add('hidden');
      syncLockView();
      if (hiddenText || hiddenTitle) saveCurrentEntry(true);
      showNotice('Entry locked with password.');
    } else {
      if (pw !== lockPassword) {
        lockErr.textContent = 'Incorrect password!';
        lockErr.classList.remove('hidden');
        lockPassInput.value = '';
        lockPassInput.focus();
        return;
      }
      isLocked = false;
      lockPassword = '';
      lockPanel.classList.add('hidden');
      syncLockView();
      if (getUserStore().diaries[appState.selectedDate]) saveCurrentEntry(true);
      showNotice('Entry unlocked!');
    }
  });

  lockPassInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') lockConfirmBtn.click();
  });

  saveBtn.addEventListener('click', () => saveCurrentEntry(false));

  clearBtn.addEventListener('click', () => {
    if (isLocked) {
      showNotice('Unlock this entry first before deleting it.');
      return;
    }

    const diaries = getUserStore().diaries;
    const current = diaries[appState.selectedDate];
    const draftTitle = titleInput.value.trim();
    const draftHtml = editor.innerHTML.trim();
    const draftText = editor.innerText.trim();

    if (!current && !draftTitle && !draftText) return;

    deletedDiarySnapshot = current
      ? { ...current }
      : {
          date: appState.selectedDate,
          title: draftTitle,
          contentHtml: draftHtml,
          contentText: draftText,
          mood: currentMood,
          isFavorite,
          isLocked: false,
          password: '',
          updatedAt: Date.now()
        };

    delete diaries[appState.selectedDate];
    saveState();
    loadEntryForDate(appState.selectedDate);

    undoBar.classList.remove('hidden');
    clearTimeout(diaryUndoTimer);
    diaryUndoTimer = setTimeout(() => {
      undoBar.classList.add('hidden');
      deletedDiarySnapshot = null;
    }, 6000);
  });

  undoBtn.addEventListener('click', () => {
    if (!deletedDiarySnapshot) return;
    getUserStore().diaries[deletedDiarySnapshot.date] = deletedDiarySnapshot;
    appState.selectedDate = deletedDiarySnapshot.date;
    deletedDiarySnapshot = null;
    clearTimeout(diaryUndoTimer);
    undoBar.classList.add('hidden');
    saveState();
    loadEntryForDate(appState.selectedDate);
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveCurrentEntry(false);
    }
  });

  loadEntryForDate(appState.selectedDate);
}

/* 7. Favorites Page (favorites.html) */
function initFavoritesPage() {
  const favCount = document.getElementById('fav-count');
  const favList = document.getElementById('fav-list');
  const emptyMsg = document.getElementById('empty-msg');

  function refresh() {
    updateHeaderUI();
    favList.innerHTML = '';
    const { diaries } = getUserStore();
    const favs = Object.values(diaries)
      .filter((d) => d.isFavorite)
      .sort((a, b) => b.date.localeCompare(a.date));

    favCount.textContent =
      favs.length === 1 ? '1 favorite entry' : `${favs.length} favorite entries`;

    if (favs.length === 0) {
      emptyMsg.classList.remove('hidden');
      return;
    }

    emptyMsg.classList.add('hidden');

    favs.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'diary-card';
      card.style.borderLeftColor = moodColors[entry.mood] || '#52b788';

      const head = document.createElement('div');
      head.className = 'diary-card-head';

      const title = document.createElement('div');
      title.innerHTML = `<h3>${entry.isLocked ? '[LOCKED] ' : ''}${
        (entry.title || 'Untitled Entry').replace(/</g, '&lt;')
      }</h3><span class="small-note">${entry.date}</span>`;

      const badges = document.createElement('div');
      badges.className = 'header-right';
      if (!entry.isLocked && entry.mood) {
        const mb = document.createElement('span');
        mb.className = 'badge mood-badge';
        mb.textContent = moodLabels[entry.mood];
        badges.appendChild(mb);
      }

      head.appendChild(title);
      head.appendChild(badges);

      const snippet = document.createElement('p');
      snippet.className = 'diary-snippet';
      if (entry.isLocked) {
        snippet.textContent = 'Locked diary entry. Open Day View or Diary to unlock.';
      } else {
        const clean = entry.contentText.replace(/\s+/g, ' ').trim();
        snippet.textContent = clean.length > 130 ? `${clean.slice(0, 130)}...` : clean;
      }

      const actions = document.createElement('div');
      actions.className = 'header-right';

      const openDay = document.createElement('button');
      openDay.type = 'button';
      openDay.className = 'primary-btn';
      openDay.textContent = 'Day View';
      openDay.addEventListener('click', () => {
        appState.selectedDate = entry.date;
        saveState();
        window.location.href = 'dashboard.html';
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.textContent = 'Edit Diary';
      editBtn.addEventListener('click', () => {
        appState.selectedDate = entry.date;
        saveState();
        window.location.href = 'diary.html';
      });

      const unstarBtn = document.createElement('button');
      unstarBtn.type = 'button';
      unstarBtn.className = 'delete-btn';
      unstarBtn.textContent = 'Unstar';
      unstarBtn.addEventListener('click', () => {
        entry.isFavorite = false;
        saveState();
        refresh();
      });

      actions.appendChild(openDay);
      actions.appendChild(editBtn);
      actions.appendChild(unstarBtn);

      card.appendChild(head);
      card.appendChild(snippet);
      card.appendChild(actions);
      favList.appendChild(card);
    });
  }

  refresh();
}

/* 8. Universal Search & Collapsible Dynamic Filters (search.html) */
function initSearchPage() {
  const searchInput = document.getElementById('search-input');
  const typeFilter = document.getElementById('type-filter');
  const toggleFiltersBtn = document.getElementById('toggle-filters-btn');
  const advFilters = document.getElementById('advanced-filters');

  const moodFilter = document.getElementById('mood-filter');
  const lockFilter = document.getElementById('lock-filter');
  const statusFilter = document.getElementById('status-filter');
  const urgencyFilter = document.getElementById('urgency-filter');
  const tagFilter = document.getElementById('tag-filter');
  const sortBy = document.getElementById('sort-by');
  const resetBtn = document.getElementById('reset-filters');
  const resultCount = document.getElementById('result-count');

  const diaryWrap = document.getElementById('diary-results-wrap');
  const diaryHead = document.getElementById('diary-results-head');
  const diaryResults = document.getElementById('diary-results');

  const taskWrap = document.getElementById('task-results-wrap');
  const taskHead = document.getElementById('task-results-head');
  const taskList = document.getElementById('todo-list');
  const emptyMsg = document.getElementById('empty-msg');

  function populateTagDropdown() {
    const current = tagFilter.value;
    tagFilter.innerHTML = '<option value="all">#Tag: All</option>';
    getAllUserTags().forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = `#${t}`;
      tagFilter.appendChild(opt);
    });
    if ([...tagFilter.options].some((o) => o.value === current)) {
      tagFilter.value = current;
    }
  }

  function syncFilterVisibility() {
    const t = typeFilter.value;
    const showDiaryControls = t !== 'tasks';
    const showTaskControls = t !== 'diary';

    moodFilter.classList.toggle('hidden', !showDiaryControls);
    lockFilter.classList.toggle('hidden', !showDiaryControls);

    statusFilter.classList.toggle('hidden', !showTaskControls);
    urgencyFilter.classList.toggle('hidden', !showTaskControls);
    tagFilter.classList.toggle('hidden', !showTaskControls);
    sortBy.classList.toggle('hidden', !showTaskControls);
  }

  populateTagDropdown();

  if (appState.pendingFilter) {
    const { type, value } = appState.pendingFilter;
    appState.pendingFilter = null;
    saveState();

    advFilters.classList.remove('hidden');
    toggleFiltersBtn.classList.add('active');

    if (type === 'mood') {
      typeFilter.value = 'diary';
      moodFilter.value = value;
    } else if (type === 'lock') {
      typeFilter.value = 'diary';
      lockFilter.value = value;
    } else if (type === 'status') {
      typeFilter.value = 'tasks';
      statusFilter.value = value;
    } else if (type === 'urgency') {
      typeFilter.value = 'tasks';
      urgencyFilter.value = value;
    } else if (type === 'tag') {
      typeFilter.value = 'tasks';
      tagFilter.value = value;
    }
  }

  toggleFiltersBtn.addEventListener('click', () => {
    const isHidden = advFilters.classList.toggle('hidden');
    toggleFiltersBtn.classList.toggle('active', !isHidden);
  });

  function getSnippet(text, query) {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!query || !clean.toLowerCase().includes(query)) {
      return clean.length > 120 ? `${clean.slice(0, 120)}...` : clean;
    }
    const idx = clean.toLowerCase().indexOf(query);
    const start = Math.max(0, idx - 35);
    const slice = clean.slice(start, start + 120);
    return `${start > 0 ? '...' : ''}${slice}${start + 120 < clean.length ? '...' : ''}`;
  }

  function refresh() {
    updateHeaderUI();
    populateTagDropdown();
    syncFilterVisibility();

    const q = searchInput.value.trim().toLowerCase();
    const entryType = typeFilter.value;
    const moodVal = entryType === 'tasks' ? 'all' : moodFilter.value;
    const lockVal = entryType === 'tasks' ? 'all' : lockFilter.value;
    const statusVal = entryType === 'diary' ? 'all' : statusFilter.value;
    const urgVal = entryType === 'diary' ? 'all' : urgencyFilter.value;
    const tagVal = entryType === 'diary' ? 'all' : tagFilter.value;
    const sortMode = sortBy.value;
    const today = getToday();

    const activeFilterCount = [
      moodVal !== 'all',
      lockVal !== 'all',
      statusVal !== 'all',
      urgVal !== 'all',
      tagVal !== 'all',
      entryType !== 'diary' && sortMode !== 'newest'
    ].filter(Boolean).length;

    toggleFiltersBtn.textContent =
      activeFilterCount > 0 ? `More Filters (${activeFilterCount})` : 'More Filters';

    const hasTaskOnlyFilter = statusVal !== 'all' || urgVal !== 'all' || tagVal !== 'all';
    const hasDiaryOnlyFilter = moodVal !== 'all' || lockVal !== 'all';

    const { tasks, diaries } = getUserStore();

    let matchedDiaries = [];
    if (entryType !== 'tasks' && !hasTaskOnlyFilter) {
      matchedDiaries = Object.values(diaries).filter((d) => {
        if (moodVal !== 'all' && (d.isLocked || d.mood !== moodVal)) return false;
        if (lockVal === 'locked' && !d.isLocked) return false;
        if (lockVal === 'unlocked' && d.isLocked) return false;

        if (q) {
          if (d.isLocked && (q === 'lock' || q === 'locked')) return true;
          const inTitle = d.title.toLowerCase().includes(q);
          const inDate = d.date.includes(q);
          const inMood = !d.isLocked && d.mood.toLowerCase().includes(q);
          const inBody = !d.isLocked && d.contentText.toLowerCase().includes(q);
          if (!inTitle && !inDate && !inMood && !inBody) return false;
        }
        return true;
      });
      matchedDiaries.sort((a, b) => b.date.localeCompare(a.date));
    }

    let matchedTasks = [];
    if (entryType !== 'diary' && !hasDiaryOnlyFilter) {
      matchedTasks = tasks.filter((t) => {
        if (statusVal !== 'all' && t.status !== statusVal) return false;
        if (urgVal !== 'all' && getUrgency(t, today).key !== urgVal) return false;
        if (tagVal !== 'all' && !t.tags.includes(tagVal)) return false;

        if (q) {
          const cleanQ = q.replace(/^#/, '');
          const inTitle = t.title.toLowerCase().includes(q);
          const inNotes = t.notes.toLowerCase().includes(q);
          const inStatus = t.status.toLowerCase().includes(q);
          const inPrio = t.priority.toLowerCase().includes(q);
          const inDate = t.date.includes(q) || t.dueDate.includes(q);
          const inTags = t.tags.some((tg) => tg.includes(cleanQ));
          if (!inTitle && !inNotes && !inStatus && !inPrio && !inDate && !inTags) return false;
        }
        return true;
      });

      if (sortMode === 'priority') {
        matchedTasks.sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]);
      } else if (sortMode === 'due') {
        matchedTasks.sort((a, b) => {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        });
      } else {
        matchedTasks.sort((a, b) => b.id - a.id);
      }
    }

    const total = matchedDiaries.length + matchedTasks.length;
    resultCount.textContent = total === 1 ? '1 result found' : `${total} results found`;

    if (matchedDiaries.length > 0) {
      diaryWrap.classList.remove('hidden');
      diaryHead.textContent = `DIARY ENTRIES (${matchedDiaries.length})`;
      diaryResults.innerHTML = '';

      matchedDiaries.forEach((entry) => {
        const card = document.createElement('div');
        card.className = 'diary-card';
        card.style.borderLeftColor = moodColors[entry.mood] || '#52b788';

        const head = document.createElement('div');
        head.className = 'diary-card-head';

        const leftInfo = document.createElement('div');
        const safeTitle = (entry.title || 'Untitled Entry').replace(/</g, '&lt;');
        leftInfo.innerHTML = `<h3>${entry.isLocked ? '[LOCKED] ' : ''}${safeTitle}</h3><span class="small-note">${entry.date}</span>`;

        const rightBadges = document.createElement('div');
        rightBadges.className = 'header-right';
        if (entry.isFavorite) {
          const sb = document.createElement('span');
          sb.className = 'badge priority-medium';
          sb.textContent = '[*] FAV';
          rightBadges.appendChild(sb);
        }
        if (!entry.isLocked && entry.mood) {
          const mb = document.createElement('span');
          mb.className = 'badge mood-badge';
          mb.textContent = moodLabels[entry.mood];
          rightBadges.appendChild(mb);
        }

        head.appendChild(leftInfo);
        head.appendChild(rightBadges);

        const snippet = document.createElement('p');
        snippet.className = 'diary-snippet';
        snippet.textContent = entry.isLocked
          ? 'Locked entry (unlock in Day View or Diary).'
          : getSnippet(entry.contentText, q);

        const actions = document.createElement('div');
        actions.className = 'header-right';

        const dayBtn = document.createElement('button');
        dayBtn.type = 'button';
        dayBtn.className = 'primary-btn';
        dayBtn.textContent = 'Day View';
        dayBtn.addEventListener('click', () => {
          appState.selectedDate = entry.date;
          saveState();
          window.location.href = 'dashboard.html';
        });

        const diaryBtn = document.createElement('button');
        diaryBtn.type = 'button';
        diaryBtn.textContent = 'Open Diary';
        diaryBtn.addEventListener('click', () => {
          appState.selectedDate = entry.date;
          saveState();
          window.location.href = 'diary.html';
        });

        actions.appendChild(dayBtn);
        actions.appendChild(diaryBtn);

        card.appendChild(head);
        card.appendChild(snippet);
        card.appendChild(actions);
        diaryResults.appendChild(card);
      });
    } else {
      diaryWrap.classList.add('hidden');
    }

    if (matchedTasks.length > 0) {
      taskWrap.classList.remove('hidden');
      taskHead.textContent = `TASKS (${matchedTasks.length})`;
      renderTaskList(taskList, matchedTasks, {
        allowReorder: false,
        showDateBadge: true,
        refresh,
        showUndo
      });
    } else {
      taskWrap.classList.add('hidden');
    }

    emptyMsg.classList.toggle('hidden', total > 0);
  }

  const showUndo = setupTaskUndo(refresh);

  [searchInput, typeFilter, moodFilter, lockFilter, statusFilter, urgencyFilter, tagFilter, sortBy].forEach(
    (el) => {
      el.addEventListener('input', refresh);
      el.addEventListener('change', refresh);
    }
  );

  resetBtn.addEventListener('click', () => {
    searchInput.value = '';
    typeFilter.value = 'all';
    moodFilter.value = 'all';
    lockFilter.value = 'all';
    statusFilter.value = 'all';
    urgencyFilter.value = 'all';
    tagFilter.value = 'all';
    sortBy.value = 'newest';
    refresh();
  });

  refresh();
}

/* 9. Completed Tasks Page (completed.html) */
function initCompletedPage() {
  const listEl = document.getElementById('todo-list');
  const emptyMsg = document.getElementById('empty-msg');
  const summary = document.getElementById('done-summary');
  const clearDoneBtn = document.getElementById('clear-done');

  function refresh() {
    updateHeaderUI();
    const doneTasks = getUserStore().tasks.filter((t) => t.done);
    summary.textContent =
      doneTasks.length === 1 ? '1 completed task' : `${doneTasks.length} completed tasks`;
    clearDoneBtn.disabled = doneTasks.length === 0;

    if (doneTasks.length === 0) {
      listEl.innerHTML = '';
      emptyMsg.classList.remove('hidden');
      return;
    }

    emptyMsg.classList.add('hidden');
    renderTaskList(listEl, doneTasks, {
      allowReorder: false,
      showDateBadge: true,
      refresh,
      showUndo
    });
  }

  const showUndo = setupTaskUndo(refresh);

  clearDoneBtn.addEventListener('click', () => {
    const store = getUserStore();
    const doneCount = store.tasks.filter((t) => t.done).length;
    if (doneCount === 0) return;

    const snapshot = cloneTasks(store.tasks);
    store.tasks = store.tasks.filter((t) => !t.done);
    saveState();
    refresh();
    showUndo(`Cleared ${doneCount} done task${doneCount === 1 ? '' : 's'}.`, snapshot);
  });

  refresh();
}

/* 10. Settings & Backup Page (settings.html) */
function initSettingsPage() {
  const bgColorPicker = document.getElementById('bg-color');
  const resetColorBtn = document.getElementById('reset-color');
  const presets = document.querySelectorAll('.preset');
  const darkModeToggle = document.getElementById('dark-mode');
  const fontSizeSelect = document.getElementById('font-size');
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const importFile = document.getElementById('import-file');
  const accountUser = document.getElementById('account-user');
  const logoutBtn = document.getElementById('logout-btn');
  const backupStatus = document.getElementById('backup-status');
  const backupMsg = document.getElementById('backup-msg');

  function syncControls() {
    updateHeaderUI();
    accountUser.textContent = `Logged in as: ${appState.currentUser}`;
    const normalized = appState.bgColor.toLowerCase();
    bgColorPicker.value = normalized;
    darkModeToggle.checked = appState.darkMode;
    fontSizeSelect.value = appState.fontSize;

    presets.forEach((btn) => {
      btn.classList.toggle('active-preset', btn.dataset.color.toLowerCase() === normalized);
    });
  }

  function showBackupMessage(msg) {
    backupMsg.textContent = msg;
    backupStatus.classList.remove('hidden');
  }

  function updateBgColor(color) {
    appState.bgColor = color.toLowerCase();
    applyTheme();
    saveState();
    syncControls();
  }

  bgColorPicker.addEventListener('input', (e) => updateBgColor(e.target.value));

  resetColorBtn.addEventListener('click', () => {
    updateBgColor(appState.darkMode ? defaultDarkBg : defaultLightBg);
  });

  presets.forEach((btn) => {
    btn.addEventListener('click', () => updateBgColor(btn.dataset.color));
  });

  darkModeToggle.addEventListener('change', () => {
    appState.darkMode = darkModeToggle.checked;
    const current = appState.bgColor.toLowerCase();
    if (appState.darkMode && current === defaultLightBg) {
      appState.bgColor = defaultDarkBg;
    } else if (!appState.darkMode && current === defaultDarkBg) {
      appState.bgColor = defaultLightBg;
    }
    applyTheme();
    saveState();
    syncControls();
  });

  fontSizeSelect.addEventListener('change', (e) => {
    appState.fontSize = e.target.value;
    applyTheme();
    saveState();
    syncControls();
  });

  exportBtn.addEventListener('click', () => {
    const store = getUserStore();
    const payload = {
      user: appState.currentUser,
      exportedAt: getToday(),
      tasks: store.tasks,
      diaries: store.diaries
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bit-by-bit-${appState.currentUser}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    showBackupMessage('Exported tasks and diary backup!');
  });

  importBtn.addEventListener('click', () => importFile.click());

  importFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        const store = getUserStore();
        if (Array.isArray(data)) {
          store.tasks = normalizeTasks(data, appState.selectedDate);
        } else if (data && typeof data === 'object') {
          if (Array.isArray(data.tasks)) {
            store.tasks = normalizeTasks(data.tasks, appState.selectedDate);
          }
          if (data.diaries && typeof data.diaries === 'object') {
            store.diaries = normalizeDiaries(data.diaries);
          }
        } else {
          throw new Error('Invalid file');
        }
        saveState();
        syncControls();
        showBackupMessage(
          `Imported ${store.tasks.length} tasks and ${Object.keys(store.diaries).length} diary entries!`
        );
      } catch {
        showBackupMessage('Could not load backup file.');
      }
      importFile.value = '';
    };
    reader.readAsText(file);
  });

  logoutBtn.addEventListener('click', logOut);
  syncControls();
}

/* Boot */
applyTheme();

const page = document.body.dataset.page;
if (page !== 'login' && !appState.currentUser) {
  window.location.href = 'login.html';
} else {
  if (page === 'login') initLoginPage();
  if (page === 'calendar') initCalendarPage();
  if (page === 'dashboard') initDashboardPage();
  if (page === 'tasks') initTasksPage();
  if (page === 'add-task') initAddTaskPage();
  if (page === 'diary') initDiaryPage();
  if (page === 'favorites') initFavoritesPage();
  if (page === 'search') initSearchPage();
  if (page === 'completed') initCompletedPage();
  if (page === 'settings') initSettingsPage();
}
