// static/js/dashboard.js
document.addEventListener("DOMContentLoaded", function () {
  let dataTable;

  // Initialize
  initDashboard();

  // Event Listeners
  document
    .getElementById("btn-apply-filter")
    .addEventListener("click", loadData);
  document
    .getElementById("btn-reset-filter")
    .addEventListener("click", resetFilters);
  document
    .getElementById("btn-export")
    .addEventListener("click", exportToExcel);
  document
    .getElementById("btn-upload")
    .addEventListener("click", showUploadModal);
  document
    .querySelector(".close-modal")
    .addEventListener("click", hideUploadModal);
  document
    .getElementById("upload-form")
    .addEventListener("submit", handleUpload);

  // Click outside modal to close
  window.addEventListener("click", function (event) {
    const modal = document.getElementById("upload-modal");
    if (event.target === modal) {
      hideUploadModal();
    }
  });

  function initDashboard() {
    // Set default date to today
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("filter-tanggal").value = today;

    // Initialize DataTable
    dataTable = $("#absensi-table").DataTable({
      pageLength: 25,
      lengthMenu: [
        [10, 25, 50, -1],
        [10, 25, 50, "Semua"],
      ],
      language: {
        url: "//cdn.datatables.net/plug-ins/1.13.6/i18n/id.json",
      },
      order: [[0, "desc"]],
    });

    // Load initial data
    loadData();
  }

  async function loadData() {
    const tanggal = document.getElementById("filter-tanggal").value;
    const unit = document.getElementById("filter-unit").value;
    const shift = document.getElementById("filter-shift").value;

    try {
      const response = await fetch(
        `/api/dashboard-data?tanggal=${tanggal}&unit=${unit}&shift=${shift}`
      );
      const data = await response.json();

      if (data.success) {
        updateDataTable(data.data);
        updateStatistics(data.data);
        updateFilterOptions(data.filter_options);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      alert("Gagal memuat data");
    }
  }

  function updateDataTable(data) {
    dataTable.clear();

    data.forEach((row) => {
      let statusClass = "";
      if (row.status === "completed") statusClass = "status-completed";
      else if (row.status === "pending") statusClass = "status-pending";
      else if (row.status === "overdue") statusClass = "status-overdue";

      dataTable.row.add([
        row.tanggal,
        row.nik,
        row.nama,
        row.unit,
        row.shift,
        row.waktu_keluar,
        row.waktu_masuk,
        row.durasi,
        `<span class="${statusClass}">${row.status}</span>`,
      ]);
    });

    dataTable.draw();
  }

  function updateStatistics(data) {
    // Total absensi
    document.getElementById("total-absensi").textContent = data.length;

    // Count pending
    const pending = data.filter((row) => row.status === "pending").length;
    document.getElementById("pending-count").textContent = pending;

    // Count overdue
    const overdue = data.filter((row) => row.status === "overdue").length;
    document.getElementById("overdue-count").textContent = overdue;

    // Calculate average duration
    const completed = data.filter((row) => row.durasi && row.durasi !== "-");
    if (completed.length > 0) {
      const totalDuration = completed.reduce((sum, row) => {
        const duration = parseInt(row.durasi);
        return sum + (isNaN(duration) ? 0 : duration);
      }, 0);
      const avgDuration = Math.round(totalDuration / completed.length);
      document.getElementById("avg-duration").textContent = `${avgDuration} m`;
    } else {
      document.getElementById("avg-duration").textContent = "0 m";
    }
  }

  function updateFilterOptions(options) {
    // Update unit filter
    const unitSelect = document.getElementById("filter-unit");
    unitSelect.innerHTML = '<option value="all">Semua Unit</option>';
    options.units.forEach((unit) => {
      const option = document.createElement("option");
      option.value = unit;
      option.textContent = unit;
      unitSelect.appendChild(option);
    });

    // Update shift filter
    const shiftSelect = document.getElementById("filter-shift");
    shiftSelect.innerHTML = '<option value="all">Semua Shift</option>';
    options.shifts.forEach((shift) => {
      const option = document.createElement("option");
      option.value = shift;
      option.textContent = shift;
      shiftSelect.appendChild(option);
    });
  }

  function resetFilters() {
    document.getElementById("filter-tanggal").value = new Date()
      .toISOString()
      .split("T")[0];
    document.getElementById("filter-unit").value = "all";
    document.getElementById("filter-shift").value = "all";
    loadData();
  }

  function exportToExcel() {
    const tanggal = document.getElementById("filter-tanggal").value;
    const unit = document.getElementById("filter-unit").value;
    const shift = document.getElementById("filter-shift").value;

    window.open(
      `/api/export-excel?tanggal=${tanggal}&unit=${unit}&shift=${shift}`,
      "_blank"
    );
  }

  function showUploadModal() {
    document.getElementById("upload-modal").classList.remove("hidden");
  }

  function hideUploadModal() {
    document.getElementById("upload-modal").classList.add("hidden");
    document.getElementById("upload-status").innerHTML = "";
  }

  async function handleUpload(e) {
    e.preventDefault();

    const fileInput = document.getElementById("file-input");
    const file = fileInput.files[0];

    if (!file) {
      alert("Pilih file terlebih dahulu");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/upload-karyawan", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      const statusDiv = document.getElementById("upload-status");
      if (data.success) {
        statusDiv.innerHTML = `<div class="success-message">${data.message}</div>`;
        // Reload data setelah upload berhasil
        setTimeout(() => {
          hideUploadModal();
          loadData();
        }, 2000);
      } else {
        statusDiv.innerHTML = `<div class="error-message">${data.message}</div>`;
      }
    } catch (error) {
      console.error("Error uploading:", error);
      document.getElementById("upload-status").innerHTML =
        '<div class="error-message">Gagal mengupload file</div>';
    }
  }
});
