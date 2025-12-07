# app.py
from flask import Flask, render_template, request, jsonify, send_file
from database import db, init_db
from models import Karyawan, AbsensiIstirahat
from datetime import datetime, timedelta
import pandas as pd
import os
import json

app = Flask(__name__)
init_db(app)

# Halaman utama scan
@app.route('/')
def index():
    return render_template('index.html')

# Halaman dashboard
@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

# API: Scan QR code
@app.route('/api/scan', methods=['POST'])
def handle_scan():
    data = request.get_json()
    nik = data.get('nik')
    action = data.get('action')  # 'keluar' atau 'masuk'
    
    # Cari karyawan berdasarkan NIK
    karyawan = Karyawan.query.filter_by(nik=nik).first()
    
    if not karyawan:
        return jsonify({'success': False, 'message': 'NIK tidak ditemukan'})
    
    today = datetime.now().date()
    
    if action == 'keluar':
        # Cek apakah sudah ada absensi keluar hari ini
        absensi = AbsensiIstirahat.query.filter_by(
            nik=nik, 
            tanggal=today,
            karyawan_id=karyawan.id
        ).first()
        
        if absensi and absensi.waktu_keluar:
            return jsonify({
                'success': False, 
                'message': 'Sudah melakukan istirahat keluar hari ini'
            })
        
        if not absensi:
            # Buat record baru
            absensi = AbsensiIstirahat(
                nik=nik,
                karyawan_id=karyawan.id,
                tanggal=today,
                waktu_keluar=datetime.now(),
                status='pending'
            )
            db.session.add(absensi)
        else:
            absensi.waktu_keluar = datetime.now()
            absensi.status = 'pending'
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Berhasil scan istirahat keluar',
            'data': {
                'nik': karyawan.nik,
                'nama': karyawan.nama,
                'unit': karyawan.unit,
                'shift': karyawan.shift_kerja,
                'waktu_keluar': absensi.waktu_keluar.strftime('%H:%M:%S')
            }
        })
    
    elif action == 'masuk':
        # Cari absensi terakhir yang belum masuk
        absensi = AbsensiIstirahat.query.filter_by(
            nik=nik,
            tanggal=today,
            status='pending'
        ).order_by(AbsensiIstirahat.waktu_keluar.desc()).first()
        
        if not absensi:
            return jsonify({
                'success': False, 
                'message': 'Belum melakukan istirahat keluar'
            })
        
        if absensi.waktu_masuk:
            return jsonify({
                'success': False, 
                'message': 'Sudah melakukan istirahat masuk'
            })
        
        # Update waktu masuk dan hitung durasi
        absensi.waktu_masuk = datetime.now()
        
        # Hitung durasi dalam menit
        if absensi.waktu_keluar:
            durasi = (absensi.waktu_masuk - absensi.waktu_keluar).total_seconds() / 60
            absensi.durasi = int(durasi)
            
            # Cek jika durasi melebihi 60 menit
            if durasi > 60:
                absensi.status = 'overdue'
            else:
                absensi.status = 'completed'
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Berhasil scan istirahat masuk',
            'data': {
                'nik': karyawan.nik,
                'nama': karyawan.nama,
                'unit': karyawan.unit,
                'shift': karyawan.shift_kerja,
                'waktu_masuk': absensi.waktu_masuk.strftime('%H:%M:%S'),
                'durasi': absensi.durasi
            }
        })
    
    return jsonify({'success': False, 'message': 'Aksi tidak valid'})

# API: Upload data karyawan dari Excel
@app.route('/api/upload-karyawan', methods=['POST'])
def upload_karyawan():
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'Tidak ada file'})
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'success': False, 'message': 'Nama file kosong'})
    
    if not file.filename.endswith('.xlsx'):
        return jsonify({'success': False, 'message': 'File harus berformat Excel (.xlsx)'})
    
    try:
        # Baca file Excel
        df = pd.read_excel(file)
        
        # Validasi kolom
        required_columns = ['NIK', 'NAMA', 'UNIT', 'SHIFT KERJA']
        if not all(col in df.columns for col in required_columns):
            return jsonify({
                'success': False, 
                'message': f'Kolom yang diperlukan: {required_columns}'
            })
        
        # Hapus data lama
        Karyawan.query.delete()
        
        # Import data baru
        for _, row in df.iterrows():
            karyawan = Karyawan(
                nik=str(row['NIK']).strip(),
                nama=row['NAMA'],
                unit=row['UNIT'],
                shift_kerja=row['SHIFT KERJA']
            )
            db.session.add(karyawan)
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': f'Berhasil mengimport {len(df)} data karyawan'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

