class QuestManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        this.overlayMode = false;
        
        this.initializeElements();
        this.setupEventListeners();
        this.renderTasks();
    }

    initializeElements() {
        this.questWindow = document.getElementById('questWindow');
        this.questList = document.getElementById('questList');
        this.addQuestBtn = document.getElementById('addQuestBtn');
        this.exportBtn = document.getElementById('exportBtn');
        this.toggleOverlayBtn = document.getElementById('toggleOverlayBtn');
        this.minimizeBtn = document.getElementById('minimizeBtn');
        this.dragHandle = document.getElementById('dragHandle');
        this.modal = document.getElementById('addQuestModal');
        this.closeModal = document.getElementById('closeModal');
        this.addQuestForm = document.getElementById('addQuestForm');
    }

    setupEventListeners() {
        // Modal controls
        this.addQuestBtn.addEventListener('click', () => this.openModal());
        this.closeModal.addEventListener('click', () => this.closeModalHandler());
        this.addQuestForm.addEventListener('submit', (e) => this.addQuest(e));
        
        // Window controls
        this.exportBtn.addEventListener('click', () => this.exportTasks());
        this.toggleOverlayBtn.addEventListener('click', () => this.toggleOverlay());
        this.minimizeBtn.addEventListener('click', () => this.toggleMinimize());
        
        // Dragging functionality
        this.questWindow.addEventListener('mousedown', (e) => this.startDrag(e));
        document.addEventListener('mousemove', (e) => this.drag(e));
        document.addEventListener('mouseup', () => this.stopDrag());
        
        // Close modal on outside click
        window.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModalHandler();
            }
        });

        // Auto-save on page unload
        window.addEventListener('beforeunload', () => this.saveTasks());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'n') {
                e.preventDefault();
                this.openModal();
            }
            if (e.key === 'Escape') {
                this.closeModalHandler();
            }
        });
    }

    openModal() {
        this.modal.style.display = 'block';
        document.getElementById('questTitle').focus();
    }

    closeModalHandler() {
        this.modal.style.display = 'none';
        this.addQuestForm.reset();
    }

    addQuest(e) {
        e.preventDefault();
        
        const title = document.getElementById('questTitle').value.trim();
        const description = document.getElementById('questDesc').value.trim();
        const target = parseInt(document.getElementById('questTarget').value);

        if (!title || !description || target <= 0) {
            alert('Please fill in all fields correctly!');
            return;
        }

        const newTask = {
            id: Date.now(),
            title,
            description,
            currentProgress: 0,
            targetProgress: target,
            completed: false,
            dateAdded: new Date().toISOString(),
            dateCompleted: null,
            dateDeleted: null
        };

        this.tasks.push(newTask);
        this.saveTasks();
        this.renderTasks();
        this.closeModalHandler();
        
        // Add animation to new item
        setTimeout(() => {
            const newItem = document.querySelector(`[data-task-id="${newTask.id}"]`);
            if (newItem) {
                newItem.classList.add('new-item');
            }
        }, 100);
    }

    renderTasks() {
        // Sort tasks: incomplete first, completed at bottom
        const activeTasks = this.tasks.filter(task => !task.completed);
        const completedTasks = this.tasks.filter(task => task.completed);
        const sortedTasks = [...activeTasks, ...completedTasks];

        this.questList.innerHTML = '';

        sortedTasks.forEach((task, index) => {
            const taskElement = this.createTaskElement(task, index);
            this.questList.appendChild(taskElement);
        });
    }

    createTaskElement(task, index) {
        const taskDiv = document.createElement('div');
        taskDiv.className = `quest-item ${task.completed ? 'completed' : ''}`;
        taskDiv.setAttribute('data-task-id', task.id);

        taskDiv.innerHTML = `
            <div class="quest-title">${task.title}</div>
            <div class="quest-desc">${task.description}</div>
            <div class="quest-progress">
                <div class="progress-controls">
                    <button class="progress-btn minus" onclick="questManager.decreaseProgress(${task.id})">−</button>
                    <div class="progress-display">${task.currentProgress} / ${task.targetProgress}</div>
                    <button class="progress-btn plus" onclick="questManager.increaseProgress(${task.id})">+</button>
                </div>
                <div class="quest-actions">
                    <button class="action-btn delete-btn" onclick="questManager.deleteTask(${task.id})" title="Delete Quest">✖</button>
                </div>
            </div>
            <div class="move-controls">
                ${index > 0 ? `<button class="action-btn move-btn" onclick="questManager.moveTaskUp(${task.id})" title="Move Up">↑</button>` : ''}
                ${index < this.tasks.length - 1 ? `<button class="action-btn move-btn" onclick="questManager.moveTaskDown(${task.id})" title="Move Down">↓</button>` : ''}
            </div>
        `;

        return taskDiv;
    }

    increaseProgress(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task || task.currentProgress >= task.targetProgress) return;

        task.currentProgress++;
        if (task.currentProgress >= task.targetProgress) {
            task.completed = true;
            task.dateCompleted = new Date().toISOString();
        }

        this.saveTasks();
        this.renderTasks();
    }

    decreaseProgress(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task || task.currentProgress <= 0) return;

        task.currentProgress--;
        if (task.completed && task.currentProgress < task.targetProgress) {
            task.completed = false;
            task.dateCompleted = null;
        }

        this.saveTasks();
        this.renderTasks();
    }

    deleteTask(taskId) {
        if (!confirm('Delete this quest?')) return;

        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            this.tasks[taskIndex].dateDeleted = new Date().toISOString();
            this.tasks.splice(taskIndex, 1);
            this.saveTasks();
            this.renderTasks();
        }
    }

    moveTaskUp(taskId) {
        const index = this.tasks.findIndex(t => t.id === taskId);
        if (index <= 0) return;

        [this.tasks[index], this.tasks[index - 1]] = [this.tasks[index - 1], this.tasks[index]];
        this.saveTasks();
        this.renderTasks();
    }

    moveTaskDown(taskId) {
        const index = this.tasks.findIndex(t => t.id === taskId);
        if (index >= this.tasks.length - 1) return;

        [this.tasks[index], this.tasks[index + 1]] = [this.tasks[index + 1], this.tasks[index]];
        this.saveTasks();
        this.renderTasks();
    }

    toggleOverlay() {
        this.overlayMode = !this.overlayMode;
        this.questWindow.classList.toggle('overlay-mode', this.overlayMode);
        this.toggleOverlayBtn.classList.toggle('active', this.overlayMode);
        this.toggleOverlayBtn.textContent = this.overlayMode ? '📌 Normal Mode' : '📌 Overlay Mode';
    }

    toggleMinimize() {
        this.questWindow.classList.toggle('minimized');
        this.minimizeBtn.textContent = this.questWindow.classList.contains('minimized') ? '+' : '−';
    }

    startDrag(e) {
        if (e.target.closest('.quest-header') && !e.target.closest('button')) {
            this.isDragging = true;
            this.questWindow.classList.add('dragging');
            
            const rect = this.questWindow.getBoundingClientRect();
            this.dragOffset.x = e.clientX - rect.left;
            this.dragOffset.y = e.clientY - rect.top;
            
            e.preventDefault();
        }
    }

    drag(e) {
        if (!this.isDragging) return;
        
        e.preventDefault();
        const x = e.clientX - this.dragOffset.x;
        const y = e.clientY - this.dragOffset.y;
        
        // Keep within viewport bounds
        const maxX = window.innerWidth - this.questWindow.offsetWidth;
        const maxY = window.innerHeight - this.questWindow.offsetHeight;
        
        this.questWindow.style.left = `${Math.max(0, Math.min(x, maxX))}px`;
        this.questWindow.style.top = `${Math.max(0, Math.min(y, maxY))}px`;
        this.questWindow.style.right = 'auto';
    }

    stopDrag() {
        if (this.isDragging) {
            this.isDragging = false;
            this.questWindow.classList.remove('dragging');
        }
    }

    exportTasks() {
        const exportData = this.tasks.map(task => ({
            title: task.title,
            description: task.description,
            progress: `${task.currentProgress}/${task.targetProgress}`,
            status: task.completed ? 'Completed' : 'In Progress',
            dateAdded: new Date(task.dateAdded).toLocaleDateString(),
            dateCompleted: task.dateCompleted ? new Date(task.dateCompleted).toLocaleDateString() : '',
            dateDeleted: task.dateDeleted ? new Date(task.dateDeleted).toLocaleDateString() : ''
        }));

        const csvContent = this.convertToCSV(exportData);
        this.downloadFile(csvContent, 'quest-log-export.csv', 'text/csv');
    }

    convertToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csvRows = [headers.join(',')];
        
        data.forEach(row => {
            const values = headers.map(header => {
                const value = row[header];
                return `"${String(value).replace(/"/g, '""')}"`;
            });
            csvRows.push(values.join(','));
        });
        
        return csvRows.join('\n');
    }

    downloadFile(content, filename, contentType) {
        const blob = new Blob([content], { type: contentType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    saveTasks() {
        localStorage.setItem('questOverlayTasks', JSON.stringify(this.tasks));
    }

    loadTasks() {
        const saved = localStorage.getItem('questOverlayTasks');
        return saved ? JSON.parse(saved) : [];
    }
}

// Initialize the quest manager when page loads
let questManager;
document.addEventListener('DOMContentLoaded', () => {
    questManager = new QuestManager();
});
