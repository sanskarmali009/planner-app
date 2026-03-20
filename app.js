// js/app.js
function showNotification(message) {
    if (!("Notification" in window)) {
        alert(message); // fallback
        return;
    }

    if (Notification.permission === "granted") {
        new Notification("Planner", { body: message });
    }
}
document.addEventListener('DOMContentLoaded', () => {
    // State
    let currentView = 'dashboard';
    let currentDate = new Date();
    
    // DOM Elements - Global
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');
    const notifyToggle = document.getElementById('notify-toggle');
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');
    
    // DOM Elements - Header
    const timeDisplay = document.getElementById('current-time');
    const dateDisplay = document.getElementById('current-date');
    const greetingText = document.getElementById('greeting-text');
    
    // DOM Elements - Overview
    const dashTaskCount = document.getElementById('dash-task-count');
    const dashDateCount = document.getElementById('dash-date-count');
    const dashNoteCount = document.getElementById('dash-note-count');
    const quickTasksList = document.getElementById('quick-tasks-list');
    const quickTimetable = document.getElementById('quick-timetable');
    
    // View Buttons
    const goToTasksBtn = document.querySelector('.go-to-tasks');
    const goToTimetableBtn = document.querySelector('.go-to-timetable');
    
    // DOM Elements - Tasks
    const addTaskForm = document.getElementById('add-task-form');
    const taskInput = document.getElementById('task-input');
    const tasksList = document.getElementById('tasks-list');
    
    // DOM Elements - Dates
    const addDateForm = document.getElementById('add-date-form');
    const dateTitleInput = document.getElementById('date-title-input');
    const dateValueInput = document.getElementById('date-value-input');
    const datesList = document.getElementById('dates-list');
    
    // DOM Elements - Notes
    const addNoteBtn = document.getElementById('add-note-btn');
    const notesList = document.getElementById('notes-list');
    const noteModal = document.getElementById('note-modal');
    const noteForm = document.getElementById('note-form');
    const noteIdOpt = document.getElementById('note-id');
    const noteTitle = document.getElementById('note-title');
    const noteBody = document.getElementById('note-body');
    const noteModalTitle = document.getElementById('note-modal-title');
    
    // DOM Elements - Timetable
    const timetableDisplay = document.querySelector('#timetable-display tbody');
    const editTimetableBtn = document.getElementById('edit-timetable-btn');
    const timetableModal = document.getElementById('timetable-modal');
    const timetableEditorBody = document.getElementById('timetable-editor-body');
    const addTimeSlotBtn = document.getElementById('add-timeslot-btn');
    const saveTimetableBtn = document.getElementById('save-timetable-btn');
    
    // DOM Elements - Calendar
    const calendarDays = document.getElementById('calendar-days');
    const calendarMonthYear = document.getElementById('calendar-month-year');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    
    // Initialize App
    function init() {
        // Theme
        // 🔥 Request permission
        if ("Notification" in window && Notification.permission !== "granted") {
          Notification.requestPermission();
        }
        const theme = StorageAPI.getTheme();
        setTheme(theme);
        
        // Clock
        updateClock();
        setInterval(updateClock, 1000); // Also updates greeting
        
        // Render Views
        renderAll();
        
        setupEventListeners();
        
        // Check notifications permissions if available
        if ("Notification" in window && Notification.permission === "granted") {
            notifyToggle.classList.add('active');
            notifyToggle.style.color = "var(--primary)";
        }
    }
    
    function renderAll() {
        renderDashboard();
        renderTasks();
        renderDates();
        renderNotes();
        renderTimetable();
        renderCalendar();
    }
    
    // --- Clock and Header ---
    function updateClock() {
        const now = new Date();
        timeDisplay.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        dateDisplay.textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        
        const hour = now.getHours();
        let greeting = "Good Evening!";
        if(hour >= 5 && hour < 12) greeting = "Good Morning!";
        else if(hour >= 12 && hour < 17) greeting = "Good Afternoon!";
        
        if (greetingText.textContent !== greeting) {
            greetingText.textContent = greeting;
        }
    }
    
    // --- Navigation ---
    function switchView(viewId) {
        currentView = viewId;
        
        // Update tabs
        navItems.forEach(item => {
            if(item.dataset.view === viewId) item.classList.add('active');
            else item.classList.remove('active');
        });
        
        // Update views
        views.forEach(view => {
            if(view.id === viewId) view.classList.add('active');
            else view.classList.remove('active');
        });
    }
    
    // --- Theme ---
    function setTheme(theme) {
        body.setAttribute('data-theme', theme);
        StorageAPI.saveTheme(theme);
        
        const icon = themeToggle.querySelector('i');
        if (theme === 'dark') {
            icon.classList.replace('fa-moon', 'fa-sun');
        } else {
            icon.classList.replace('fa-sun', 'fa-moon');
        }
    }
    
    // --- Dashboard ---
    function renderDashboard() {
        const tasks = StorageAPI.getTasks();
        const dates = StorageAPI.getDates();
        const notes = StorageAPI.getNotes();
        
        const pendingTasks = tasks.filter(t => !t.completed);
        dashTaskCount.textContent = pendingTasks.length;
        dashDateCount.textContent = dates.length;
        dashNoteCount.textContent = notes.length;
        
        // Quick Tasks (max 4)
        quickTasksList.innerHTML = '';
        pendingTasks.slice(0, 4).forEach(task => {
            const li = document.createElement('li');
            li.className = 'list-item task-item';
            li.innerHTML = `
                <div class="item-content">
                    <div class="checkbox-custom" data-id="${task.id}"></div>
                    <span class="item-text">${escapeHtml(task.text)}</span>
                </div>
            `;
            quickTasksList.appendChild(li);
        });
        if (pendingTasks.length === 0) {
            quickTasksList.innerHTML = '<li class="list-item"><div class="item-content"><span class="item-text" style="color:var(--text-muted)">All caught up!</span></div></li>';
        }
        
        // Quick Timetable (Today's schedule)
        renderQuickTimetable();
    }
    
    function renderQuickTimetable() {
        const schedule = StorageAPI.getTimetable();
        const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const todayStr = dayNames[new Date().getDay()]; // wed
        
        quickTimetable.innerHTML = '';
        
        if (todayStr === 'sun' || todayStr === 'sat') {
            quickTimetable.innerHTML = '<div class="list-item"><div class="item-content"><span class="item-text">Weekend! No classes today.</span></div></div>';
            return;
        }
        
        let foundClasses = false;
        
        // Display today's non-empty slots
        schedule.forEach(slot => {
            const subject = slot[todayStr];
            if (subject && subject.trim() !== '') {
                foundClasses = true;
                const div = document.createElement('div');
                div.className = 'list-item';
                div.innerHTML = `
                    <div class="item-content">
                        <span style="font-weight: 600; width: 80px; color: var(--primary)">${slot.timeSlot}</span>
                        <span class="item-text">${escapeHtml(subject)}</span>
                    </div>
                `;
                quickTimetable.appendChild(div);
            }
        });
        
        if (!foundClasses) {
            quickTimetable.innerHTML = '<div class="list-item"><div class="item-content"><span class="item-text">No classes scheduled for today.</span></div></div>';
        }
    }
    
    // --- Tasks ---
    function renderTasks() {
        const tasks = StorageAPI.getTasks();
        tasksList.innerHTML = '';
        
        if (tasks.length === 0) {
            tasksList.innerHTML = `<li class="list-item" style="justify-content:center; color: var(--text-muted);">No tasks added yet</li>`;
            return;
        }
        
        tasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `list-item task-item ${task.completed ? 'completed' : ''}`;
            li.innerHTML = `
                <div class="item-content">
                    <div class="checkbox-custom" data-id="${task.id}"></div>
                    <span class="item-text">${escapeHtml(task.text)}</span>
                </div>
                <button class="btn-icon delete-btn" data-id="${task.id}" title="Delete Task">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;
            tasksList.appendChild(li);
        });
    }
    
    function handleTaskAction(e) {
        const checkbox = e.target.closest('.checkbox-custom');
        const delBtn = e.target.closest('.delete-btn');
        
        if (checkbox) {
            const id = checkbox.dataset.id;
            StorageAPI.toggleTask(id);
            renderAll(); // Renders dashboard & tasks
        } else if (delBtn) {
            const id = delBtn.dataset.id;
            StorageAPI.deleteTask(id);
            renderAll();
        }
    }
    
    // --- Dates ---
    function renderDates() {
        const dates = StorageAPI.getDates();
        datesList.innerHTML = '';
        
        if (dates.length === 0) {
            datesList.innerHTML = `<li class="list-item" style="justify-content:center; color: var(--text-muted); grid-column: 1/-1;">No dates added yet</li>`;
            return;
        }
        
        dates.forEach(d => {
            const dateObj = new Date(d.date + "T00:00:00"); // Avoid timezone shift
            const month = dateObj.toLocaleDateString('en-US', { month: 'short' });
            const day = dateObj.toLocaleDateString('en-US', { day: '2-digit' });
            const year = dateObj.toLocaleDateString('en-US', { year: 'numeric' });
            
            // Check if upcoming
            const now = new Date();
            now.setHours(0,0,0,0);
            const isToday = now.getTime() === dateObj.getTime();
            const isPast = dateObj.getTime() < now.getTime();
            
            let colorStlye = isPast ? 'filter: grayscale(1); opacity: 0.6;' : '';
            if (isToday) {
                colorStlye = 'border-color: var(--primary); box-shadow: 0 0 15px rgba(99, 102, 241, 0.2);';
            }
            
            const li = document.createElement('li');
            li.className = 'date-card';
            li.style = colorStlye;
            li.innerHTML = `
                <div style="display:flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
                    <div>
                        <div class="date-month">${month} ${year}</div>
                        <div class="date-day">${day}</div>
                    </div>
                    <button class="btn-icon delete-btn" data-id="${d.id}" title="Delete Date">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
                <div class="date-title">${escapeHtml(d.title)}</div>
                ${isToday ? '<div style="margin-top:0.5rem; font-size:0.8rem; font-weight: 600; color:var(--primary)">Today!</div>' : ''}
            `;
            datesList.appendChild(li);
        });
    }
    
    function handleDateAction(e) {
        const delBtn = e.target.closest('.delete-btn');
        if (delBtn) {
            StorageAPI.deleteDate(delBtn.dataset.id);
            renderAll(); // Renders dates, dashboard, & calendar
        }
    }
    
    // --- Notes ---
    function renderNotes() {
        const notes = StorageAPI.getNotes();
        notesList.innerHTML = '';
        
        // Add new note card
        const addNewCard = document.createElement('div');
        addNewCard.className = 'note-card add-new';
        addNewCard.innerHTML = `
            <i class="fa-solid fa-plus" style="font-size: 2rem; margin-bottom: 0.5rem;"></i>
            <h3>Create Note</h3>
        `;
        addNewCard.addEventListener('click', openAddNoteModal);
        notesList.appendChild(addNewCard);
        
        notes.forEach(note => {
            const dateStr = new Date(note.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
            
            const card = document.createElement('div');
            card.className = 'note-card';
            card.dataset.id = note.id;
            card.innerHTML = `
                <div class="note-header">
                    <span class="note-title">${escapeHtml(note.title)}</span>
                    <button class="btn-icon delete-btn" data-id="${note.id}" style="margin: -0.5rem -0.5rem 0 0" title="Delete Note">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
                <div class="note-body">${escapeHtml(note.body)}</div>
                <div class="note-date">Edited ${dateStr}</div>
            `;
            
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.delete-btn')) {
                    openEditNoteModal(note);
                }
            });
            
            notesList.appendChild(card);
        });
    }
    
    function handleNoteDelete(e) {
        const delBtn = e.target.closest('.delete-btn');
        if (delBtn) {
            e.stopPropagation(); // prevent opening modal
            StorageAPI.deleteNote(delBtn.dataset.id);
            renderAll();
        }
    }
    
    function openAddNoteModal() {
        noteIdOpt.value = '';
        noteTitle.value = '';
        noteBody.value = '';
        noteModalTitle.textContent = 'Create Note';
        noteModal.classList.add('show');
        setTimeout(() => noteTitle.focus(), 100);
    }
    
    function openEditNoteModal(note) {
        noteIdOpt.value = note.id;
        noteTitle.value = note.title;
        noteBody.value = note.body;
        noteModalTitle.textContent = 'Edit Note';
        noteModal.classList.add('show');
        setTimeout(() => noteBody.focus(), 100);
    }
    
    function closeModal(modalElement) {
        modalElement.classList.remove('show');
    }
    
    // --- Timetable ---
    function renderTimetable() {
        const schedule = StorageAPI.getTimetable();
        timetableDisplay.innerHTML = '';
        
        schedule.forEach(slot => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${escapeHtml(slot.timeSlot)}</td>
                <td>${escapeHtml(slot.mon || '-')}</td>
                <td>${escapeHtml(slot.tue || '-')}</td>
                <td>${escapeHtml(slot.wed || '-')}</td>
                <td>${escapeHtml(slot.thu || '-')}</td>
                <td>${escapeHtml(slot.fri || '-')}</td>
            `;
            timetableDisplay.appendChild(tr);
        });
    }
    
    function openTimetableEditor() {
        const schedule = StorageAPI.getTimetable();
        timetableEditorBody.innerHTML = '';
        
        schedule.forEach(slot => {
            addTimetableEditorRow(slot);
        });
        
        timetableModal.classList.add('show');
    }
    
    function addTimetableEditorRow(slot = { id: Date.now().toString(36), timeSlot: '', mon: '', tue: '', wed: '', thu: '', fri: '' }) {
        const tr = document.createElement('tr');
        tr.dataset.id = slot.id;
        tr.innerHTML = `
            <td><input type="text" class="editor-input slot-time" value="${escapeHtml(slot.timeSlot)}" placeholder="Time (e.g. 09:00 AM)"></td>
            <td><input type="text" class="editor-input slot-mon" value="${escapeHtml(slot.mon)}" placeholder="-"></td>
            <td><input type="text" class="editor-input slot-tue" value="${escapeHtml(slot.tue)}" placeholder="-"></td>
            <td><input type="text" class="editor-input slot-wed" value="${escapeHtml(slot.wed)}" placeholder="-"></td>
            <td><input type="text" class="editor-input slot-thu" value="${escapeHtml(slot.thu)}" placeholder="-"></td>
            <td><input type="text" class="editor-input slot-fri" value="${escapeHtml(slot.fri)}" placeholder="-"></td>
            <td>
                <button type="button" class="btn-icon delete-btn remove-slot-btn" title="Remove row">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        
        tr.querySelector('.remove-slot-btn').addEventListener('click', () => {
            tr.remove();
        });
        
        timetableEditorBody.appendChild(tr);
    }
    
    function saveTimetable() {
        const rows = timetableEditorBody.querySelectorAll('tr');
        const newSchedule = [];
        
        rows.forEach(row => {
            newSchedule.push({
                id: row.dataset.id,
                timeSlot: row.querySelector('.slot-time').value.trim(),
                mon: row.querySelector('.slot-mon').value.trim(),
                tue: row.querySelector('.slot-tue').value.trim(),
                wed: row.querySelector('.slot-wed').value.trim(),
                thu: row.querySelector('.slot-thu').value.trim(),
                fri: row.querySelector('.slot-fri').value.trim(),
            });
        });
        
        StorageAPI.saveTimetable(newSchedule);
        renderAll();
        closeModal(timetableModal);
    }
    
    // --- Calendar ---
    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        
        // Month names
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        calendarMonthYear.textContent = `${monthNames[month]} ${year}`;
        
        // Days config
        const firstDay = new Date(year, month, 1).getDay(); // 0(Sun) - 6(Sat)
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const prevMonthDays = new Date(year, month, 0).getDate();
        
        // Get Dates for events
        const customDates = StorageAPI.getDates();
        
        calendarDays.innerHTML = '';
        
        // Previous month padding
        for (let i = firstDay; i > 0; i--) {
            const dayNum = prevMonthDays - i + 1;
            calendarDays.appendChild(createCalendarDay(year, month - 1, dayNum, true, customDates));
        }
        
        // Current month days
        const today = new Date();
        for (let i = 1; i <= daysInMonth; i++) {
            const isToday = today.getDate() === i && today.getMonth() === month && today.getFullYear() === year;
            calendarDays.appendChild(createCalendarDay(year, month, i, false, customDates, isToday));
        }
        
        // Next month padding (to fill 42 cells grid if necessary)
        const totalCellsOccupied = firstDay + daysInMonth;
        const nextMonthPadding = 42 - totalCellsOccupied;
        // if nextMonthPadding > 7, maybe only fill until multiple of 7
        const finalPadding = nextMonthPadding >= 7 && totalCellsOccupied <= 35 ? nextMonthPadding - 7 : nextMonthPadding;
        
        for (let i = 1; i <= finalPadding; i++) {
            calendarDays.appendChild(createCalendarDay(year, month + 1, i, true, customDates));
        }
    }
    
    function createCalendarDay(year, month, dayNum, isOtherMonth, appDates, isToday = false) {
        const div = document.createElement('div');
        div.className = `calendar-day ${isOtherMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`;
        
        // Fixed date object creation to avoid timezone issue
        // Adjust month/year for prev/next
        let actualM = month;
        let actualY = year;
        if(month < 0) { actualM = 11; actualY--; }
        if(month > 11) { actualM = 0; actualY++; }
        
        const dateStr = `${actualY}-${String(actualM + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
        
        // Find events for this date
        const dayEvents = appDates.filter(d => d.date === dateStr);
        let eventsHtml = '';
        if (dayEvents.length > 0) {
            eventsHtml = `<div class="day-events">
                ${dayEvents.slice(0, 3).map(e => `<div class="day-event" title="${escapeHtml(e.title)}">${escapeHtml(e.title)}</div>`).join('')}
                ${dayEvents.length > 3 ? `<div style="font-size: 0.7rem; color: var(--text-muted);">+${dayEvents.length - 3} more</div>` : ''}
            </div>`;
        }
        
        div.innerHTML = `
            <div class="day-number">${dayNum}</div>
            ${eventsHtml}
        `;
        return div;
    }
    
    // --- Event Listeners Setup ---
    function setupEventListeners() {
        // Nav Links
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                switchView(item.dataset.view);
            });
        });
        
        // Quick buttons
        goToTasksBtn.addEventListener('click', () => switchView('tasks'));
        goToTimetableBtn.addEventListener('click', () => switchView('timetable'));
        
        // Theme Toggle
        themeToggle.addEventListener('click', () => {
            const current = body.getAttribute('data-theme');
            setTheme(current === 'dark' ? 'light' : 'dark');
        });
        
        // Notify Toggle (Bonus logic)
        notifyToggle.addEventListener('click', () => {
            if (!("Notification" in window)) {
                alert("This browser does not support desktop notifications.");
                return;
            }
            if (Notification.permission === "granted") {
                new Notification("Planner App", { body: "Notifications are already enabled! You'll be reminded of tasks here." });
            } else if (Notification.permission !== "denied") {
                Notification.requestPermission().then(permission => {
                    if (permission === "granted") {
                        notifyToggle.classList.add('active');
                        notifyToggle.style.color = "var(--primary)";
                        new Notification("Planner App", { body: "Notifications enabled successfully!" });
                    }
                });
            }
        });
        
        // Task Add
        addTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (text) {
        StorageAPI.addTask(text);
        taskInput.value = '';
        renderAll();

        // 🔥 ADD THIS LINE
        showNotification("✅ Task Added!");
    }
});
        
        // Task List events (Check/Uncheck/Delete)
        tasksList.addEventListener('click', handleTaskAction);
        quickTasksList.addEventListener('click', handleTaskAction);
        
        // Date Add
        addDateForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = dateTitleInput.value.trim();
            const dateVal = dateValueInput.value;
            if (title && dateVal) {
                StorageAPI.addDate(title, dateVal);
                dateTitleInput.value = '';
                dateValueInput.value = '';
                renderAll();
            }
        });
        
        // Dates delete
        datesList.addEventListener('click', handleDateAction);
        
        // Note Add/Edit Submit
        noteForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = noteTitle.value.trim();
            const bodyText = noteBody.value.trim();
            const id = noteIdOpt.value;
            
            if (title && bodyText) {
                StorageAPI.saveNote({ id, title, body: bodyText });
                closeModal(noteModal);
                renderAll();
            }
        });
        
        // Notes open add
        addNoteBtn.addEventListener('click', openAddNoteModal);
        
        // Notes delete
        notesList.addEventListener('click', handleNoteDelete);
        
        // Modal closes
        document.querySelectorAll('.close-modal, .close-modal-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                closeModal(e.target.closest('.modal'));
            });
        });
        
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                closeModal(e.target);
            }
        });
        
        // Timetable
        editTimetableBtn.addEventListener('click', openTimetableEditor);
        addTimeSlotBtn.addEventListener('click', () => addTimetableEditorRow());
        saveTimetableBtn.addEventListener('click', saveTimetable);
        
        // Calendar
        prevMonthBtn.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        });
        
        nextMonthBtn.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        });
    }
    
    // Utilities
    function escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }
    
    // Boot
    init();
});
