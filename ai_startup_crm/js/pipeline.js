/**
 * AI Startup CRM - Sales Pipeline Logic
 * Implements Kanban drag-and-drop and detail drawer preview capabilities.
 */

let activeLeadId = null;

document.addEventListener('DOMContentLoaded', () => {
    renderPipeline();
    initDragAndDrop();
    initDetailPanelListeners();
});

// 1. RENDER PIPELINE CARDS
function renderPipeline() {
    const leads = db.getLeads();
    const stages = ['New', 'Contacted', 'Proposal', 'Negotiating', 'Won', 'Lost'];

    // Clear containers
    stages.forEach(stage => {
        const container = document.getElementById(`container-${stage.toLowerCase()}`);
        if (container) container.innerHTML = '';
    });

    // Group stats
    const stageStats = {
        New: { count: 0, val: 0 },
        Contacted: { count: 0, val: 0 },
        Proposal: { count: 0, val: 0 },
        Negotiating: { count: 0, val: 0 },
        Won: { count: 0, val: 0 },
        Lost: { count: 0, val: 0 }
    };

    // Populate cards
    leads.forEach(lead => {
        const stage = lead.status; // e.g. New, Contacted...
        if (!stageStats[stage]) return;

        stageStats[stage].count += 1;
        stageStats[stage].val += lead.value;

        const container = document.getElementById(`container-${stage.toLowerCase()}`);
        if (container) {
            // AI Badge Class
            let aiBadgeClass = 'high';
            if (lead.aiScore < 75) aiBadgeClass = 'medium';
            if (lead.aiScore < 40) aiBadgeClass = 'low';

            const card = document.createElement('div');
            card.className = 'kanban-card';
            card.draggable = true;
            card.dataset.id = lead.id;
            card.onclick = () => openLeadDetail(lead.id);

            card.innerHTML = `
                <div class="kanban-card-title text-white">${lead.name}</div>
                <div class="kanban-card-company">${lead.company}</div>
                <div class="kanban-card-footer">
                    <span class="kanban-card-value">$${lead.value.toLocaleString()}</span>
                    <span class="ai-score-badge ${aiBadgeClass}" style="font-size: 0.75rem; padding: 3px 8px;">
                        <i class="bi bi-robot" style="font-size: 0.75rem;"></i> ${lead.aiScore}%
                    </span>
                </div>
            `;
            container.appendChild(card);
        }
    });

    // Update headers KPI text
    stages.forEach(stage => {
        const lowerStage = stage.toLowerCase();
        const badge = document.getElementById(`badge-count-${lowerStage}`);
        const sumText = document.getElementById(`value-sum-${lowerStage}`);
        
        if (badge) badge.textContent = stageStats[stage].count;
        if (sumText) sumText.textContent = `$${stageStats[stage].val.toLocaleString()}`;
    });
}

// 2. HTML5 DRAG & DROP IMPLEMENTATION
function initDragAndDrop() {
    const board = document.getElementById('kanban-board-wrapper');
    if (!board) return;

    // Delegate drag start/end to card elements
    board.addEventListener('dragstart', (e) => {
        if (e.target.classList.contains('kanban-card')) {
            e.target.classList.add('dragging');
            e.dataTransfer.setData('text/plain', e.target.dataset.id);
            e.dataTransfer.effectAllowed = 'move';
        }
    });

    board.addEventListener('dragend', (e) => {
        if (e.target.classList.contains('kanban-card')) {
            e.target.classList.remove('dragging');
        }
    });

    // Set drop target listeners
    const containers = document.querySelectorAll('.kanban-cards-container');
    containers.forEach(container => {
        container.addEventListener('dragover', (e) => {
            e.preventDefault(); // allow drop
            const column = container.closest('.kanban-column');
            if (column) column.style.borderColor = 'rgba(0, 210, 255, 0.4)';
        });

        container.addEventListener('dragleave', (e) => {
            const column = container.closest('.kanban-column');
            if (column) column.style.borderColor = 'var(--border-color)';
        });

        container.addEventListener('drop', (e) => {
            e.preventDefault();
            const column = container.closest('.kanban-column');
            if (column) column.style.borderColor = 'var(--border-color)';

            const leadId = e.dataTransfer.getData('text/plain');
            const targetStatus = column.dataset.status; // e.g. "Proposal"

            if (leadId && targetStatus) {
                const lead = db.getLeadById(leadId);
                if (lead && lead.status !== targetStatus) {
                    db.updateLead(leadId, { status: targetStatus });
                    renderPipeline(); // re-draw cards and sums
                    
                    // If detail offcanvas is open for this lead, refresh
                    if (activeLeadId === leadId) {
                        openLeadDetail(leadId);
                    }
                }
            }
        });
    });
}

