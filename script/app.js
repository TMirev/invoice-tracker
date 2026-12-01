
const API_URL = "http://127.0.0.1:5000/api";

// Dashboard elements
const invoiceTableBody = document.getElementById("invoiceTableBody");
const emptyMessage = document.getElementById("emptyMessage");
const invoiceSearch = document.getElementById("invoiceSearch");
const statusFilter = document.getElementById("statusFilter");
const newInvoiceBtn = document.getElementById("newInvoiceBtn");

let invoices = [];

// Format numbers as GBP currency
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "GBP"
    }).format(Number(amount) || 0);
}

// Format dates for display
function formatDate(dateValue) {
    if (!dateValue) return "—";

    const date = new Date(`${dateValue}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB");
}

// Convert API statuses into dashboard labels
function formatStatus(status) {
    const statuses = {
        draft: "Draft",
        unpaid: "Unpaid",
        partially_paid: "Partially Paid",
        paid: "Paid",
        overdue: "Overdue"
    };

    return statuses[status] || status || "Unknown";
}

// Calculate invoice statistics
function updateDashboardStatistics() {
    const totalInvoiced = invoices.reduce(
        (sum, invoice) => sum + Number(invoice.total || 0),
        0
    );

    const totalPaid = invoices.reduce(
        (sum, invoice) => sum + Number(invoice.paid_amount || 0),
        0
    );

    const outstanding = invoices.reduce(
        (sum, invoice) => {
            if (invoice.status === "draft") return sum;

            return sum + Math.max(
                Number(invoice.total || 0) -
                Number(invoice.paid_amount || 0),
                0
            );
        },
        0
    );

    const overdue = invoices.reduce(
        (sum, invoice) => {
            if (invoice.status !== "overdue") return sum;

            return sum + Math.max(
                Number(invoice.total || 0) -
                Number(invoice.paid_amount || 0),
                0
            );
        },
        0
    );

    const summaryValues = document.querySelectorAll(
        ".summary-card h2"
    );

    if (summaryValues.length >= 4) {
        summaryValues[0].textContent = formatCurrency(totalInvoiced);
        summaryValues[1].textContent = formatCurrency(totalPaid);
        summaryValues[2].textContent = formatCurrency(outstanding);
        summaryValues[3].textContent = formatCurrency(overdue);
    }
}

// Display invoices in the table
function renderInvoices() {
    const searchTerm = invoiceSearch.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value.toLowerCase();

    const filteredInvoices = invoices.filter(invoice => {
        const invoiceNumber = (
            invoice.invoice_number || ""
        ).toLowerCase();

        const clientName = (
            invoice.client?.name || invoice.client_name || ""
        ).toLowerCase();

        const status = formatStatus(invoice.status).toLowerCase();

        const matchesSearch =
            invoiceNumber.includes(searchTerm) ||
            clientName.includes(searchTerm);

        const matchesStatus =
            selectedStatus === "all" ||
            status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    invoiceTableBody.innerHTML = "";

    if (filteredInvoices.length === 0) {
        emptyMessage.style.display = "block";
        return;
    }

    emptyMessage.style.display = "none";

    filteredInvoices.forEach(invoice => {
        const row = document.createElement("tr");

        const values = [
            invoice.invoice_number || "—",
            invoice.client?.name || invoice.client_name || "—",
            formatDate(invoice.issue_date),
            formatDate(invoice.due_date),
            formatCurrency(invoice.total),
            formatStatus(invoice.status)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        actionCell.textContent = "—";
        row.appendChild(actionCell);

        invoiceTableBody.appendChild(row);
    });
}

// Retrieve invoices from Flask
async function loadInvoices() {
    invoiceTableBody.innerHTML = "";
    emptyMessage.textContent = "Loading invoices...";
    emptyMessage.style.display = "block";

    try {
        const response = await fetch(`${API_URL}/invoices`);

        if (!response.ok) {
            throw new Error("Unable to retrieve invoices.");
        }

        const data = await response.json();

        if (data.status !== "success" ||
            !Array.isArray(data.invoices)) {
            throw new Error("Unexpected response from the server.");
        }

        invoices = data.invoices;

        updateDashboardStatistics();
        renderInvoices();

    } catch (error) {
        console.error("Dashboard error:", error);

        emptyMessage.textContent =
            "Unable to load invoices. Please check that the backend is running.";
        emptyMessage.style.display = "block";
    }
}

// Search invoices
invoiceSearch.addEventListener("input", renderInvoices);

// Filter invoices by status
statusFilter.addEventListener("change", renderInvoices);

// Open invoice creation page
newInvoiceBtn.addEventListener("click", () => {
    window.location.href = "create_invoice.html";
});

// Load dashboard data
document.addEventListener("DOMContentLoaded", loadInvoices);
