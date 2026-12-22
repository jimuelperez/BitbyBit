# Bit by Bit

**A pixel-style to-do list and daily journal you run in your browser.**

Bit by Bit puts tasks, a mood diary and a monthly calendar in one retro 8-bit app. Every bit of text uses a pixel font, you can pick your own background color, and you don't need to install anything. Just open it and start planning, one bit at a time.

**Live site:** https://jimuelperez.github.io/BitbyBit/

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [Pages](#pages)
- [How to Use](#how-to-use)
- [Running Locally](#running-locally)
- [Project Structure](#project-structure)
- [How Data Is Stored](#how-data-is-stored)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Tech Stack](#tech-stack)
- [Browser Support](#browser-support)
- [Origin](#origin)
- [Creator](#creator)
- [License](#license)

---

## About

Bit by Bit started as **ILRL (I Love Romanticizing Life)**, a C# WinForms journal and task tracker that used MySQL. This version rebuilds every feature as a lightweight website with plain HTML, CSS and JavaScript:

- No frameworks, build tools or server
- Retro look: the *Press Start 2P* pixel font, hard pixel shadows and chunky borders
- Planning tools (tasks, due dates, statuses) sit next to wellness tools (diary, mood tracking)

---

## Features

### Accounts
- Sign up with a username and password (passwords need at least 6 characters, and you type them twice to confirm)
- Sign in and log out
- Each account keeps its own tasks and diary entries
- **Try Guest Demo** logs you in with one click and comes loaded with sample data
- A **Show Passwords** toggle on the login screen

### Calendar
- Monthly calendar that highlights today
- Each day shows small badges: `3T` = 3 tasks, `D` = diary entry, `D*` = favorite entry, `LOCK` = locked entry
- Click a day to select it, double-click to open its Day View
- **History Filters** drawer: jump to entries by mood, task status, due urgency, lock status or `#tag`

### Day View (Daily Dashboard)
- Four stats for the chosen date: Date, Tasks Pending, Diary Status and Mood
- The day's diary and tasks side by side
- Step to the previous or next day, or pick a date
- Unlock a locked diary entry for a temporary look, then lock the view again

### Tasks
- Title, notes, task date, due date, status, priority and custom `#tags`
- **Status badge:** click it to cycle through `Not started` → `In progress` → `Pending` → `Completed`
- **Urgency badges** worked out from the due date:
  - **OVERDUE:** the due date has passed
  - **URGENT:** due today or tomorrow
  - **UPCOMING:** due later
- Pixel progress bar showing how much is done
- Reorder by dragging the `::` handle or with the `^` / `v` buttons
- Edit a task in place, including moving it to another date
- **Undo** bar after deleting or clearing tasks

### Diary
- Formatting buttons: **Bold**, *Italic*, Underline, H1, H2, quotes and divider lines
- Live word and character count
- Mood tracking: `:) Happy` `:( Sad` `:{ Angry` `:S Anxious` `:| Calm` `:D Excited`
- **Favorite** an entry to find it quickly later
- **Lock** an entry with its own password
- An **Unsaved** label, plus a reminder to save before you leave the page or change dates
- Pasted text is cleaned to plain text so the pixel style stays the same
- **Undo** after deleting an entry

### Search and Filters
- One search box that looks through titles, diary text, notes, `#tags`, moods, statuses and dates
- Narrow by type: All, Diary Only or Tasks Only
- **More Filters** for mood, lock status, task status, due urgency, tag and sort order
- The button shows how many filters are on, for example `More Filters (2)`

### Settings
- **Background color:** any color from the picker or one of 5 presets
- **Dark Mode**
- **Text size:** Small, Normal or Large
- **Backup:** export or import all your tasks and diary entries as a JSON file

---

## Pages

| Page | File | What it's for |
|---|---|---|
| Login | `login.html` | Sign in, sign up or try the guest demo |
| Calendar | `index.html` | Monthly calendar and history filters |
| Day View | `dashboard.html` | One day's stats, diary and tasks |
| Tasks | `tasks.html` | Task list with progress, reordering and editing |
| + Task | `add-task.html` | Form for adding a new task |
| Diary | `diary.html` | Diary editor with moods, favorites and locks |
| Favorites | `favorites.html` | Your starred diary entries |
| Search | `search.html` | Search and filter everything |
| Done | `completed.html` | Finished tasks, with an option to clear them |
| Settings | `settings.html` | Theme, text size, backup and account |

---

## How to Use

### 1. Get started
1. Open the [live site](https://jimuelperez.github.io/BitbyBit/), or open `index.html` on your computer.
2. **Create Account** with a username and a password of 6 or more characters. You're signed in right away.
3. To look around first, click **Try Guest Demo**.

### 2. Plan your tasks
1. Click **+ Task** in the navigation bar.
2. Type a task name. If you want, add notes, a due date, a status, a priority and `#tags`. Press `Enter` or type a comma to add each tag.
3. Click **Save Task**.
4. Open **Tasks** to manage them:
   - Tick the checkbox or click the task title to mark it done
   - Click the status badge to change its status
   - Click **Edit** to change details or move the task to another day
   - Drag `::` or use `^` / `v` to reorder
   - Click **X** to delete it (an **Undo** bar appears)

### 3. Write in your diary
1. Open **Diary** and pick a date.
2. Add a title, choose a mood and write your entry. Use the toolbar for formatting.
3. Click **[ ] Favorite** to star it, or **Lock Entry** to protect it with a password.
4. Click **Save Entry** or press `Ctrl + S`.

> [!IMPORTANT]
> Diary entries are not saved automatically. Save before you leave. The `Unsaved *` label shows when you have changes that aren't saved yet.

### 4. Review your days
- On **Calendar**, double-click any date to open its **Day View**.
- Use **History Filters** or **Search** to find past moods, tags or tasks.
- See finished work in **Done**.

### 5. Make it yours
- In **Settings**, choose a background color, turn on Dark Mode or change the text size.
- Use **Export JSON** now and then to keep a backup.

---

## Running Locally

You only need a web browser. There's nothing to install.

```bash
git clone https://github.com/jimuelperez/BitbyBit.git
cd BitbyBit
```

Then open `index.html` in your browser. It sends you to the login page the first time.

> [!TIP]
> If you'd like to use a local server instead (for example the VS Code **Live Server** extension, or `python -m http.server`), open http://localhost:8000 in your browser.

---

## Project Structure

```
BitbyBit/
├── index.html        # Calendar
├── login.html        # Sign in, sign up, guest demo
├── dashboard.html    # Day View
├── tasks.html        # Task list
├── add-task.html     # New task form
├── diary.html        # Diary editor
├── favorites.html    # Starred diary entries
├── search.html       # Search and filters
├── completed.html    # Completed tasks
├── settings.html     # Theme, backup, account
├── style.css         # Shared styles (pixel theme, dark mode, mobile layout)
├── script.js         # All app logic
└── README.md
```

Every page loads the same `style.css` and `script.js`. Each page's `<body data-page="...">` tells the script which page to set up.

---

## How Data Is Stored

Bit by Bit has no server or database. Everything is saved in your browser's **`localStorage`**.

- Your data stays on your own device and browser.
- If you clear your browser data, or switch to another browser or device, your tasks and diary won't be there.
- Use **Settings → Export JSON** to back up and **Import JSON** to restore.

> [!WARNING]
> Accounts and diary lock passwords are only basic privacy features. They're stored as plain text in the browser and are **not real security**. Don't put sensitive information in this app.

---

## Keyboard Shortcuts

| Shortcut | Where | What it does |
|---|---|---|
| `Ctrl + S` | Diary | Save the entry |
| `Ctrl + N` | Tasks | Go to the + Task page |
| `Enter` | + Task tag box | Add the tag |
| `Enter` | Task edit mode | Save changes |
| `Esc` | Task edit mode | Cancel editing |

---

## Tech Stack

- **HTML5:** markup for each page
- **CSS3:** Flexbox and Grid layouts, dark mode, mobile layout
- **JavaScript (no frameworks):** app logic, `localStorage` saving and drag-and-drop
- **[Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P)** from Google Fonts for the pixel text
- **GitHub Pages** for hosting

---

## Browser Support

Works in current versions of **Chrome, Edge, Firefox and Safari**. Drag-and-drop reordering works best with a mouse. On phones, use the `^` / `v` buttons.

---

## Origin

Bit by Bit is the web version of **ILRL (I Love Romanticizing Life)**, a C# WinForms desktop app made by:

| Role | Name |
|---|---|
| Lead Programmer | Jim Perez |
| GUI Designer | Gian Christian V. Vitug |
| Logic Tester | Lex Albo |

The idea is the same as the original: getting things done goes better when you also look after how you feel.

---

## Creator

**Jim Perez** ([@jimuelperez](https://github.com/jimuelperez))

Ideas, bug reports and contributions are welcome. You can [open an issue](https://github.com/jimuelperez/BitbyBit/issues) or send a pull request.

---

## License

This project is for **educational and personal use**. No open-source license has been chosen yet, so all rights are reserved by the creator unless they say otherwise.

> *Taking life one small step at a time, bit by bit.*