// 3. DETAIL DRAWER ACTIONS (Synced with leads.html)
function openLeadDetail(id) {
    const lead = db.getLeadById(id);
    if (!lead) return;

    activeLeadId = id;

    // Load static values
    document.getElementById('detail-name').textContent = lead.name;
    document.getElementById('detail-company').textContent = lead.company;
    document.getElementById('detail-value').textContent = `$${lead.value.toLocaleString()}`;
    document.getElementById('detail-status').textContent = lead.status;
    document.getElementById('detail-email').textContent = lead.email || 'N/A';
    document.getElementById('detail-phone').textContent = lead.phone || 'N/A';
    document.getElementById('detail-source').textContent = lead.source;
    document.getElementById('detail-date').textContent = lead.dateCreated;

    // AI Details
    const aiBadge = document.getElementById('detail-ai-score-badge');
    aiBadge.textContent = `${lead.aiScore}%`;
    
    let aiBadgeClass = 'high';
    if (lead.aiScore < 75) aiBadgeClass = 'medium';
    if (lead.aiScore < 40) aiBadgeClass = 'low';
    aiBadge.className = `ai-score-badge ${aiBadgeClass}`;

    document.getElementById('detail-ai-insight').textContent = lead.aiInsight;

    // Set Initials Badge
    const nameParts = lead.name.split(' ');
    const initials = nameParts.length > 1 
        ? nameParts[0][0] + nameParts[1][0] 
        : nameParts[0][0] + (nameParts[0][1] || '');
    document.getElementById('detail-initials-badge').textContent = initials.toUpperCase();

    // Populate Tasks and Timeline inside drawer
    renderLeadTasks(id);
    renderLeadTimeline(id);

    // Show Drawer
    const detailDrawer = new bootstrap.Offcanvas(document.getElementById('leadDetailOffcanvas'));
    detailDrawer.show();
}

function renderLeadTasks(leadId) {
    const container = document.getElementById('detail-task-list');
    if (!container) return;

    const tasks = db.getTasks().filter(t => t.leadId === leadId);

    if (tasks.length === 0) {
        container.innerHTML = `<div class="text-muted text-center py-3" style="font-size: 0.85rem;"><i class="bi bi-check-circle me-1"></i>No tasks scheduled.</div>`;
        return;
    }

    container.innerHTML = tasks.map(task => {
        const isChecked = task.status === 'Completed';
        return `
            <div class="task-item ${isChecked ? 'completed' : ''}">
                <div class="d-flex align-items-center gap-3">
                    <div class="task-checkbox ${isChecked ? 'checked' : ''}" onclick="toggleLeadTask('${task.id}', '${task.status}')">
                        ${isChecked ? '<i class="bi bi-check" style="font-size: 1.1rem; line-height: 1;"></i>' : ''}
                    </div>
                    <div>
                        <span class="task-title text-white fw-medium" style="font-size: 0.9rem;">${task.title}</span>
                        <div class="text-muted" style="font-size: 0.75rem;"><i class="bi bi-calendar-event me-1"></i>Due: ${task.dueDate}</div>
                    </div>
                </div>
                <span class="task-priority-badge ${task.priority}">${task.priority}</span>
            </div>
        `;
    }).join('');
}

function toggleLeadTask(taskId, currentStatus) {
    const newStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
    db.updateTask(taskId, { status: newStatus });
    if (activeLeadId) renderLeadTasks(activeLeadId);
}

function renderLeadTimeline(leadId) {
    const container = document.getElementById('detail-timeline-list');
    if (!container) return;

    const logs = db.getTimelineByLead(leadId);

    if (logs.length === 0) {
        container.innerHTML = `<div class="text-muted text-center py-3" style="font-size: 0.85rem;"><i class="bi bi-chat-left-text me-1"></i>No activities logged.</div>`;
        return;
    }

    container.innerHTML = logs.map(log => {
        let iconClass = 'bi-chat-left-text-fill';
        let typeClass = 'system';
        
        if (log.type === 'Email') { iconClass = 'bi-envelope-fill'; typeClass = 'email'; }
        if (log.type === 'Call') { iconClass = 'bi-telephone-fill'; typeClass = 'call'; }
        if (log.type === 'Meeting') { iconClass = 'bi-calendar-event-fill'; typeClass = 'meeting'; }
        if (log.type === 'AI Insight') { iconClass = 'bi-robot'; typeClass = 'ai-insight'; }
        
        const formattedDate = new Date(log.date).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'});

        return `
            <div class="timeline-item">
                <div class="timeline-icon-wrap ${typeClass}">
                    <i class="bi ${iconClass}"></i>
                </div>
                <div class="timeline-content">
                    <div class="timeline-meta">
                        <span class="text-white fw-semibold" style="font-size: 0.85rem;">${log.type}</span>
                        <span class="timeline-date">${formattedDate}</span>
                    </div>
                    <p class="timeline-text">${log.description}</p>
                </div>
            </div>
        `;
    }).join('');
}

function initDetailPanelListeners() {
    // Add task within detail drawer
    const taskForm = document.getElementById('detail-add-task-form');
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!activeLeadId) return;

        const taskData = {
            leadId: activeLeadId,
            title: document.getElementById('detail-new-task-title').value,
            priority: document.getElementById('detail-new-task-priority').value,
            dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]
        };

        db.addTask(taskData);
        renderLeadTasks(activeLeadId);
        renderLeadTimeline(activeLeadId);
        taskForm.reset();
    });

    // Log Activity within detail drawer
    const logForm = document.getElementById('detail-add-log-form');
    logForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!activeLeadId) return;

        const logData = {
            leadId: activeLeadId,
            type: document.getElementById('detail-log-type').value,
            description: document.getElementById('detail-log-desc').value
        };

        db.addTimelineLog(logData);
        renderLeadTimeline(activeLeadId);
        logForm.reset();
    });

    // Re-render pipeline when offcanvas drawer closes, in case they added tasks/logs that altered state
    const drawerElement = document.getElementById('leadDetailOffcanvas');
    drawerElement.addEventListener('hidden.bs.offcanvas', () => {
        renderPipeline();
    });
}
