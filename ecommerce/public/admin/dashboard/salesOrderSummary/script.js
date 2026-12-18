// Basic instructions are provided to guide students.
// Students are required to implement any additional code deem necessary
// for their app to work.
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Redirect non-admin users
  if (!token || parseInt(role) !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "Admin";
  document.getElementById("navUsername").textContent = username;

  // Leave dates empty to include all available orders
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = "";

  loadSummary();
});

let activeRequest = null;

// Retrieve sales order summary from the backend
async function loadSummary() {
  const token = localStorage.getItem("token");

  const startDate = document.getElementById("startDate").value;
  const endDate = document.getElementById("endDate").value;
  const productType = document.getElementById("productCategory").value;
  const sortBy = document.getElementById("sortBy").value;
  const gender = document.getElementById("genderFilter").value;
  const status = document.getElementById("statusFilter").value;

  const msgEl = document.getElementById("message");

  if (activeRequest) {
    activeRequest.abort();
  }

  // Validate date range
  if (startDate && endDate && startDate > endDate) {
    clearTable();
    showMessage(
      msgEl,
      "Start date cannot be after end date.",
      "error"
    );
    return;
  }

  msgEl.className = "message hidden";

  const controller = new AbortController();
  activeRequest = controller;

  clearTable();
  document.getElementById("resultCount").textContent = "Loading...";

  // Build query parameters
  const params = new URLSearchParams();

  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  if (productType) params.append("productType", productType);
  if (sortBy) params.append("sortBy", sortBy);
  if (gender) params.append("gender", gender);
  if (status) params.append("status", status);

  try {
    const response = await fetch(
      `/api/admin/dashboard/salesOrderSummary?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        },
        signal: controller.signal
      }
    );

    if (response.status === 401 || response.status === 403) {
      logout();
      return;
    }

    const result = await response.json();

    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error(result.message || "Failed to retrieve sales data.");
    }

    if (controller.signal.aborted) return;

    renderTable(result.data);
    updateStatCards(result.data);

  } catch (error) {
    if (error.name === "AbortError") return;

    console.error("Dashboard error:", error);

    clearTable();
    showMessage(msgEl, error.message, "error");
  }
}

// Format monetary values
function formatCurrency(value) {
  return "S$" + Number(value).toLocaleString("en-SG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// Display sales order records
function renderTable(rows) {
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");

  tbody.replaceChildren();

  countEl.textContent =
    `${rows.length} record${rows.length !== 1 ? "s" : ""} found`;

  if (rows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" class="table-placeholder">
          No records match your filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");

    const orderDate = row.orderDatetime
      ? new Date(row.orderDatetime).toLocaleDateString("en-SG", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
      : "–";

    const gender =
      row.gender === "M" ? "Male" :
        row.gender === "F" ? "Female" : "–";

    const values = [
      `#${row.orderId}`,
      orderDate,
      row.customerName,
      gender,
      row.productName,
      row.productType,
      row.quantity,
      formatCurrency(row.unitPrice),
      formatCurrency(row.totalAmount)
    ];

    values.forEach((value) => {
      const td = document.createElement("td");
      td.textContent = value ?? "–";
      tr.appendChild(td);
    });

    // Display colour-coded order status
    const statusCell = document.createElement("td");
    const badge = document.createElement("span");

    const statusClasses = {
      COMPLETED: "status-completed",
      PACKING: "status-packing",
      CANCELLED: "status-cancelled"
    };

    badge.className =
      `status-badge ${statusClasses[row.status] || ""}`;

    badge.textContent = row.status;

    statusCell.appendChild(badge);
    tr.appendChild(statusCell);

    tbody.appendChild(tr);
  });
}

// Display statistics calculated by PostgreSQL
function updateStatCards(rows) {
  const summary = rows[0] || {};

  document.getElementById("statTotalOrders").textContent =
    summary.totalOrders ?? 0;

  document.getElementById("statTotalRevenue").textContent =
    formatCurrency(summary.totalRevenue ?? 0);

  document.getElementById("statTotalCustomers").textContent =
    summary.totalCustomers ?? 0;

  document.getElementById("statAvgOrder").textContent =
    formatCurrency(summary.avgOrderValue ?? 0);
}

// Clear results and statistics
function clearTable() {
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");

  countEl.textContent = "No data loaded";

  tbody.innerHTML = `
    <tr>
      <td colspan="10" class="table-placeholder">
        <div class="placeholder-content">
          <div class="placeholder-icon">📊</div>
          <p>Use the filters above and click Search to load data.</p>
        </div>
      </td>
    </tr>
  `;

  [
    "statTotalOrders",
    "statTotalRevenue",
    "statTotalCustomers",
    "statAvgOrder"
  ].forEach((id) => {
    document.getElementById(id).textContent = "–";
  });
}

// Reset all filters
function resetFilters() {
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = "";
  document.getElementById("productCategory").value = "";
  document.getElementById("sortBy").value = "order_date";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";

  document.getElementById("message").className = "message hidden";

  loadSummary();
}

// Export displayed results as CSV
function exportCSV() {
  const table = document.getElementById("summaryTable");

  const rows = Array.from(
    table.querySelectorAll("tbody tr")
  ).filter((row) => row.cells.length === 10);

  if (rows.length === 0) {
    alert("No data available to export.");
    return;
  }

  const headers = table.querySelector("thead tr");
  const allRows = [headers, ...rows];

  const csv = allRows.map((row) => {
    return Array.from(row.cells).map((cell) => {
      let value = cell.textContent.trim();

      // Prevent spreadsheet formula injection
      if (/^[=+\-@]/.test(value)) {
        value = "'" + value;
      }

      return '"' + value.replace(/"/g, '""') + '"';
    }).join(",");
  }).join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "sales_order_summary.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}