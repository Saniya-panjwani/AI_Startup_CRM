/**
 * AI Startup CRM - Task Manager Script
 * Handles listing, completion states, lead association dropdowns, and statistics calculation.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Set default date in modal to today
    document.getElementById('task-due').value = new Date().toISOString().split('T')[0];
    
    populateLeadsDropdown();
    renderTasks();
    initSubmitListener();
    initClearListener();
});

// 1. POPULATE MODAL LEADS SELECTOR
function populateLeadsDropdown() {
    const select = document.getElementById('task-lead-select');
    if (!select) return;

    const leads = db.getLeads();
    
    // Clear custom options except placeholder
    select.innerHTML = '<option value="">-- No Association (General Task) --</option>';
    
    leads.forEach(lead => {
        const option = document.createElement('option');
        option.value = lead.id;
        option.textContent = `${lead.name} (${lead.company})`;
        select.appendChild(option);
    });
}

// 2. RENDER PENDING & COMPLETED TASKS
function renderTasks() {
    const activeList = document.getElementById('active-tasks-list');
    const completedList = document.getElementById('completed-tasks-list');
    const focusList = document.getElementById('focus-tasks-list');

    if (!activeList || !completedList) return;

    const allTasks = db.getTasks();
    const pendingTasks = allTasks.filter(t => t.status === 'Pending');
    const completedTasks = allTasks.filter(t => t.status === 'Completed');

    // Sort pending tasks: High priority first, then date
    const priorityWeight = { High: 3, Medium: 2, Low: 1 };
    pendingTasks.sort((a, b) => {
        if (priorityWeight[b.priority] !== priorityWeight[a.priority]) {
            return priorityWeight[b.priority] - priorityWeight[a.priority];
        }
        return new Date(a.dueDate) - new Date(b.dueDate);
    });

    // Sort completed tasks by due date descending
    completedTasks.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));

    // A. Render Active Tasks
    if (pendingTasks.length === 0) {
        activeList.innerHTML = `
            <div class="text-center text-muted py-4">
                <i class="bi bi-patch-check-fill text-success d-block mb-2" style="font-size: 1.8rem;"></i>
                No active tasks. You're all caught up!
            </div>
        `;
    } else {
        activeList.innerHTML = pendingTasks.map(task => {
            const lead = task.leadId ? db.getLeadById(task.leadId) : null;
            const associationHtml = lead 
                ? `<span class="badge bg-secondary-subtle text-info mt-1" style="font-size: 0.75rem;"><i class="bi bi-person me-1"></i>${lead.name} (${lead.company})</span>`
                : '';
            
            return `
                <div class="task-item">
                    <div class="d-flex align-items-center gap-3">
                        <div class="task-checkbox" onclick="toggleTaskStatus('${task.id}', 'Pending')"></div>
                        <div>
                            <span class="task-title text-white fw-semibold" style="font-size: 0.95rem;">${task.title}</span>
                            <div class="d-flex align-items-center gap-2 mt-1">
                                <span class="text-muted small"><i class="bi bi-calendar-event me-1"></i>Due: ${task.dueDate}</span>
                                ${associationHtml}
                            </div>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-3">
                        <span class="task-priority-badge ${task.priority}">${task.priority}</span>
                        <button class="btn btn-sm btn-secondary-neon p-2" style="border-color: var(--color-danger); color: var(--color-danger);" onclick="deleteTask('${task.id}')">
                            <i class="bi bi-trash-fill"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // B. Render Completed Tasks
    if (completedTasks.length === 0) {
        completedList.innerHTML = `
            <div class="text-center text-muted py-3" style="font-size: 0.85rem;">
                No completed tasks yet. Mark tasks finished to see them here!
            </div>
        `;
    } else {
        completedList.innerHTML = completedTasks.map(task => {
            const lead = task.leadId ? db.getLeadById(task.leadId) : null;
            const associationHtml = lead 
                ? `<span class="badge bg-secondary-subtle text-subtle mt-1" style="font-size: 0.75rem;"><i class="bi bi-person me-1"></i>${lead.name}</span>`
                : '';
            
            return `
                <div class="task-item completed">
                    <div class="d-flex align-items-center gap-3">
                        <div class="task-checkbox checked" onclick="toggleTaskStatus('${task.id}', 'Completed')">
                            <i class="bi bi-check" style="font-size: 1.1rem; line-height: 1;"></i>
                        </div>
                        <div>
                            <span class="task-title text-white fw-semibold" style="font-size: 0.95rem;">${task.title}</span>
                            <div class="d-flex align-items-center gap-2 mt-1">
                                <span class="text-muted small"><i class="bi bi-calendar-event me-1"></i>Due: ${task.dueDate}</span>
                                ${associationHtml}
                            </div>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-3">
                        <span class="task-priority-badge ${task.priority}">${task.priority}</span>
                        <button class="btn btn-sm btn-secondary-neon p-2" style="border-color: var(--color-danger); color: var(--color-danger);" onclick="deleteTask('${task.id}')">
                            <i class="bi bi-trash-fill"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // C. Render Critical Focus Panel (High priority active items)
    const highPriorityTasks = pendingTasks.filter(t => t.priority === 'High');
    if (!focusList) return;

    if (highPriorityTasks.length === 0) {
        focusList.innerHTML = `
            <div class="p-3 text-center text-muted border border-dashed rounded" style="border-color: var(--border-color) !important; font-size: 0.85rem;">
                No high-priority tasks pending. Good job!
            </div>
        `;
    } else {
        focusList.innerHTML = highPriorityTasks.map(task => {
            const lead = task.leadId ? db.getLeadById(task.leadId) : null;
            return `
                <div class="p-3 rounded glass-card" style="border-left: 3px solid var(--color-danger); background-color: rgba(239, 68, 68, 0.02);">
                    <div class="fw-semibold text-white mb-1" style="font-size: 0.9rem;">${task.title}</div>
                    <div class="d-flex justify-content-between align-items-center mt-2">
                        <span class="text-muted" style="font-size: 0.75rem;"><i class="bi bi-alarm-fill me-1 text-danger"></i>Due: ${task.dueDate}</span>
                        ${lead ? `<span class="badge bg-secondary text-white-50" style="font-size: 0.7rem;">${lead.company}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    // D. Update Metrics Labels
    document.getElementById('active-tasks-badge').textContent = `${pendingTasks.length} Pending`;
    document.getElementById('stat-active-count').textContent = pendingTasks.length;
    document.getElementById('stat-completed-count').textContent = completedTasks.length;
    document.getElementById('stat-high-count').textContent = highPriorityTasks.length;
}

// 3. TASK COMPLETION & DELETION ACTIONS
function toggleTaskStatus(id, currentStatus) {
    const newStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
    db.updateTask(id, { status: newStatus });
    renderTasks();
}

function deleteTask(id) {
    if (confirm('Delete this task permanently?')) {
        db.deleteTask(id);
        renderTasks();
    }
}

// 4. CLEAR COMPLETED TASK ACTIONS
function initClearListener() {
    const clearBtn = document.getElementById('clear-completed-btn');
    if (!clearBtn) return;

    clearBtn.addEventListener('click', () => {
        const completed = db.getTasks().filter(t => t.status === 'Completed');
        if (completed.length === 0) return;

        if (confirm(`Are you sure you want to delete all ${completed.length} completed tasks?`)) {
            completed.forEach(task => {
                db.deleteTask(task.id);
            });
            renderTasks();
        }
    });
}

// 5. ADD TASK FORM ACTIONS
function initSubmitListener() {
    const form = document.getElementById('add-task-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const taskData = {
            title: document.getElementById('task-title').value,
            leadId: document.getElementById('task-lead-select').value,
            dueDate: document.getElementById('task-due').value,
            priority: document.getElementById('task-priority').value,
            status: 'Pending'
        };

        db.addTask(taskData);
        renderTasks();

        // Close Modal & Reset Form
        const modalEl = document.getElementById('addTaskModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        modal.hide();
        form.reset();
        
        // Reset due date to today
        document.getElementById('task-due').value = new Date().toISOString().split('T')[0];
    });
}
