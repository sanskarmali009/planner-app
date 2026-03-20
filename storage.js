// js/storage.js

const STORAGE_KEYS = {
    TASKS: 'planner_tasks',
    DATES: 'planner_dates',
    NOTES: 'planner_notes',
    TIMETABLE: 'planner_timetable',
    THEME: 'planner_theme'
};

class StorageAPI {
    // Generic
    static _get(key, defaultValue = []) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (error) {
            console.error(`Error reading ${key} from localStorage`, error);
            return defaultValue;
        }
    }

    static _save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error(`Error saving ${key} to localStorage`, error);
            return false;
        }
    }

    static _generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2);
    }

    // Tasks (id, text, completed, createdAt)
    static getTasks() {
        return this._get(STORAGE_KEYS.TASKS, []);
    }

    static saveTasks(tasks) {
        return this._save(STORAGE_KEYS.TASKS, tasks);
    }

    static addTask(text) {
        const tasks = this.getTasks();
        const newTask = {
            id: this._generateId(),
            text,
            completed: false,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
        this.saveTasks(tasks);
        return newTask;
    }

    static toggleTask(id) {
        const tasks = this.getTasks();
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks(tasks);
        }
        return task;
    }

    static deleteTask(id) {
        const tasks = this.getTasks().filter(t => t.id !== id);
        this.saveTasks(tasks);
    }
    
    // Dates (id, title, date, createdAt)
    static getDates() {
        return this._get(STORAGE_KEYS.DATES, []);
    }

    static saveDates(dates) {
        return this._save(STORAGE_KEYS.DATES, dates);
    }

    static addDate(title, dateStr) {
        const dates = this.getDates();
        const newDate = {
            id: this._generateId(),
            title,
            date: dateStr, // YYYY-MM-DD
            createdAt: new Date().toISOString()
        };
        
        // Keep sorted by upcoming date
        dates.push(newDate);
        dates.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        this.saveDates(dates);
        return newDate;
    }

    static deleteDate(id) {
        const dates = this.getDates().filter(d => d.id !== id);
        this.saveDates(dates);
    }

    // Notes (id, title, body, updatedAt)
    static getNotes() {
        return this._get(STORAGE_KEYS.NOTES, []);
    }

    static saveNotes(notes) {
        return this._save(STORAGE_KEYS.NOTES, notes);
    }

    static saveNote(noteData) {
        const notes = this.getNotes();
        const existingIndex = notes.findIndex(n => n.id === noteData.id);
        
        const note = {
            id: noteData.id || this._generateId(),
            title: noteData.title,
            body: noteData.body,
            updatedAt: new Date().toISOString()
        };

        if (existingIndex >= 0) {
            notes[existingIndex] = note;
        } else {
            // Newest first
            notes.unshift(note);
        }
        
        this.saveNotes(notes);
        return note;
    }

    static deleteNote(id) {
        const notes = this.getNotes().filter(n => n.id !== id);
        this.saveNotes(notes);
    }

    // Timetable (Array of objects { id, timeSlot, monday, tuesday, wednesday, thursday, friday })
    static getTimetable() {
        const defaultTimetable = [
            { id: this._generateId(), timeSlot: "09:00 AM", mon: "", tue: "", wed: "", thu: "", fri: "" },
            { id: this._generateId(), timeSlot: "10:00 AM", mon: "", tue: "", wed: "", thu: "", fri: "" },
            { id: this._generateId(), timeSlot: "11:00 AM", mon: "", tue: "", wed: "", thu: "", fri: "" },
            { id: this._generateId(), timeSlot: "12:00 PM", mon: "", tue: "", wed: "", thu: "", fri: "" },
            { id: this._generateId(), timeSlot: "01:00 PM", mon: "", tue: "", wed: "", thu: "", fri: "" }
        ];
        return this._get(STORAGE_KEYS.TIMETABLE, defaultTimetable);
    }

    static saveTimetable(timetable) {
        return this._save(STORAGE_KEYS.TIMETABLE, timetable);
    }

    // Theme ('light' | 'dark')
    static getTheme() {
        // Check system preference if no saved theme
        const saved = localStorage.getItem(STORAGE_KEYS.THEME);
        if (saved) return saved;
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    static saveTheme(theme) {
        localStorage.setItem(STORAGE_KEYS.THEME, theme);
    }
}
