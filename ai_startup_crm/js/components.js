/**
 * AI Startup CRM - Shared Components Loader
 * Injects sidebar and mobile header dynamically to avoid code repetition.
 */

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
});

function initNavigation() {
    const sidebarContainer = document.getElementById('sidebar-container');
    if (!sidebarContainer) return;

    // Determine current page to set active state
    const path = window.location.pathname;
    const page = path.split("/").pop() || "index.html";

    // Sidebar HTML
    const sidebarHtml = `
        <div class="sidebar">
            <a href="index.html" class="sidebar-brand">
                <i class="bi bi-cpu-fill text-info"></i>
                <span>Antigravity AI</span>
            </a>
            <ul class="sidebar-menu">
                <li class="sidebar-item ${page === 'index.html' || page === '' ? 'active' : ''}">
                    <a href="index.html">
                        <i class="bi bi-grid-1x2-fill"></i>
                        <span>Dashboard</span>
                    </a>
                </li>
                <li class="sidebar-item ${page === 'leads.html' ? 'active' : ''}">
                    <a href="leads.html">
                        <i class="bi bi-people-fill"></i>
                        <span>Leads</span>
                    </a>
                </li>
                <li class="sidebar-item ${page === 'pipeline.html' ? 'active' : ''}">
                    <a href="pipeline.html">
                        <i class="bi bi-kanban-fill"></i>
                        <span>Sales Pipeline</span>
                    </a>
                </li>
                <li class="sidebar-item ${page === 'tasks.html' ? 'active' : ''}">
                    <a href="tasks.html">
                        <i class="bi bi-check2-square"></i>
                        <span>Task Manager</span>
                    </a>
                </li>
                <li class="sidebar-item ${page === 'timeline.html' ? 'active' : ''}">
                    <a href="timeline.html">
                        <i class="bi bi-clock-history"></i>
                        <span>Timeline</span>
                    </a>
                </li>
            </ul>
            <div class="p-3 mt-auto border-top border-secondary-subtle" style="border-color: var(--border-color) !important;">
                <div class="d-flex align-items-center gap-3">
                    <div class="rounded-circle bg-info-subtle text-info d-flex align-items-center justify-content-center" style="width: 40px; height: 40px;">
                        <i class="bi bi-robot"></i>
                    </div>
                    <div>
                        <h6 class="mb-0 text-white" style="font-size: 0.9rem;">AI Agent Active</h6>
                        <span class="text-muted" style="font-size: 0.75rem;">Model: Flash 3.5</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Mobile Header HTML (goes before main-content)
    const mobileHeaderHtml = `
        <div class="mobile-header">
            <a href="index.html" class="sidebar-brand p-0">
                <i class="bi bi-cpu-fill text-info"></i>
                <span>Antigravity AI</span>
            </a>
            <button class="sidebar-toggle-btn" id="mobile-sidebar-toggle">
                <i class="bi bi-list"></i>
            </button>
        </div>
    `;

    // Inject sidebar
    sidebarContainer.innerHTML = sidebarHtml;

    // Inject mobile header
    const appContainer = document.querySelector('.app-container');
    if (appContainer) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = mobileHeaderHtml;
        const mobileHeader = tempDiv.firstElementChild;
        appContainer.insertBefore(mobileHeader, appContainer.firstChild);

        // Sidebar drawer toggling logic
        const toggleBtn = document.getElementById('mobile-sidebar-toggle');
        const sidebar = sidebarContainer.querySelector('.sidebar');

        if (toggleBtn && sidebar) {
            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                sidebar.classList.toggle('open');
            });

            // Close sidebar when clicking outside on mobile
            document.addEventListener('click', (e) => {
                if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== toggleBtn) {
                    sidebar.classList.remove('open');
                }
            });
        }
    }
}
