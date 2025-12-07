# models.py
from database import db
from datetime import datetime

class Karyawan(db.Model):
    __tablename__ = 'karyawan'
    
    id = db.Column(db.Integer, primary_key=True)
    nik = db.Column(db.String(20), unique=True, nullable=False)
    nama = db.Column(db.String(100), nullable=False)
    unit = db.Column(db.String(50), nullable=False)
    shift_kerja = db.Column(db.String(20), nullable=False)
    
    absensi = db.relationship('AbsensiIstirahat', backref='karyawan', lazy=True)

class AbsensiIstirahat(db.Model):
    __tablename__ = 'absensi_istirahat'
    
    id = db.Column(db.Integer, primary_key=True)
    nik = db.Column(db.String(20), nullable=False)
    tanggal = db.Column(db.Date, nullable=False, default=datetime.utcnow().date)
    waktu_keluar = db.Column(db.DateTime, nullable=True)
    waktu_masuk = db.Column(db.DateTime, nullable=True)
    durasi = db.Column(db.Integer, nullable=True)  # dalam menit
    status = db.Column(db.String(20), default='pending')  # pending, completed
    
    karyawan_id = db.Column(db.Integer, db.ForeignKey('karyawan.id'), nullable=False)