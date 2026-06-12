/**
 * AI Startup CRM - Leads Page Logic
 * Manages search/filtering, table rendering, CRUD modals, and detail offcanvas drawer interactions.
 */

let activeLeadId = null; // Currently selected lead in detail offcanvas

document.addEventListener('DOMContentLoaded', () => {
    renderLeads();
    initFilterListeners();
    initModalSubmitListeners();
    initDetailPanelListeners();
});

// 1. RENDER LEADS TABLE
function renderLeads() {
    const tbody = document.getElementById('leads-table-tbody');
    if (!tbody) return;

    const searchQuery = document.getElementById('search-input').value.toLowerCase();
    const filterStatus = document.getElementById('filter-status').value;
    const filterSource = document.getElementById('filter-source').value;

    let leads = db.getLeads();

    // Apply filters
    leads = leads.filter(lead => {
        const matchesSearch = lead.name.toLowerCase().includes(searchQuery) ||
                             lead.company.toLowerCase().includes(searchQuery) ||
                             lead.email.toLowerCase().includes(searchQuery);
        
        const matchesStatus = filterStatus === 'All' || lead.status === filterStatus;
        const matchesSource = filterSource === 'All' || lead.source === filterSource;

        return matchesSearch && matchesStatus && matchesSource;
    });

    if (leads.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted py-5">
                    <i class="bi bi-people mb-2 d-block" style="font-size: 2rem;"></i>
                    No leads found matching your criteria.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = leads.map(lead => {
        // AI Score badge style
        let aiBadgeClass = 'high';
        if (lead.aiScore < 75) aiBadgeClass = 'medium';
        if (lead.aiScore < 40) aiBadgeClass = 'low';

        // Source badge styling class
        let sourceBadgeClass = 'bg-secondary';
        if (lead.source === 'LinkedIn') sourceBadgeClass = 'bg-primary';
        if (lead.source === 'Website') sourceBadgeClass = 'bg-info text-dark';
        if (lead.source === 'Referral') sourceBadgeClass = 'bg-success';
        if (lead.source === 'Cold Outreach') sourceBadgeClass = 'bg-danger';

        // Status badge class
        let statusBadgeClass = 'bg-secondary';
        if (lead.status === 'New') statusBadgeClass = 'bg-info-subtle text-info border border-info-subtle';
        if (lead.status === 'Contacted') statusBadgeClass = 'bg-warning-subtle text-warning border border-warning-subtle';
        if (lead.status === 'Proposal') statusBadgeClass = 'bg-primary-subtle text-primary border border-primary-subtle';
        if (lead.status === 'Negotiating') statusBadgeClass = 'bg-secondary-subtle text-light border border-secondary';
        if (lead.status === 'Won') statusBadgeClass = 'bg-success-subtle text-success border border-success-subtle';
        if (lead.status === 'Lost') statusBadgeClass = 'bg-danger-subtle text-danger border border-danger-subtle';

        return `
            <tr style="cursor: pointer;" onclick="openLeadDetail('${lead.id}')">
                <td>
                    <div class="fw-semibold text-white">${lead.name}</div>
                    <div class="text-muted" style="font-size: 0.8rem;">${lead.company}</div>
                </td>
                <td>
                    <div style="font-size: 0.85rem;">${lead.email || 'N/A'}</div>
                    <div class="text-muted" style="font-size: 0.8rem;">${lead.phone || 'N/A'}</div>
                </td>
                <td>
                    <span class="badge ${sourceBadgeClass}">${lead.source}</span>
                </td>
                <td>
                    <span class="fw-bold text-info">$${lead.value.toLocaleString()}</span>
                </td>
                <td>
                    <span class="ai-score-badge ${aiBadgeClass}">${lead.aiScore}%</span>
                </td>
                <td>
                    <span class="badge ${statusBadgeClass} p-2">${lead.status}</span>
                </td>
                <td class="text-end" onclick="event.stopPropagation();">
                    <div class="d-flex justify-content-end gap-2">
                        <button class="btn btn-sm btn-secondary-neon p-2" onclick="editLead('${lead.id}')" title="Edit Lead">
                            <i class="bi bi-pencil-fill"></i>
                        </button>
                        <button class="btn btn-sm btn-secondary-neon p-2" style="border-color: var(--color-danger); color: var(--color-danger);" onclick="deleteLead('${lead.id}')" title="Delete Lead">
                            <i class="bi bi-trash-fill"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// 2. SEARCH & FILTER INTERACTION
function initFilterListeners() {
    document.getElementById('search-input').addEventListener('input', renderLeads);
    document.getElementById('filter-status').addEventListener('change', renderLeads);
    document.getElementById('filter-source').addEventListener('change', renderLeads);
    
    document.getElementById('reset-filters').addEventListener('click', () => {
        document.getElementById('search-input').value = '';
        document.getElementById('filter-status').value = 'All';
        document.getElementById('filter-source').value = 'All';
        renderLeads();
    });
}

// 3. EDIT & DELETE LEAD UTILITIES
function editLead(id) {
    const lead = db.getLeadById(id);
    if (!lead) return;

    // Populating forms
    document.getElementById('edit-id').value = lead.id;
    document.getElementById('edit-name').value = lead.name;
    document.getElementById('edit-company').value = lead.company;
    document.getElementById('edit-email').value = lead.email;
    document.getElementById('edit-phone').value = lead.phone;
    document.getElementById('edit-value').value = lead.value;
    document.getElementById('edit-source').value = lead.source;
    document.getElementById('edit-status').value = lead.status;

    // Trigger Bootstrap Modal
    const editModal = new bootstrap.Modal(document.getElementById('editLeadModal'));
    editModal.show();
}

function deleteLead(id) {
    const lead = db.getLeadById(id);
    if (!lead) return;

    if (confirm(`Are you sure you want to delete lead "${lead.name}" and all associated tasks/activity logs?`)) {
        db.deleteLead(id);
        renderLeads();
        
        // If drawer is open with this lead, close it
        const drawerElement = document.getElementById('leadDetailOffcanvas');
        const bsOffcanvas = bootstrap.Offcanvas.getInstance(drawerElement);
        if (bsOffcanvas && activeLeadId === id) {
            bsOffcanvas.hide();
        }
    }
}

// 4. SUBMIT FORM HANDLERS
function initModalSubmitListeners() {
    // Add lead
    const addForm = document.getElementById('add-lead-form');
    addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const leadData = {
            name: document.getElementById('add-name').value,
            company: document.getElementById('add-company').value,
            email: document.getElementById('add-email').value,
            phone: document.getElementById('add-phone').value,
            value: document.getElementById('add-value').value,
            source: document.getElementById('add-source').value,
            status: document.getElementById('add-status').value
        };

        db.addLead(leadData);
        renderLeads();

        // Close Modal
        const addModal = bootstrap.Modal.getInstance(document.getElementById('addLeadModal'));
        addModal.hide();
        addForm.reset();
    });

    // Edit lead
    const editForm = document.getElementById('edit-lead-form');
    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = document.getElementById('edit-id').value;
        const updatedFields = {
            name: document.getElementById('edit-name').value,
            company: document.getElementById('edit-company').value,
            email: document.getElementById('edit-email').value,
            phone: document.getElementById('edit-phone').value,
            value: document.getElementById('edit-value').value,
            source: document.getElementById('edit-source').value,
            status: document.getElementById('edit-status').value
        };

        db.updateLead(id, updatedFields);
        renderLeads();

        // Close Modal
        const editModal = bootstrap.Modal.getInstance(document.getElementById('editLeadModal'));
        editModal.hide();
        editForm.reset();

        // If drawer is open for this lead, refresh drawer data too
        if (activeLeadId === id) {
            openLeadDetail(id);
        }
    });
}

// 5. DETAIL DRAWER MANAGEMENT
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

    // Show Offcanvas Drawer
    const detailDrawer = new bootstrap.Offcanvas(document.getElementById('leadDetailOffcanvas'));
    detailDrawer.show();
}

// 6. DETAIL DRAWER INLINE TASK ACTIONS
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

// 7. DETAIL DRAWER SUBMIT LISTENERS (INLINE LOG & TASK FORM SUBMISSION)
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
            dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0] // default 3 days in future
        };

        db.addTask(taskData);
        renderLeadTasks(activeLeadId);
        renderLeadTimeline(activeLeadId); // system log added automatically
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
}