# API: Get data dashboard dengan filter
@app.route('/api/dashboard-data', methods=['GET'])
def get_dashboard_data():
    # Get filter parameters
    tanggal = request.args.get('tanggal')
    unit = request.args.get('unit')
    shift = request.args.get('shift')
    
    # Query data dengan filter
    query = db.session.query(AbsensiIstirahat).join(Karyawan)
    
    if tanggal:
        query = query.filter(AbsensiIstirahat.tanggal == datetime.strptime(tanggal, '%Y-%m-%d').date())
    
    if unit and unit != 'all':
        query = query.filter(Karyawan.unit == unit)
    
    if shift and shift != 'all':
        query = query.filter(Karyawan.shift_kerja == shift)
    
    # Get data
    absensi_list = query.order_by(AbsensiIstirahat.tanggal.desc()).all()
    
    # Format data untuk response
    data = []
    for absensi in absensi_list:
        data.append({
            'tanggal': absensi.tanggal.strftime('%Y-%m-%d'),
            'nik': absensi.karyawan.nik,
            'nama': absensi.karyawan.nama,
            'unit': absensi.karyawan.unit,
            'shift': absensi.karyawan.shift_kerja,
            'waktu_keluar': absensi.waktu_keluar.strftime('%H:%M:%S') if absensi.waktu_keluar else '-',
            'waktu_masuk': absensi.waktu_masuk.strftime('%H:%M:%S') if absensi.waktu_masuk else '-',
            'durasi': f"{absensi.durasi} menit" if absensi.durasi else '-',
            'status': absensi.status
        })
    
    # Get distinct values for filter options
    units = [row[0] for row in db.session.query(Karyawan.unit).distinct().all()]
    shifts = [row[0] for row in db.session.query(Karyawan.shift_kerja).distinct().all()]
    
    return jsonify({
        'success': True,
        'data': data,
        'filter_options': {
            'units': units,
            'shifts': shifts
        }
    })

# API: Export data ke Excel
@app.route('/api/export-excel')
def export_excel():
    # Get filter parameters
    tanggal = request.args.get('tanggal')
    unit = request.args.get('unit')
    shift = request.args.get('shift')
    
    # Query data dengan filter (sama seperti dashboard)
    query = db.session.query(AbsensiIstirahat).join(Karyawan)
    
    if tanggal:
        query = query.filter(AbsensiIstirahat.tanggal == datetime.strptime(tanggal, '%Y-%m-%d').date())
    
    if unit and unit != 'all':
        query = query.filter(Karyawan.unit == unit)
    
    if shift and shift != 'all':
        query = query.filter(Karyawan.shift_kerja == shift)
    
    absensi_list = query.order_by(AbsensiIstirahat.tanggal.desc()).all()
    
    # Buat DataFrame
    data = []
    for absensi in absensi_list:
        data.append({
            'Tanggal': absensi.tanggal.strftime('%Y-%m-%d'),
            'NIK': absensi.karyawan.nik,
            'Nama': absensi.karyawan.nama,
            'Unit': absensi.karyawan.unit,
            'Shift': absensi.karyawan.shift_kerja,
            'Waktu Keluar': absensi.waktu_keluar.strftime('%H:%M:%S') if absensi.waktu_keluar else '-',
            'Waktu Masuk': absensi.waktu_masuk.strftime('%H:%M:%S') if absensi.waktu_masuk else '-',
            'Durasi': f"{absensi.durasi} menit" if absensi.durasi else '-',
            'Status': absensi.status
        })
    
    df = pd.DataFrame(data)
    
    # Simpan ke file Excel
    filename = f"absensi_istirahat_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    filepath = os.path.join('uploads', filename)
    df.to_excel(filepath, index=False)
    
    return send_file(filepath, as_attachment=True)

if __name__ == '__main__':
    # Buat folder uploads jika belum ada
    os.makedirs('uploads', exist_ok=True)
    app.run(debug=True, host='0.0.0.0', port=5001)