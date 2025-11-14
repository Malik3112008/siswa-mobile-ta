"use client";
import React, { useState, useEffect, useRef } from 'react';
import { Camera, MapPin, CheckCircle, XCircle, Clock, Bell, User, LogOut, QrCode, AlertCircle, Calendar, BookOpen, Menu, X, Award, TrendingUp, ArrowLeft, MoreVertical } from 'lucide-react';

// Koordinat Masjid
const MASJID_COORDS = {
  latitude: -7.913797,
  longitude: 112.641108
};

const RADIUS_METER = 10000;

interface SholatSchedule {
  id: number;
  nama_sholat: string;
  waktu_mulai: string;
  waktu_selesai: string;
  status: 'upcoming' | 'active' | 'completed';
}

interface AbsensiHistory {
  id: number;
  sholat: string;
  waktu: string;
  status: string;
  tanggal: string;
}

interface Notification {
  id: number;
  message: string;
  type: 'warning' | 'info' | 'success';
  time: string;
}

export default function AbsensiSholatSiswa() {
  const [currentView, setCurrentView] = useState<'login' | 'dashboard' | 'scan' | 'success'>('login');
  const [loginData, setLoginData] = useState({ nis: '', password: '' });
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [isInRange, setIsInRange] = useState(false);
  const [scanningQR, setScanningQR] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [successData, setSuccessData] = useState<{ sholat: string; waktu: string } | null>(null);

  // Ref untuk elemen video
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null); // Untuk menyimpan referensi stream

  // Data Siswa
  const [siswaInfo] = useState({
    nis: '2023RPL001',
    nama: 'Ahmad Fauzi',
    kelas: '11 RPL',
    jurusan: 'RPL'
  });

  // Jadwal Sholat Hari Ini
  const [jadwalSholat, setJadwalSholat] = useState<SholatSchedule[]>([
    { id: 1, nama_sholat: 'Dhuha', waktu_mulai: '07:00', waktu_selesai: '08:00', status: 'completed' },
    { id: 2, nama_sholat: 'Dhuhr', waktu_mulai: '12:00', waktu_selesai: '13:00', status: 'active' },
    { id: 3, nama_sholat: 'Ashar', waktu_mulai: '15:00', waktu_selesai: '16:00', status: 'upcoming' }
  ]);

  // Riwayat Absensi
  const [riwayatAbsensi] = useState<AbsensiHistory[]>([
    { id: 1, sholat: 'Dhuha', waktu: '07:15', status: 'Hadir', tanggal: '2025-11-14' },
    { id: 2, sholat: 'Dhuhr', waktu: '12:10', status: 'Hadir', tanggal: '2025-11-13' },
    { id: 3, sholat: 'Dhuha', waktu: '07:20', status: 'Hadir', tanggal: '2025-11-13' },
    { id: 4, sholat: 'Dhuhr', waktu: '12:15', status: 'Hadir', tanggal: '2025-11-12' }
  ]);

  // Notifikasi
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: 1, message: 'Waktu Sholat Dhuhr telah tiba! Segera absen.', type: 'warning', time: '5 menit yang lalu' },
    { id: 2, message: 'Anda belum absen Sholat Dhuhr', type: 'warning', time: '10 menit yang lalu' }
  ]);

  // Statistik
  const totalHadir = riwayatAbsensi.filter(r => r.status === 'Hadir').length;
  const totalAbsensi = riwayatAbsensi.length;
  const persentaseKehadiran = totalAbsensi > 0 ? ((totalHadir / totalAbsensi) * 100).toFixed(0) : 0;

  // Hitung jarak menggunakan Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Radius bumi dalam meter
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Jarak dalam meter
  };

  // Get User Location
  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          
          const dist = calculateDistance(
            latitude,
            longitude,
            MASJID_COORDS.latitude,
            MASJID_COORDS.longitude
          );
          
          setDistance(dist);
          setIsInRange(dist <= RADIUS_METER);
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Mohon aktifkan lokasi untuk melakukan absensi');
        }
      );
    } else {
      alert('Browser tidak mendukung geolocation');
    }
  };

  useEffect(() => {
    if (currentView === 'dashboard' || currentView === 'scan') {
      getUserLocation();
      const interval = setInterval(getUserLocation, 5000); // Update setiap 5 detik
      return () => clearInterval(interval);
    }
  }, [currentView]);

  // Check active prayer time
  useEffect(() => {
    const checkPrayerTime = () => {
      const now = new Date();
      const currentTime = now.getHours() * 60 + now.getMinutes();
      
      jadwalSholat.forEach(jadwal => {
        const [jamMulai, menitMulai] = jadwal.waktu_mulai.split(':').map(Number);
        const [jamSelesai, menitSelesai] = jadwal.waktu_selesai.split(':').map(Number);
        const waktuMulai = jamMulai * 60 + menitMulai;
        const waktuSelesai = jamSelesai * 60 + menitSelesai;
        
        if (currentTime >= waktuMulai && currentTime <= waktuSelesai) {
          // Cek apakah sudah ada notifikasi untuk sholat ini
          const hasNotification = notifications.some(n => n.message.includes(jadwal.nama_sholat));
          if (!hasNotification) {
            const newNotif: Notification = {
              id: Date.now(),
              message: `Waktu Sholat ${jadwal.nama_sholat} telah tiba! Segera absen.`,
              type: 'warning',
              time: 'Baru saja'
            };
            setNotifications(prev => [newNotif, ...prev]);
          }
        }
      });
    };

    const interval = setInterval(checkPrayerTime, 60000); // Check setiap menit
    checkPrayerTime(); // Check immediately
    return () => clearInterval(interval);
  }, [jadwalSholat, notifications]);

  // --- EFFECT UNTUK KAMERA - DIPINDAHKAN KE TINGKAT ATAS ---
  useEffect(() => {
    // Fungsi untuk memulai kamera
    const startVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        // alert("Gagal mengakses kamera. Pastikan Anda memberikan izin dan menggunakan HTTPS.");
        // Lebih baik menangani error tanpa alert langsung di sini jika perlu
      }
    };

    // Fungsi untuk menghentikan kamera
    const stopVideo = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };

    if (currentView === 'scan') {
      // Jika pindah ke halaman scan, hidupkan kamera
      startVideo();
    } else {
      // Jika pindah dari halaman scan, matikan kamera
      stopVideo();
    }

    // Cleanup function untuk memastikan kamera dimatikan saat komponen unmount
    return () => {
      stopVideo();
    };
  }, [currentView]); // useEffect ini akan berjalan ketika currentView berubah
  // ---------------------------------------------------------

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginData.nis && loginData.password) {
      setCurrentView('dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentView('login');
    setShowUserMenu(false);
  };

  const handleScanQR = () => {
    if (!isInRange) {
      alert('Anda terlalu jauh dari masjid! Jarak maksimal 10 km.');
      return;
    }
    // setCurrentView('scan'); // Sudah di set di tombol sebelumnya
    setScanningQR(true);
    
    // Simulasi scan QR (dalam implementasi real, gunakan library QR scanner)
    setTimeout(() => {
      setScanningQR(false);
      alert('Absensi berhasil! Terima kasih telah menunaikan ibadah sholat.');
      setCurrentView('dashboard');
      
      // Add success notification
      const newNotif: Notification = {
        id: Date.now(),
        message: 'Absensi Sholat Dhuhr berhasil dicatat',
        type: 'success',
        time: 'Baru saja'
      };
      setNotifications(prev => [newNotif, ...prev]);
    }, 3000);
  };

  // Login Page
  const renderLogin = () => (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Absensi Sholat</h2>
          <p className="text-gray-600">Portal Siswa - SMKN 2 Singosari</p>
        </div>
        
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-gray-700 font-medium mb-2">NIS</label>
              <input
                type="text"
                value={loginData.nis}
                onChange={(e) => setLoginData({ ...loginData, nis: e.target.value })}
                className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Masukkan NIS"
                required
              />
            </div>
            
            <div>
              <label className="block text-gray-700 font-medium mb-2">Password</label>
              <input
                type="password"
                value={loginData.password}
                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Masukkan password"
                required
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-blue-700 transition"
            >
              Login
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <a href="#" className="text-blue-600 hover:text-blue-800 text-sm">Lupa password?</a>
          </div>
        </div>
        
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>Demo: NIS dan password bebas</p>
        </div>
      </div>
    </div>
  );

  // Dashboard
  const renderDashboard = () => {
    const activeSholat = jadwalSholat.find(j => j.status === 'active');
    
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col">
        {/* Android-like Toolbar */}
        <div className="bg-blue-600 text-white p-4 shadow-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                        <BookOpen className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="font-bold text-lg">Absensi Sholat</h1>
                        <p className="text-xs opacity-80">SMKN 2 Singosari</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setShowNotifications(!showNotifications)}
                        className="relative p-1"
                    >
                        <Bell className="w-6 h-6" />
                        {notifications.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                                {notifications.length}
                            </span>
                        )}
                    </button>
                    <button 
                        onClick={() => setShowUserMenu(!showUserMenu)}
                        className="p-1"
                    >
                        <MoreVertical className="w-6 h-6" />
                    </button>
                </div>
            </div>
        </div>

        {/* Notifications Panel */}
        {showNotifications && (
          <div className="fixed right-4 top-16 w-80 bg-white rounded-xl shadow-2xl border z-40 max-h-96 overflow-y-auto">
            <div className="p-4 border-b">
              <h3 className="font-bold text-gray-800">Notifikasi</h3>
            </div>
            <div className="divide-y">
              {notifications.map(notif => (
                <div key={notif.id} className={`p-4 hover:bg-gray-50 ${notif.type === 'warning' ? 'bg-yellow-50' : notif.type === 'success' ? 'bg-green-50' : ''}`}>
                  <div className="flex items-start gap-3">
                    {notif.type === 'warning' && <AlertCircle className="w-5 h-5 text-yellow-600 mt-1" />}
                    {notif.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600 mt-1" />}
                    {notif.type === 'info' && <Bell className="w-5 h-5 text-blue-600 mt-1" />}
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{notif.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{notif.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* User Menu Dropdown */}
        {showUserMenu && (
          <div className="absolute top-16 right-4 w-48 bg-white rounded-xl shadow-lg border py-2 z-50">
            <div className="px-4 py-2 border-b">
              <p className="text-sm font-semibold">{siswaInfo.nama}</p>
              <p className="text-xs text-gray-500">{siswaInfo.nis}</p>
            </div>
            <button onClick={handleLogout} className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2 text-red-600">
              <LogOut className="w-4 h-4" />
              <span className="text-sm">Logout</span>
            </button>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 p-4 pb-20"> {/* pb-20 untuk ruang dari FAB */}
          {/* Alert Waktu Sholat */}
          {activeSholat && (
            <div className="bg-orange-500 text-white rounded-xl p-4 mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6" />
                <div>
                  <h3 className="font-bold">Waktu Sholat {activeSholat.nama_sholat}!</h3>
                  <p className="text-xs opacity-90">Segera lakukan absensi</p>
                </div>
              </div>
              <button 
                onClick={() => {
                    setCurrentView('scan');
                    setScanningQR(false); // Reset status scan saat pindah ke halaman scan
                }}
                className="bg-white text-orange-600 px-4 py-2 rounded-lg font-semibold text-sm"
              >
                Absen
              </button>
            </div>
          )}

          {/* Location Status Card */}
          <div className={`bg-white rounded-xl p-4 mb-4 ${isInRange ? 'border border-green-500' : 'border border-red-500'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isInRange ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800">Lokasi</h3>
                  <p className="text-xs text-gray-600">
                    {distance !== null ? (
                      <>
                        Jarak: <span className="font-semibold">{distance.toFixed(1)}m</span> {isInRange ? '✓' : '✗'}
                      </>
                    ) : (
                      'Mengambil...'
                    )}
                  </p>
                </div>
              </div>
              {isInRange ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <XCircle className="w-6 h-6 text-red-600" />
              )}
            </div>
          </div>

          {/* Statistik Cards */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-white rounded-xl p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <Calendar className="w-6 h-6 text-blue-600" />
                <div>
                  <p className="text-xs text-gray-500">Total</p>
                  <p className="font-bold text-gray-800">{totalAbsensi}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-6 h-6 text-green-600" />
                <div>
                  <p className="text-xs text-gray-500">Hadir</p>
                  <p className="font-bold text-gray-800">{totalHadir}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-purple-600" />
                <div>
                  <p className="text-xs text-gray-500">%</p>
                  <p className="font-bold text-gray-800">{persentaseKehadiran}%</p>
                </div>
              </div>
            </div>
          </div>

          {/* Jadwal Sholat Card */}
          <div className="bg-white rounded-xl p-4 mb-4 shadow-sm">
            <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Jadwal Hari Ini
            </h2>
            <div className="space-y-2">
              {jadwalSholat.map(jadwal => (
                <div 
                  key={jadwal.id} 
                  className={`p-3 rounded-lg ${
                    jadwal.status === 'active' ? 'bg-orange-100 border-l-4 border-orange-500' :
                    jadwal.status === 'completed' ? 'bg-gray-100' :
                    'bg-blue-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-gray-800">{jadwal.nama_sholat}</h3>
                      <p className="text-xs text-gray-600">{jadwal.waktu_mulai} - {jadwal.waktu_selesai}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      jadwal.status === 'active' ? 'bg-orange-500 text-white' :
                      jadwal.status === 'completed' ? 'bg-gray-400 text-white' :
                      'bg-blue-500 text-white'
                    }`}>
                      {jadwal.status === 'active' ? 'Berlangsung' :
                       jadwal.status === 'completed' ? 'Selesai' : 'Akan Datang'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Riwayat Absensi Card */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              Riwayat
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2 text-xs font-semibold text-gray-500">Tanggal</th>
                    <th className="text-left p-2 text-xs font-semibold text-gray-500">Sholat</th>
                    <th className="text-left p-2 text-xs font-semibold text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {riwayatAbsensi.map(item => (
                    <tr key={item.id} className="border-b hover:bg-gray-50">
                      <td className="p-2 text-sm">
                        {new Date(item.tanggal).toLocaleDateString('id-ID', { 
                          day: 'numeric', 
                          month: 'short' 
                        })}
                      </td>
                      <td className="p-2 text-sm font-medium">{item.sholat}</td>
                      <td className="p-2">
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Floating Action Button (FAB) */}
        {activeSholat && isInRange && (
          <button
            onClick={() => {
                setCurrentView('scan');
                setScanningQR(false); // Reset status scan saat pindah ke halaman scan
            }}
            className="fixed bottom-20 right-4 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition flex items-center justify-center z-50"
          >
            <QrCode className="w-8 h-8" />
          </button>
        )}
      </div>
    );
  };

  // Scan QR Page
  const renderScanQR = () => {
    // Logika scan sekarang di handle oleh state dan effect di atas
    // useEffect di atas sudah mengatur hidup/matinya kamera berdasarkan currentView

    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        {/* Android-like Toolbar for Scan */}
        <div className="bg-blue-600 text-white p-4 shadow-md">
            <div className="flex items-center justify-between">
                <button 
                  onClick={() => {
                    setScanningQR(false); // Reset status scan saat kembali
                    setCurrentView('dashboard');
                  }}
                  className="p-1"
                >
                    <ArrowLeft className="w-6 h-6" />
                </button>
                <h1 className="font-bold text-lg">Scan QR</h1>
                <div className="w-6 h-6"></div> {/* Spacer for alignment */}
            </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6">
          <div className="max-w-md w-full">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Scan QR Code</h2>
              <p className="text-gray-400">Arahkan kamera ke QR Code</p>
            </div>

            <div className="bg-white rounded-2xl p-8 text-center">
                {/* Elemen Video untuk menampilkan feed kamera */}
                <div className="relative w-full h-64 bg-black rounded-xl overflow-hidden mb-4">
                    <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted 
                        className="w-full h-full object-cover scale-x-[-1]" // <-- Tambahkan kelas ini untuk flip horizontal
                    />
                    {/* Overlay atau indikator scan bisa ditambahkan di sini */}
                    {scanningQR && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
                            <div className="space-y-2">
                                <div className="flex items-center justify-center gap-2">
                                <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce"></div>
                                <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                </div>
                                <p className="text-white font-medium">Memindai...</p>
                            </div>
                        </div>
                    )}
                </div>

                {!scanningQR && (
                    <button
                        onClick={handleScanQR}
                        className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold hover:bg-blue-700 transition"
                    >
                        Mulai Scan
                    </button>
                )}
            </div>

            {/* Location Info */}
            <div className={`mt-6 p-4 rounded-xl ${isInRange ? 'bg-green-900 bg-opacity-50' : 'bg-red-900 bg-opacity-50'}`}>
              <div className="flex items-center gap-3 text-white">
                <MapPin className="w-5 h-5" />
                <div>
                  <p className="text-sm font-medium">
                    {isInRange ? '✓ Lokasi Valid' : '✗ Lokasi Tidak Valid'}
                  </p>
                  <p className="text-xs opacity-80">
                    Jarak: {distance?.toFixed(1)}m dari masjid
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render berdasarkan currentView
  if (currentView === 'login') return renderLogin();
  if (currentView === 'scan') return renderScanQR(); // renderScanQR sekarang tidak mengandung useEffect
  return renderDashboard();
}