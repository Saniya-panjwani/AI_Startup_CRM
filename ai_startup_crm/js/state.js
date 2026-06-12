/**
 * AI Startup CRM - Client-Side State Manager
 * Handles local storage synchronization and seed data.
 */

const STORAGE_KEY = 'ai_startup_crm_data';

// Helper to generate UUIDs
function generateId() {
    return 'id_' + Math.random().toString(36).substr(2, 9);
}

// Initial seed data
const initialData = {
    leads: [
        {
            id: "lead_1",
            name: "Sarah Connor",
            company: "Cyberdyne Systems",
            email: "s.connor@cyberdyne.ai",
            phone: "+1 (555) 019-2834",
            status: "Proposal",
            value: 120000,
            source: "LinkedIn",
            aiScore: 94,
            aiInsight: "Strong alignment on LLM orchestration. Action required: Finalize proposal pricing structure.",
            dateCreated: "2026-05-15"
        },
        {
            id: "lead_2",
            name: "Bruce Wayne",
            company: "Wayne Enterprises",
            email: "bruce@wayne.tech",
            phone: "+1 (555) 987-6543",
            status: "Negotiating",
            value: 450000,
            source: "Referral",
            aiScore: 88,
            aiInsight: "Highly interested in autonomous security agents. Budget approved. Expect high-value close.",
            dateCreated: "2026-05-20"
        },
        {
            id: "lead_3",
            name: "Elena Rostova",
            company: "Mirai Robotics",
            email: "e.rostova@mirai.co.jp",
            phone: "+81 3-5555-0143",
            status: "New",
            value: 85000,
            source: "Website",
            aiScore: 72,
            aiInsight: "Downloaded whitepaper on Edge AI models. Needs introductory discovery call.",
            dateCreated: "2026-06-01"
        },
        {
            id: "lead_4",
            name: "Tony Stark",
            company: "Stark Industries",
            email: "tony@stark.ai",
            phone: "+1 (555) 321-0987",
            status: "Won",
            value: 1000000,
            source: "LinkedIn",
            aiScore: 99,
            aiInsight: "Deal Closed. Scaling production API keys for autonomous system flight models.",
            dateCreated: "2026-04-10"
        },
        {
            id: "lead_5",
            name: "Hal 9000",
            company: "Discovery Space",
            email: "hal@discovery.io",
            phone: "+1 (555) 900-HAL9",
            status: "Contacted",
            value: 50000,
            source: "Cold Outreach",
            aiScore: 45,
            aiInsight: "Low email response rate. Operational logs show errors. Follow up after diagnostics check.",
            dateCreated: "2026-06-05"
        },
        {
            id: "lead_6",
            name: "Neo Anderson",
            company: "Matrix Solutions",
            email: "neo@matrix.net",
            phone: "+1 (555) 101-0101",
            status: "Lost",
            value: 30000,
            source: "Website",
            aiScore: 12,
            aiInsight: "Opted out. Decided to build custom ML framework in-house. Monitor for potential future migration.",
            dateCreated: "2026-04-20"
        }
    ],
    tasks: [
        {
            id: "task_1",
            leadId: "lead_1",
            title: "Revise pricing spreadsheet for Cyberdyne Systems",
            dueDate: "2026-06-15",
            priority: "High",
            status: "Pending"
        },
        {
            id: "task_2",
            leadId: "lead_2",
            title: "Send NDA and draft contract outline",
            dueDate: "2026-06-18",
            priority: "High",
            status: "Pending"
        },
        {
            id: "task_3",
            leadId: "lead_3",
            title: "Schedule discovery meeting",
            dueDate: "2026-06-12",
            priority: "Medium",
            status: "Pending"
        },
        {
            id: "task_4",
            leadId: "lead_5",
            title: "Send product demo video link",
            dueDate: "2026-06-20",
            priority: "Low",
            status: "Completed"
        }
    ],
    timeline: [
        {
            id: "log_1",
            leadId: "lead_4",
            type: "Meeting",
            description: "Kickoff meeting completed. Agreed on customized enterprise SLM deployment pricing.",
            date: "2026-04-12T14:30:00"
        },
        {
            id: "log_2",
            leadId: "lead_1",
            type: "Call",
            description: "Explored integration challenges with Cyberdyne's robotic neural net. Technical Lead joined the discussion.",
            date: "2026-05-18T11:00:00"
        },
        {
            id: "log_3",
            leadId: "lead_2",
            type: "Email",
            description: "Sent email requesting clarification on security requirements for autonomous cloud endpoints.",
            date: "2026-05-22T09:15:00"
        },
        {
            id: "log_4",
            leadId: "lead_2",
            type: "AI Insight",
            description: "AI Agent Alert: Wayne Enterprises team has increased developer documentation activity by 300%. Recommended offer: Sandbox API tokens.",
            date: "2026-05-24T16:00:00"
        },
        {
            id: "log_5",
            leadId: "lead_6",
            type: "Email",
            description: "Neo replied that they decided to build their own framework using in-house resources. Deal marked as Lost.",
            date: "2026-04-20T17:45:00"
        }
    ]
};

