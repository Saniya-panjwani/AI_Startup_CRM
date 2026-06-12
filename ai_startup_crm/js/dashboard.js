/**
 * AI Startup CRM - Dashboard Logic
 * Initializes Chart.js and calculates KPI metrics.
 */

document.addEventListener('DOMContentLoaded', () => {
    renderKPIs();
    renderCharts();
    renderPriorityLeads();
});

function renderKPIs() {
    const leads = db.getLeads();
    
    // 1. Pipeline Value (sum of active leads value, i.e., not Won and not Lost)
    const activeLeads = leads.filter(l => l.status !== 'Won' && l.status !== 'Lost');
    const pipelineValue = activeLeads.reduce((sum, l) => sum + l.value, 0);
    document.getElementById('val-pipeline-value').textContent = `$${pipelineValue.toLocaleString()}`;

    // 2. Win Rate (Won / (Won + Lost))
    const wonCount = leads.filter(l => l.status === 'Won').length;
    const lostCount = leads.filter(l => l.status === 'Lost').length;
    const totalClosed = wonCount + lostCount;
    const winRate = totalClosed > 0 ? Math.round((wonCount / totalClosed) * 100) : 0;
    
    document.getElementById('val-win-rate').textContent = `${winRate}%`;
    document.getElementById('val-won-lost-counts').textContent = `${wonCount} Won / ${lostCount} Lost`;

    // 3. Active Leads Count
    document.getElementById('val-active-leads').textContent = activeLeads.length;

    // 4. Average AI Score
    const totalLeads = leads.length;
    const avgAIScore = totalLeads > 0 
        ? Math.round(leads.reduce((sum, l) => sum + l.aiScore, 0) / totalLeads) 
        : 0;
    
    const avgElement = document.getElementById('val-avg-ai-score');
    avgElement.textContent = `${avgAIScore}%`;
    
    // Adjust avg ai score text color depending on average health
    if (avgAIScore >= 75) {
        avgElement.className = "widget-value text-success";
    } else if (avgAIScore >= 40) {
        avgElement.className = "widget-value text-warning";
    } else {
        avgElement.className = "widget-value text-danger";
    }
}

