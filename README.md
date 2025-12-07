# QR Attendance System

![Python](https://img.shields.io/badge/Python-3.8+-blue)
![Flask](https://img.shields.io/badge/Flask-3.1.2-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

Sistem absensi istirahat berbasis web dengan scan QR code.

## ✨ Fitur

- 📱 Scan QR code dengan kamera device
- ⚡ Mode continue tanpa klik berulang
- 📊 Dashboard dengan filter lengkap
- 📁 Import/Export data Excel
- ⏱️ Validasi durasi istirahat 60 menit
- 📈 Statistik real-time

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- pip (Python package manager)
- Webcam

### Installation

```bash
# Clone repository
git clone https://github.com/Ajimasridwan/qr-attendance-system.git
cd qr-attendance-system

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# macOS/Linux:
source venv/bin/activate
# Windows:
# venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run application
python app.py
