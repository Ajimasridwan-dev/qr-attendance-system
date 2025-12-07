// static/js/main.js
document.addEventListener("DOMContentLoaded", function () {
  let currentMode = "keluar";
  let lastScannedNik = "";
  let scanCooldown = false;

  // Mode selector
  document.getElementById("mode-keluar").addEventListener("click", function () {
    setMode("keluar");
  });

  document.getElementById("mode-masuk").addEventListener("click", function () {
    setMode("masuk");
  });

  // Manual input submit
  document
    .getElementById("btn-manual-submit")
    .addEventListener("click", handleManualSubmit);
  document
    .getElementById("manual-nik")
    .addEventListener("keypress", function (e) {
      if (e.key === "Enter") {
        handleManualSubmit();
      }
    });

  function setMode(mode) {
    currentMode = mode;

    // Update UI
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    if (mode === "keluar") {
      document.getElementById("mode-keluar").classList.add("active");
    } else {
      document.getElementById("mode-masuk").classList.add("active");
    }

    showMessage(
      `Mode: Istirahat ${mode === "keluar" ? "Keluar" : "Masuk"} aktif`,
      "info"
    );
  }

  function handleManualSubmit() {
    const nik = document.getElementById("manual-nik").value.trim();
    if (nik) {
      processScan(nik);
      document.getElementById("manual-nik").value = "";
    }
  }

  // Initialize QR Scanner
  function initQRScanner() {
    const html5QrCode = new Html5Qrcode("reader");

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      rememberLastUsedCamera: true,
      aspectRatio: 1.0,
    };

    // Start scanner
    html5QrCode
      .start({ facingMode: "environment" }, config, onScanSuccess, onScanError)
      .catch((err) => {
        console.error("Error starting scanner:", err);
        showMessage(
          "Gagal mengakses kamera. Pastikan izin kamera diberikan.",
          "error"
        );
      });

    function onScanSuccess(decodedText) {
      if (scanCooldown) return;

      if (decodedText && decodedText !== lastScannedNik) {
        lastScannedNik = decodedText;
        processScan(decodedText);

        // Cooldown untuk mencegah scan berulang
        scanCooldown = true;
        setTimeout(() => {
          scanCooldown = false;
        }, 2000);
      }
    }

    function onScanError(error) {
      // Biarkan kosong untuk menghindari error spam
    }
  }

  async function processScan(nik) {
    // Clear previous result
    document.getElementById("result").classList.add("hidden");

    // Show loading
    showMessage("Memproses scan...", "info");

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nik: nik,
          action: currentMode,
        }),
      });

      const data = await response.json();

      if (data.success) {
        showMessage(data.message, "success");
        updateEmployeeInfo(data.data);

        // Auto switch mode jika keluar
        if (currentMode === "keluar") {
          setTimeout(() => {
            showMessage("Siap untuk scan istirahat masuk", "info");
          }, 1500);
        }
      } else {
        showMessage(data.message, "error");
      }
    } catch (error) {
      console.error("Error:", error);
      showMessage("Terjadi kesalahan pada server", "error");
    }
  }

  function updateEmployeeInfo(data) {
    document.getElementById("info-nik").textContent = data.nik;
    document.getElementById("info-nama").textContent = data.nama;
    document.getElementById("info-unit").textContent = data.unit;
    document.getElementById("info-shift").textContent = data.shift;

    if (currentMode === "keluar") {
      document.getElementById("info-waktu").textContent = data.waktu_keluar;
      document.getElementById("info-status").textContent = "Istirahat Keluar";
      document.getElementById("info-status").style.color = "#f59e0b";
    } else {
      document.getElementById("info-waktu").textContent = data.waktu_masuk;
      document.getElementById(
        "info-status"
      ).textContent = `Istirahat Masuk (${data.durasi}m)`;
      document.getElementById("info-status").style.color = "#10b981";
    }

    document.getElementById("result").classList.remove("hidden");
  }

  function showMessage(message, type) {
    const messageDiv = document.getElementById("status-message");
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    // Auto hide after 5 seconds
    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  // Initialize
  initQRScanner();
});
