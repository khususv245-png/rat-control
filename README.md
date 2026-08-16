# 🚀 Rat-Control: Multi-Device Control & Monitoring System

Sistem terdistribusi yang menghubungkan **ADMIN PANEL** (Dashboard Pengendali & Pemantau) dan **TESTING** (Aplikasi Klien / Perangkat Target) secara *real-time* menggunakan **Google Firebase**.

---

## 📑 Daftar Isi
- [Arsitektur Sistem](#-arsitektur-sistem)
- [Struktur Proyek](#-struktur-proyek)
- [Fitur Utama](#-fitur-utama)
- [Struktur Database Firebase](#-struktur-database-firebase)
- [Daftar Perizinan Klien (TESTING App)](#-daftar-perizinan-klien-testing-app)
- [Panduan Pengaturan Firebase](#-panduan-pengaturan-firebase)
- [Petunjuk Menjalankan](#-petunjuk-menjalankan)

---

## 🏛 Arsitektur Sistem

```mermaid
graph TD
    subgraph "ADMIN PANEL (Controller Web)"
        A[Admin Web Dashboard] <-->|Realtime Listener & Commands| FB[(Firebase Realtime Database)]
        A -->|Render Map & Status| UI[User Interface / Leaflet Map]
    end

    subgraph "TESTING (Client Device / Android App)"
        B[Android / Client App] <-->|Sync Status & Read Commands| FB
        B -->|Hardware Control| HW[Flashlight / Senter]
        B -->|GPS Tracking| GPS[Fused Location Provider]
        B -->|Hardware Stats| BAT[Battery & Device Info]
    end
```

---

## 📂 Struktur Proyek

```text
Rat-Control/
├── README.md                      # Dokumentasi & panduan utama sistem
├── admin-panel/                   # Aplikasi 1: Web Dashboard Pengendali
│   ├── index.html                 # Halaman utama Admin Panel (Responsive UI)
│   ├── css/
│   │   └── style.css              # Styling Modern Dark/Light Glassmorphism
│   ├── js/
│   │   ├── firebase-config.js     # Konfigurasi & Inisialisasi Firebase
│   │   ├── app.js                 # Logika Admin Panel & State Management
│   │   └── map.js                 # Integrasi Peta GPS Realtime (Leaflet.js)
│   └── assets/                    # Ikon & media pendukung
│
├── testing-app/                   # Aplikasi 2: Android Native Client App (Kotlin)
│   ├── app/
│   │   ├── build.gradle.kts       # Dependencies (Firebase, Play Services Location)
│   │   └── src/main/
│   │       ├── AndroidManifest.xml # Deklarasi Perizinan (Kamera, Lokasi, Internet, Media)
│   │       ├── java/com/example/testingapp/
│   │       │   ├── MainActivity.kt         # Penanganan Permission & UI
│   │       │   ├── FirebaseService.kt      # Listener Command & Sync Status Realtime
│   │       │   ├── FlashlightController.kt # Pengendali Lampu Senter (CameraManager)
│   │       │   ├── LocationTracker.kt      # Pengambil Koordinat GPS Akurat
│   │       │   └── DeviceInfoHelper.kt     # Pengambil Data Baterai, Model, Jaringan
│   │       └── res/
│   │           ├── layout/activity_main.xml# UI Klien
│   │           └── values/strings.xml
│   ├── build.gradle.kts
│   └── settings.gradle.kts
│
└── testing-web-simulator/         # Simulator Klien Web (Opsional untuk testing cepat di browser)
    ├── index.html
    └── simulator.js
```

---

## ✨ Fitur Utama

### 1. 🖥️ ADMIN PANEL
- **Realtime Device List**: Menampilkan semua perangkat yang menginstal aplikasi TESTING beserta status online/offline dan waktu aktif terakhir (*last seen*).
- **Detail Perangkat Interaktif**:
  - Nama perangkat, Model, Manufaktur, Versi OS Android, Persentase Baterai, Status Pengecasan, dan Alamat IP.
  - Status Izin Aktif (Lokasi, Kamera/Flash, Media/Penyimpanan).
- **Remote Flashlight Control**: Tombol switch untuk menyalakan dan mematikan senter HP target secara *real-time*.
- **Live GPS Tracking**: Integrasi peta (OpenStreetMap + Leaflet) yang menampilkan titik koordinat GPS perangkat secara langsung.
- **Aksi Cepat Tambahan**: Fitur getar (*vibrate*), tes sinyal (*ping*), dan penyegaran data instan.

### 2. 📱 TESTING APP (Client)
- **Manajemen Perizinan Otomatis**: Meminta izin akses (Internet, Lokasi Akurat, Kamera/Senter, Media/Penyimpanan) saat pertama kali dibuka.
- **Background Sync Service**: Menghubungkan perangkat ke Firebase secara otomatis saat aplikasi aktif.
- **Torch Hardware Execution**: Mengeksekusi instruksi nyala/mati senter seketika setelah menerima trigger dari Admin.
- **Location Poller**: Mengirimkan data lintang/bujur (Latitude/Longitude) secara periodik atau berdasarkan perintah admin.

---

## 🗄 Struktur Database Firebase

Format Realtime Database pada path root `/devices`:

```json
{
  "devices": {
    "DEVICE_UNIQUE_ID_001": {
      "info": {
        "deviceName": "Samsung Galaxy S22",
        "model": "SM-S901B",
        "manufacturer": "Samsung",
        "osVersion": "Android 14 (API 34)",
        "batteryLevel": 85,
        "isCharging": false,
        "ipAddress": "192.168.1.15",
        "online": true,
        "lastSeen": 1723795200000
      },
      "permissions": {
        "internet": true,
        "location": true,
        "camera": true,
        "media": true
      },
      "location": {
        "latitude": -6.2088,
        "longitude": 106.8456,
        "accuracy": 12.5,
        "timestamp": 1723795200000
      },
      "commands": {
        "flashlight": false,
        "vibrate": false,
        "alertSound": false,
        "requestLocationRefresh": false
      }
    }
  }
}
```

---

## 🔒 Daftar Perizinan Klien (TESTING App)

Aplikasi klien memerlukan deklarasi di `AndroidManifest.xml` serta runtime permission request:

| Izin Android | Tujuan / Kegunaan |
|---|---|
| `android.permission.INTERNET` | Menghubungkan perangkat ke Firebase Realtime Database |
| `android.permission.ACCESS_NETWORK_STATE` | Memeriksa status koneksi internet perangkat |
| `android.permission.ACCESS_FINE_LOCATION` | Mendapatkan koordinat GPS presisi tinggi untuk pelacakan di Admin Panel |
| `android.permission.ACCESS_COARSE_LOCATION` | Mendapatkan estimasi lokasi berbasis jaringan/WiFi |
| `android.permission.CAMERA` | Mengakses modul `CameraManager` untuk menyalakan/mematikan lampu senter (*torch*) |
| `android.permission.FLASHLIGHT` | Menjamin kontrol lampu kilat perangkat |
| `android.permission.READ_MEDIA_IMAGES` (Android 13+) / `READ_EXTERNAL_STORAGE` | Memeriksa ketersediaan akses media/penyimpanan perangkat |
| `android.permission.VIBRATE` | Menjalankan perintah getar dari admin |

---

## ⚙️ Panduan Pengaturan Firebase

1. Buka [Firebase Console](https://console.firebase.google.com/).
2. Buat proyek baru (misal: `rat-control-project`).
3. Aktifkan **Realtime Database**:
   - Pilih tab **Build** > **Realtime Database** > **Create Database**.
   - Pilih lokasi database (misal: *Singapore / asia-southeast1* atau *us-central1*).
   - Pada tab **Rules**, atur aturan pengujian (atau autentikasi sesuai kebutuhan):
     ```json
     {
       "rules": {
         ".read": true,
         ".write": true
       }
     }
     ```
4. Dapatkan Konfigurasi Firebase:
   - Masuk ke **Project Settings** > tab **General**.
   - Tambahkan Web App untuk **ADMIN PANEL** dan salin objek konfigurasi `firebaseConfig`.
   - Tambahkan Android App untuk **TESTING APP** dengan package name `com.example.testingapp` dan unduh `google-services.json`.

---

## 🚀 Petunjuk Menjalankan

### Menjalankan ADMIN PANEL:
1. Buka file `admin-panel/js/firebase-config.js`.
2. Masukkan konfigurasi Firebase Anda (`apiKey`, `databaseURL`, `projectId`, dll).
3. Buka file `admin-panel/index.html` langsung di browser atau jalankan local server (misal: ekstensi *Live Server* VSCode atau `npx serve admin-panel`).

### Menjalankan TESTING APP:
1. Buka folder `testing-app` di **Android Studio**.
2. Masukkan file `google-services.json` ke folder `testing-app/app/`.
3. Hubungkan perangkat fisik Android atau Emulator.
4. Klik **Run / Debug** untuk menginstal aplikasi.
5. Berikan izin saat dialog permission muncul di layar HP.
6. Perangkat akan langsung terdeteksi di ADMIN PANEL!