function renderPriorityLeads() {
    const tbody = document.getElementById('top-leads-tbody');
    if (!tbody) return;

    // Fetch leads with AI Score > 75, sorted by score descending
    const priorityLeads = db.getLeads()
        .filter(l => l.aiScore > 75 && l.status !== 'Won' && l.status !== 'Lost')
        .sort((a, b) => b.aiScore - a.aiScore);

    if (priorityLeads.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted py-4">
                    <i class="bi bi-shield-check me-2"></i>No high-priority leads needing action.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = priorityLeads.map(l => {
        let badgeClass = 'high';
        if (l.aiScore < 75) badgeClass = 'medium';
        if (l.aiScore < 40) badgeClass = 'low';

        return `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.03);">
                <td class="px-0 py-3">
                    <div class="fw-semibold text-white">${l.name}</div>
                    <div class="text-muted" style="font-size: 0.8rem;">${l.company}</div>
                </td>
                <td class="py-3">
                    <span class="fw-bold text-info">$${l.value.toLocaleString()}</span>
                </td>
                <td class="py-3 text-muted" style="font-size: 0.85rem; max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    <i class="bi bi-robot text-success me-1"></i>${l.aiInsight}
                </td>
                <td class="text-end px-0 py-3">
                    <span class="ai-score-badge ${badgeClass}">${l.aiScore}%</span>
                </td>
            </tr>
        `;
    }).join('');
}

function renderCharts() {
    const leads = db.getLeads();

    // Chart.js global config overrides for dark mode
    Chart.defaults.color = '#9CA3AF';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.05)';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    // 1. Revenue Chart (Line Chart of accumulated revenue by month for Won deals)
    // We group by months: Apr, May, Jun
    const revenueCtx = document.getElementById('revenueChart');
    if (revenueCtx) {
        // Group values
        const monthlyRevenue = { "April": 0, "May": 0, "June": 0 };
        leads.forEach(l => {
            if (l.status === 'Won' && l.dateCreated) {
                const monthNum = parseInt(l.dateCreated.split('-')[1]);
                if (monthNum === 4) monthlyRevenue["April"] += l.value;
                if (monthNum === 5) monthlyRevenue["May"] += l.value;
                if (monthNum === 6) monthlyRevenue["June"] += l.value;
            }
        });

        const activeRevenue = { "April": 0, "May": 0, "June": 0 };
        leads.forEach(l => {
            if (l.status !== 'Won' && l.status !== 'Lost' && l.dateCreated) {
                const monthNum = parseInt(l.dateCreated.split('-')[1]);
                if (monthNum === 4) activeRevenue["April"] += l.value;
                if (monthNum === 5) activeRevenue["May"] += l.value;
                if (monthNum === 6) activeRevenue["June"] += l.value;
            }
        });

        // Setup gradients
        const gradientWon = revenueCtx.getContext('2d').createLinearGradient(0, 0, 0, 300);
        gradientWon.addColorStop(0, 'rgba(0, 210, 255, 0.4)');
        gradientWon.addColorStop(1, 'rgba(0, 210, 255, 0)');

        const gradientActive = revenueCtx.getContext('2d').createLinearGradient(0, 0, 0, 300);
        gradientActive.addColorStop(0, 'rgba(138, 43, 226, 0.4)');
        gradientActive.addColorStop(1, 'rgba(138, 43, 226, 0)');

        new Chart(revenueCtx, {
            type: 'line',
            data: {
                labels: ['April', 'May', 'June'],
                datasets: [
                    {
                        label: 'Closed Closed Revenue ($)',
                        data: [monthlyRevenue["April"], monthlyRevenue["May"], monthlyRevenue["June"]],
                        borderColor: '#00D2FF',
                        backgroundColor: gradientWon,
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#00D2FF',
                        pointBorderColor: '#FFF',
                        pointHoverRadius: 8
                    },
                    {
                        label: 'Pipeline Forecast ($)',
                        data: [activeRevenue["April"], activeRevenue["May"], activeRevenue["June"]],
                        borderColor: '#8A2BE2',
                        backgroundColor: gradientActive,
                        borderWidth: 2,
                        borderDash: [5, 5],
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#8A2BE2',
                        pointBorderColor: '#FFF',
                        pointHoverRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { boxWidth: 12, padding: 15, color: '#FFF' }
                    },
                    tooltip: {
                        backgroundColor: '#131926',
                        titleColor: '#FFF',
                        bodyColor: '#FFF',
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        padding: 12,
                        displayColors: true
                    }
                },
                scales: {
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: {
                            callback: value => '$' + (value / 1000) + 'k',
                            color: '#9CA3AF'
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#9CA3AF' }
                    }
                }
            }
        });
    }

    // 2. Leads by Source Chart (Doughnut)
    const sourceCtx = document.getElementById('sourceChart');
    if (sourceCtx) {
        const sources = ["Website", "LinkedIn", "Referral", "Cold Outreach"];
        const counts = sources.map(src => leads.filter(l => l.source === src).length);

        new Chart(sourceCtx, {
            type: 'doughnut',
            data: {
                labels: sources,
                datasets: [{
                    data: counts,
                    backgroundColor: [
                        '#00D2FF', // Website
                        '#8A2BE2', // LinkedIn
                        '#10B981', // Referral
                        '#FF007A'  // Outreach
                    ],
                    borderColor: '#0F1420',
                    borderWidth: 4,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { boxWidth: 10, padding: 12, color: '#9CA3AF' }
                    },
                    tooltip: {
                        backgroundColor: '#131926',
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        padding: 10
                    }
                },
                cutout: '70%'
            }
        });
    }

    // 3. Pipeline Funnel (Horizontal Bar Chart showing sum of deal values per stage)
    const funnelCtx = document.getElementById('pipelineFunnelChart');
    if (funnelCtx) {
        const stages = ['New', 'Contacted', 'Proposal', 'Negotiating', 'Won'];
        const values = stages.map(stage => {
            // Match our pipeline stages
            let matchStatus = stage;
            if (stage === 'Negotiating') matchStatus = 'Negotiating';
            return leads
                .filter(l => l.status.toLowerCase() === matchStatus.toLowerCase())
                .reduce((sum, l) => sum + l.value, 0);
        });

        new Chart(funnelCtx, {
            type: 'bar',
            data: {
                labels: stages,
                datasets: [{
                    label: 'Pipeline Volume ($)',
                    data: values,
                    backgroundColor: [
                        'rgba(0, 210, 255, 0.75)',   // New
                        'rgba(138, 43, 226, 0.75)',  // Contacted
                        'rgba(255, 0, 122, 0.75)',   // Proposal
                        'rgba(245, 158, 11, 0.75)',  // Negotiating
                        'rgba(16, 185, 129, 0.75)'   // Won
                    ],
                    borderColor: [
                        '#00D2FF', '#8A2BE2', '#FF007A', '#F59E0B', '#10B981'
                    ],
                    borderWidth: 1,
                    borderRadius: 6,
                    barThickness: 20
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#131926',
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        padding: 10,
                        callbacks: {
                            label: context => `Volume: $${context.raw.toLocaleString()}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: {
                            callback: value => '$' + (value / 1000) + 'k',
                            color: '#9CA3AF'
                        }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { color: '#9CA3AF' }
                    }
                }
            }
        });
    }
}
