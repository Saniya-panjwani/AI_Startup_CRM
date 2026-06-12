/**
 * AI Startup CRM - Timeline Page Logic
 * Handles filtering the audit activity log, rendering icons for each category,
 * managing quick log submissions, and updates to the AI recommendations feed.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Set default datetime in modal to current local time
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('modal-log-date').value = now.toISOString().slice(0, 16);

    initFiltersAndSelectors();
    renderTimeline();
    renderAIInsightsFeed();
    initSubmitListeners();
});

// 1. POPULATE SELECTOR DROPDOWNS
function initFiltersAndSelectors() {
    const filterSelect = document.getElementById('timeline-lead-filter');
    const quickSelect = document.getElementById('quick-log-lead');
    const modalSelect = document.getElementById('modal-log-lead');

    if (!filterSelect || !quickSelect || !modalSelect) return;

    const leads = db.getLeads();

    // Reset except headers
    filterSelect.innerHTML = '<option value="All">All Leads & System Logs</option>';
    quickSelect.innerHTML = '<option value="">-- Choose Lead --</option>';
    modalSelect.innerHTML = '<option value="">-- Choose Lead --</option>';

    leads.forEach(lead => {
        const optionText = `${lead.name} (${lead.company})`;
        
        // Filter dropdown
        const optFilter = document.createElement('option');
        optFilter.value = lead.id;
        optFilter.textContent = optionText;
        filterSelect.appendChild(optFilter);

        // Quick log dropdown
        const optQuick = document.createElement('option');
        optQuick.value = lead.id;
        optQuick.textContent = optionText;
        quickSelect.appendChild(optQuick);

        // Modal dropdown
        const optModal = document.createElement('option');
        optModal.value = lead.id;
        optModal.textContent = optionText;
        modalSelect.appendChild(optModal);
    });

    // Add filter change event listener
    filterSelect.addEventListener('change', renderTimeline);
}

// 2. RENDER MAIN TIMELINE
function renderTimeline() {
    const feed = document.getElementById('timeline-feed');
    if (!feed) return;

    const selectedLeadId = document.getElementById('timeline-lead-filter').value;
    let logs = db.getTimeline(); // sorted desc inside state

    // Filter by lead if selected
    if (selectedLeadId !== 'All') {
        logs = logs.filter(log => log.leadId === selectedLeadId);
    }

    if (logs.length === 0) {
        feed.innerHTML = `
            <div class="text-center text-muted py-5">
                <i class="bi bi-clock-history mb-2 d-block" style="font-size: 2.5rem;"></i>
                No activities logged in this timeline yet.
            </div>
        `;
        return;
    }

    feed.innerHTML = logs.map(log => {
        const lead = log.leadId ? db.getLeadById(log.leadId) : null;
        
        let iconClass = 'bi-chat-left-text-fill';
        let typeClass = 'system';
        
        if (log.type === 'Email') { iconClass = 'bi-envelope-fill'; typeClass = 'email'; }
        if (log.type === 'Call') { iconClass = 'bi-telephone-fill'; typeClass = 'call'; }
        if (log.type === 'Meeting') { iconClass = 'bi-calendar-event-fill'; typeClass = 'meeting'; }
        if (log.type === 'AI Insight') { iconClass = 'bi-robot'; typeClass = 'ai-insight'; }
        if (log.type === 'System') { iconClass = 'bi-gear-fill'; typeClass = 'system'; }
        
        const formattedDate = new Date(log.date).toLocaleString([], {
            month: 'short', 
            day: 'numeric', 
            year: 'numeric',
            hour: '2-digit', 
            minute:'2-digit'
        });

        const leadInfoHtml = lead 
            ? `<span class="badge bg-secondary-subtle text-light ms-2 fw-normal" style="font-size: 0.75rem;"><i class="bi bi-building me-1"></i>${lead.name} (${lead.company})</span>`
            : '';

        return `
            <div class="timeline-item">
                <div class="timeline-icon-wrap ${typeClass}">
                    <i class="bi ${iconClass}"></i>
                </div>
                <div class="timeline-content">
                    <div class="timeline-meta">
                        <div>
                            <span class="text-white fw-bold" style="font-size: 0.95rem;">${log.type}</span>
                            ${leadInfoHtml}
                        </div>
                        <div class="d-flex align-items-center gap-3">
                            <span class="timeline-date">${formattedDate}</span>
                            <button class="btn btn-sm btn-link text-danger p-0" onclick="deleteLog('${log.id}')" title="Delete Log">
                                <i class="bi bi-trash-fill" style="font-size: 0.85rem;"></i>
                            </button>
                        </div>
                    </div>
                    <p class="timeline-text mt-1">${log.description}</p>
                </div>
            </div>
        `;
    }).join('');
}

// 3. RENDER SIDEBAR AI INSIGHTS FEED
function renderAIInsightsFeed() {
    const feed = document.getElementById('ai-insights-feed');
    if (!feed) return;

    // Filter only AI Insight logs and pick the top 4
    const aiLogs = db.getTimeline()
        .filter(log => log.type === 'AI Insight')
        .slice(0, 4);

    if (aiLogs.length === 0) {
        feed.innerHTML = `
            <div class="p-3 text-center text-muted border border-dashed rounded" style="border-color: var(--border-color) !important; font-size: 0.85rem;">
                No insights generated yet.
            </div>
        `;
        return;
    }

    feed.innerHTML = aiLogs.map(log => {
        const lead = log.leadId ? db.getLeadById(log.leadId) : null;
        return `
            <div class="p-3 rounded glass-card" style="border-color: rgba(16, 185, 129, 0.2); background: linear-gradient(135deg, rgba(16, 185, 129, 0.03), rgba(0, 0, 0, 0.15));">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="fw-bold text-success" style="font-size: 0.85rem;"><i class="bi bi-stars me-1 text-warning"></i>Model Suggestion</span>
                    ${lead ? `<span class="text-muted" style="font-size: 0.75rem;">${lead.company}</span>` : ''}
                </div>
                <p class="timeline-text text-white-50 mb-0" style="font-size: 0.825rem; line-height: 1.4;">${log.description}</p>
            </div>
        `;
    }).join('');
}

// 4. LOG DELETION UTILITIES
function deleteLog(id) {
    if (confirm('Delete this timeline log entry permanently?')) {
        db.deleteTimelineLog(id);
        renderTimeline();
        renderAIInsightsFeed();
    }
}

// 5. SUBMIT LISTENERS
function initSubmitListeners() {
    // Quick log form
    const quickForm = document.getElementById('quick-log-form');
    if (quickForm) {
        quickForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const logData = {
                leadId: document.getElementById('quick-log-lead').value,
                type: document.getElementById('quick-log-type').value,
                description: document.getElementById('quick-log-desc').value,
                date: new Date().toISOString()
            };

            db.addTimelineLog(logData);
            renderTimeline();
            renderAIInsightsFeed();
            
            quickForm.reset();
        });
    }

    // Modal log form
    const modalForm = document.getElementById('modal-log-form');
    if (modalForm) {
        modalForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const inputDateVal = document.getElementById('modal-log-date').value;
            const logData = {
                leadId: document.getElementById('modal-log-lead').value,
                type: document.getElementById('modal-log-type').value,
                description: document.getElementById('modal-log-desc').value,
                date: inputDateVal ? new Date(inputDateVal).toISOString() : new Date().toISOString()
            };

            db.addTimelineLog(logData);
            renderTimeline();
            renderAIInsightsFeed();

            // Hide Modal & Reset Form
            const modalEl = document.getElementById('logModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            modal.hide();
            modalForm.reset();
            
            // Reset date to current local time
            const now = new Date();
            now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
            document.getElementById('modal-log-date').value = now.toISOString().slice(0, 16);
        });
    }
}