// State functions
class CRMState {
    constructor() {
        this.data = this.loadState();
    }

    loadState() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                console.error("Error reading localStorage, resetting to seed data", e);
            }
        }
        this.saveState(initialData);
        return JSON.parse(JSON.stringify(initialData));
    }

    saveState(data = this.data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    // Lead Operations
    getLeads() {
        return this.data.leads;
    }

    getLeadById(id) {
        return this.data.leads.find(l => l.id === id);
    }

    addLead(leadData) {
        const newLead = {
            id: generateId(),
            name: leadData.name || "Unnamed Lead",
            company: leadData.company || "Unknown Company",
            email: leadData.email || "",
            phone: leadData.phone || "",
            status: leadData.status || "New",
            value: parseFloat(leadData.value) || 0,
            source: leadData.source || "Website",
            aiScore: parseInt(leadData.aiScore) || this.calculateAIScore(leadData),
            aiInsight: leadData.aiInsight || this.generateAIInsight(leadData),
            dateCreated: leadData.dateCreated || new Date().toISOString().split('T')[0]
        };
        
        this.data.leads.push(newLead);
        this.saveState();
        
        // Add automatic system log
        this.addTimelineLog({
            leadId: newLead.id,
            type: "AI Insight",
            description: `Lead created. Initial AI evaluation score: ${newLead.aiScore}%. Recommendation: ${newLead.aiInsight}`
        });

        return newLead;
    }

    updateLead(id, updatedFields) {
        const idx = this.data.leads.findIndex(l => l.id === id);
        if (idx !== -1) {
            const oldStatus = this.data.leads[idx].status;
            const oldVal = this.data.leads[idx].value;
            
            // Merge fields
            const oldLead = this.data.leads[idx];
            const updatedLead = { ...oldLead, ...updatedFields };
            
            // Cast types
            if (updatedFields.value !== undefined) updatedLead.value = parseFloat(updatedFields.value) || 0;
            if (updatedFields.aiScore !== undefined) updatedLead.aiScore = parseInt(updatedFields.aiScore) || 0;
            
            // Recalculate AI score / insights if vital fields change
            if (updatedFields.value !== undefined || updatedFields.status !== undefined || updatedFields.source !== undefined) {
                if (updatedFields.aiScore === undefined) {
                    updatedLead.aiScore = this.calculateAIScore(updatedLead);
                }
                if (updatedFields.aiInsight === undefined) {
                    updatedLead.aiInsight = this.generateAIInsight(updatedLead);
                }
            }

            this.data.leads[idx] = updatedLead;
            this.saveState();

            // Log status transitions
            if (oldStatus !== updatedLead.status) {
                this.addTimelineLog({
                    leadId: id,
                    type: "System",
                    description: `Pipeline stage updated from '${oldStatus}' to '${updatedLead.status}'.`
                });
            }
            // Log valuable updates
            if (oldVal !== updatedLead.value) {
                this.addTimelineLog({
                    leadId: id,
                    type: "System",
                    description: `Deal value updated to $${updatedLead.value.toLocaleString()}.`
                });
            }
            return updatedLead;
        }
        return null;
    }

    deleteLead(id) {
        this.data.leads = this.data.leads.filter(l => l.id !== id);
        this.data.tasks = this.data.tasks.filter(t => t.leadId !== id);
        this.data.timeline = this.data.timeline.filter(t => t.leadId !== id);
        this.saveState();
        return true;
    }

    // Task Operations
    getTasks() {
        return this.data.tasks;
    }

    addTask(taskData) {
        const newTask = {
            id: generateId(),
            leadId: taskData.leadId || "",
            title: taskData.title || "Untitled Task",
            dueDate: taskData.dueDate || new Date().toISOString().split('T')[0],
            priority: taskData.priority || "Medium",
            status: taskData.status || "Pending"
        };
        this.data.tasks.push(newTask);
        this.saveState();

        if (newTask.leadId) {
            const lead = this.getLeadById(newTask.leadId);
            this.addTimelineLog({
                leadId: newTask.leadId,
                type: "System",
                description: `Task added: "${newTask.title}" (Due: ${newTask.dueDate}, Priority: ${newTask.priority}).`
            });
        }
        return newTask;
    }

    updateTask(id, updatedFields) {
        const idx = this.data.tasks.findIndex(t => t.id === id);
        if (idx !== -1) {
            const oldStatus = this.data.tasks[idx].status;
            this.data.tasks[idx] = { ...this.data.tasks[idx], ...updatedFields };
            this.saveState();

            // Log completion to timeline
            const task = this.data.tasks[idx];
            if (task.leadId && oldStatus !== task.status && task.status === "Completed") {
                this.addTimelineLog({
                    leadId: task.leadId,
                    type: "System",
                    description: `Completed task: "${task.title}".`
                });
            }
            return this.data.tasks[idx];
        }
        return null;
    }

    deleteTask(id) {
        this.data.tasks = this.data.tasks.filter(t => t.id !== id);
        this.saveState();
        return true;
    }

    // Timeline Operations
    getTimeline() {
        return this.data.timeline.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    getTimelineByLead(leadId) {
        return this.data.timeline
            .filter(log => log.leadId === leadId)
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    addTimelineLog(logData) {
        const newLog = {
            id: generateId(),
            leadId: logData.leadId || "",
            type: logData.type || "Note",
            description: logData.description || "",
            date: logData.date || new Date().toISOString()
        };
        this.data.timeline.push(newLog);
        this.saveState();
        return newLog;
    }

    deleteTimelineLog(id) {
        this.data.timeline = this.data.timeline.filter(t => t.id !== id);
        this.saveState();
        return true;
    }

    // Helper algorithms to mock AI responses
    calculateAIScore(lead) {
        // Mock scoring logic based on status and value
        let score = 50;
        
        // Value weighting
        if (lead.value > 500000) score += 20;
        else if (lead.value > 100000) score += 10;
        else if (lead.value < 20000) score -= 15;

        // Source weighting
        if (lead.source === "Referral") score += 15;
        if (lead.source === "LinkedIn") score += 5;
        if (lead.source === "Cold Outreach") score -= 10;

        // Status weighting
        if (lead.status === "Won") return 99;
        if (lead.status === "Lost") return 5;
        if (lead.status === "Negotiating") score += 15;
        if (lead.status === "Proposal") score += 10;
        
        return Math.max(1, Math.min(98, score));
    }

    generateAIInsight(lead) {
        if (lead.status === "Won") return "Deal successfully completed. Focus on onboarding and expansion opportunities.";
        if (lead.status === "Lost") return "Lost deal analysis: Competitor pricing or build-vs-buy objection. Maintain warm contact for future.";
        
        const insights = [
            `High activity on website documents detected. Lead is researching pricing structures. Send custom quote.`,
            `Profile matches ideal buyer profile (ICP). Ready for direct call to discuss enterprise API quotas.`,
            `Showing steady response rates. Recommend following up with technical whitepaper on custom fine-tuning.`,
            `Medium engagement. Plan a discovery workshop to map out their agentic workflow integration requirements.`,
            `Cold response. Suggest sending a standard automated newsletter rather than active salesperson time.`
        ];

        // Pick based on lead value and score
        const score = this.calculateAIScore(lead);
        if (score > 85) return `Premium lead: ${insights[1]}`;
        if (score > 60) return `Warm lead: ${insights[2]}`;
        if (score > 40) return `Standard lead: ${insights[3]}`;
        return `Cold lead: ${insights[4]}`;
    }
}

// Instantiate state globally
const db = new CRMState();
window.db = db;
