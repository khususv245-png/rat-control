/**
 * ADMIN PANEL MAIN APPLICATION LOGIC
 * Rat-Control System
 */

document.addEventListener('DOMContentLoaded', () => {
    // App State
    let devicesData = {};
    let selectedDeviceId = null;
    let deviceListeners = {};

    // DOM References - Sidebar & Header
    const dbStatusDot = document.getElementById('dbStatusDot');
    const dbStatusText = document.getElementById('dbStatusText');
    const deviceListContainer = document.getElementById('deviceListContainer');
    const deviceListEmpty = document.getElementById('deviceListEmpty');
    const deviceCountBadge = document.getElementById('deviceCountBadge');
    const deviceSearchInput = document.getElementById('deviceSearchInput');
    const btnRefreshDevices = document.getElementById('btnRefreshDevices');
    const btnLoadDemoData = document.getElementById('btnLoadDemoData');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.querySelector('.sidebar');

    // DOM References - Main Area
    const noDeviceSelected = document.getElementById('noDeviceSelected');
    const deviceDetailGrid = document.getElementById('deviceDetailGrid');
    const headerDeviceInfo = document.getElementById('headerDeviceInfo');

    // DOM References - Flashlight & Controls
    const flashlightToggle = document.getElementById('flashlightToggle');
    const flashlightBox = document.querySelector('.flashlight-box');
    const flashlightStateText = document.getElementById('flashlightStateText');
    const btnTriggerVibrate = document.getElementById('btnTriggerVibrate');
    const btnRequestLocation = document.getElementById('btnRequestLocation');
    const btnPingDevice = document.getElementById('btnPingDevice');
    const btnCenterMap = document.getElementById('btnCenterMap');
    const btnClearLogs = document.getElementById('btnClearLogs');
    const activityLogsContainer = document.getElementById('activityLogsContainer');

    // DOM References - Info Fields
    const selectedDeviceOnlineStatus = document.getElementById('selectedDeviceOnlineStatus');
    const valDeviceName = document.getElementById('valDeviceName');
    const valDeviceModel = document.getElementById('valDeviceModel');
    const valDeviceOS = document.getElementById('valDeviceOS');
    const valBatteryPercent = document.getElementById('valBatteryPercent');
    const valBatteryFill = document.getElementById('valBatteryFill');
    const valDeviceIP = document.getElementById('valDeviceIP');
    const valLastSeen = document.getElementById('valLastSeen');

    // DOM References - Permissions
    const permInternet = document.getElementById('permInternet');
    const permLocation = document.getElementById('permLocation');
    const permCamera = document.getElementById('permCamera');
    const permMedia = document.getElementById('permMedia');

    // DOM References - Modal
    const configModal = document.getElementById('configModal');
    const btnOpenConfig = document.getElementById('btnOpenConfig');
    const btnCloseConfig = document.getElementById('btnCloseConfig');
    const btnSaveConfig = document.getElementById('btnSaveConfig');
    const btnResetConfig = document.getElementById('btnResetConfig');
    const cfgApiKey = document.getElementById('cfgApiKey');
    const cfgDbUrl = document.getElementById('cfgDbUrl');
    const cfgProjectId = document.getElementById('cfgProjectId');
    const cfgAppId = document.getElementById('cfgAppId');

    /* ==========================================================================
       1. INITIALIZATION & FIREBASE SETUP
       ========================================================================== */

    function initApplication() {
        logActivity('Admin Panel diinisialisasi.');
        
        // Listen to connection status changes
        window.firebaseManager.onConnectionChange((connected, errorMsg) => {
            if (connected) {
                dbStatusDot.className = 'status-indicator online';
                dbStatusText.innerText = 'Terhubung ke Firebase';
                logActivity('Koneksi Firebase Realtime Database aktif.');
                attachFirebaseDevicesListener();
            } else {
                dbStatusDot.className = 'status-indicator offline';
                dbStatusText.innerText = errorMsg ? 'Gagal Terhubung' : 'Terputus';
                if (errorMsg) logActivity(`Peringatan Firebase: ${errorMsg}`);
            }
        });

        // Initialize Firebase
        window.firebaseManager.init();

        // Setup event handlers
        setupEventListeners();
    }

    /* ==========================================================================
       2. FIREBASE REALTIME LISTENERS
       ========================================================================== */

    function attachFirebaseDevicesListener() {
        const db = window.firebaseManager.getDatabase();
        if (!db) return;

        const devicesRef = db.ref('devices');
        devicesRef.on('value', (snapshot) => {
            const val = snapshot.val();
            if (val) {
                devicesData = val;
            } else {
                devicesData = {};
            }
            renderDeviceList();

            // If selected device is active, update its detail view
            if (selectedDeviceId && devicesData[selectedDeviceId]) {
                renderSelectedDeviceDetails(selectedDeviceId);
            }
        }, (error) => {
            console.error('Error reading devices from Firebase:', error);
            logActivity(`Error membaca data perangkat: ${error.message}`);
        });
    }

    /* ==========================================================================
       3. RENDER DEVICE LIST (SIDEBAR)
       ========================================================================== */

    function renderDeviceList() {
        const query = deviceSearchInput.value.toLowerCase().trim();
        const deviceIds = Object.keys(devicesData).filter(id => {
            const dev = devicesData[id];
            const name = (dev.info?.deviceName || id).toLowerCase();
            const model = (dev.info?.model || '').toLowerCase();
            return name.includes(query) || model.includes(query) || id.toLowerCase().includes(query);
        });

        deviceCountBadge.innerText = deviceIds.length;

        if (deviceIds.length === 0) {
            deviceListContainer.innerHTML = '';
            deviceListContainer.appendChild(deviceListEmpty);
            return;
        }

        deviceListContainer.innerHTML = '';
        deviceIds.forEach(id => {
            const dev = devicesData[id];
            const info = dev.info || {};
            const isOnline = info.online === true;
            const deviceName = info.deviceName || `Perangkat #${id.substring(0, 6)}`;
            const deviceModel = info.model || info.manufacturer || 'Android Device';

            const itemEl = document.createElement('div');
            itemEl.className = `device-item ${id === selectedDeviceId ? 'active' : ''}`;
            itemEl.dataset.deviceId = id;

            itemEl.innerHTML = `
                <div class="device-icon-box">
                    <i class="fa-solid fa-mobile-screen"></i>
                </div>
                <div class="device-meta">
                    <div class="device-meta-title">${escapeHtml(deviceName)}</div>
                    <div class="device-meta-sub">
                        <span class="device-badge-dot ${isOnline ? 'online' : 'offline'}"></span>
                        <span>${escapeHtml(deviceModel)}</span>
                        <span>•</span>
                        <span>${info.batteryLevel !== undefined ? info.batteryLevel + '%' : '-'}</span>
                    </div>
                </div>
            `;

            itemEl.addEventListener('click', () => {
                selectDevice(id);
                // Close sidebar on mobile after selection
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                }
            });

            deviceListContainer.appendChild(itemEl);
        });
    }

    /* ==========================================================================
       4. SELECT & RENDER DEVICE DETAILS
       ========================================================================== */

    function selectDevice(deviceId) {
        selectedDeviceId = deviceId;
        logActivity(`Memilih perangkat: ${deviceId}`);

        // Update active class on list
        document.querySelectorAll('.device-item').forEach(el => {
            el.classList.toggle('active', el.dataset.deviceId === deviceId);
        });

        // Show details grid & hide empty prompt
        noDeviceSelected.classList.add('hidden');
        deviceDetailGrid.classList.remove('hidden');

        // Render Map
        window.deviceMap.init();
        window.deviceMap.invalidateSize();

        // Render full details
        renderSelectedDeviceDetails(deviceId);
    }

    function renderSelectedDeviceDetails(deviceId) {
        const device = devicesData[deviceId];
        if (!device) return;

        const info = device.info || {};
        const permissions = device.permissions || {};
        const location = device.location || {};
        const commands = device.commands || {};

        // Update Header headline
        headerDeviceInfo.innerHTML = `
            <h1>${escapeHtml(info.deviceName || 'Perangkat Terpilih')}</h1>
            <p class="subtitle">ID: <code class="font-mono text-cyan">${escapeHtml(deviceId)}</code> • ${info.model || 'Android'}</p>
        `;

        // Online Status
        const isOnline = info.online === true;
        selectedDeviceOnlineStatus.className = `status-pill ${isOnline ? 'online' : 'offline'}`;
        selectedDeviceOnlineStatus.innerText = isOnline ? 'Online (Terhubung)' : 'Offline (Terputus)';

        // Flashlight State
        const isTorchOn = commands.flashlight === true;
        flashlightToggle.checked = isTorchOn;
        flashlightBox.classList.toggle('active', isTorchOn);
        flashlightStateText.innerText = isTorchOn ? 'HIDUP (ON)' : 'MATI (OFF)';
        flashlightStateText.style.color = isTorchOn ? 'var(--accent-yellow)' : 'inherit';

        // Information Grid
        valDeviceName.innerText = info.deviceName || 'Tidak diketahui';
        valDeviceModel.innerText = `${info.manufacturer || ''} ${info.model || ''}`.trim() || 'Android Device';
        valDeviceOS.innerText = info.osVersion || 'Android OS';
        
        const batteryLvl = info.batteryLevel !== undefined ? info.batteryLevel : 0;
        valBatteryPercent.innerText = `${batteryLvl}% ${info.isCharging ? '⚡ (Charging)' : ''}`;
        valBatteryFill.style.width = `${Math.min(Math.max(batteryLvl, 0), 100)}%`;
        valBatteryFill.style.background = batteryLvl > 20 ? 'linear-gradient(90deg, #10b981, #34d399)' : 'linear-gradient(90deg, #ef4444, #f87171)';
        
        valDeviceIP.innerText = info.ipAddress || '192.168.1.1';
        valLastSeen.innerText = info.lastSeen ? formatTimestamp(info.lastSeen) : 'Baru saja';

        // Permissions Badges
        updatePermissionBadge(permLocation, permissions.location, 'Lokasi GPS');
        updatePermissionBadge(permCamera, permissions.camera, 'Kamera/Flash');
        updatePermissionBadge(permMedia, permissions.media, 'Media/Storage');

        // Update GPS Map Location
        if (location.latitude && location.longitude) {
            window.deviceMap.updateLocation(
                location.latitude,
                location.longitude,
                location.accuracy || 10,
                info.deviceName || deviceId
            );
        }
    }

    function updatePermissionBadge(badgeEl, isGranted, label) {
        if (!badgeEl) return;
        if (isGranted === true) {
            badgeEl.className = 'perm-badge granted';
            badgeEl.innerHTML = `<i class="fa-solid fa-check"></i> Diizinkan`;
        } else if (isGranted === false) {
            badgeEl.className = 'perm-badge denied';
            badgeEl.innerHTML = `<i class="fa-solid fa-xmark"></i> Ditolak`;
        } else {
            badgeEl.className = 'perm-badge';
            badgeEl.innerHTML = `<i class="fa-solid fa-question"></i> Belum Dikonfirmasi`;
        }
    }

    /* ==========================================================================
       5. COMMAND DISPATCHERS (FLASHLIGHT, VIBRATE, REFRESH)
       ========================================================================== */

    function setDeviceFlashlight(deviceId, turnOn) {
        if (!deviceId) return;
        logActivity(`Mengirim perintah Lampu Senter: [${turnOn ? 'HIDUP (ON)' : 'MATI (OFF)'}] ke ${deviceId}`);

        // Update local state immediately for instant feedback
        if (devicesData[deviceId]) {
            if (!devicesData[deviceId].commands) devicesData[deviceId].commands = {};
            devicesData[deviceId].commands.flashlight = turnOn;
            renderSelectedDeviceDetails(deviceId);
        }

        // Send to Firebase
        const db = window.firebaseManager.getDatabase();
        if (db) {
            db.ref(`devices/${deviceId}/commands/flashlight`).set(turnOn)
                .then(() => {
                    logActivity(`Perintah senter berhasil terkirim ke Firebase.`);
                })
                .catch(err => {
                    logActivity(`Gagal mengirim perintah senter: ${err.message}`);
                });
        }
    }

    function sendDeviceCommand(deviceId, commandKey, commandVal = true) {
        if (!deviceId) return;
        logActivity(`Mengirim trigger [${commandKey}] ke ${deviceId}`);

        const db = window.firebaseManager.getDatabase();
        if (db) {
            const cmdRef = db.ref(`devices/${deviceId}/commands/${commandKey}`);
            cmdRef.set(commandVal).then(() => {
                // Auto reset trigger after 2 seconds
                setTimeout(() => cmdRef.set(false), 2000);
            });
        }
    }

    /* ==========================================================================
       6. EVENT LISTENERS
       ========================================================================== */

    function setupEventListeners() {
        // Flashlight Toggle Switch
        flashlightToggle.addEventListener('change', (e) => {
            if (!selectedDeviceId) return;
            setDeviceFlashlight(selectedDeviceId, e.target.checked);
        });

        // Trigger Vibrate Button
        btnTriggerVibrate.addEventListener('click', () => {
            if (!selectedDeviceId) return;
            sendDeviceCommand(selectedDeviceId, 'vibrate', true);
            alert(`Perintah getar dikirim ke ${devicesData[selectedDeviceId]?.info?.deviceName || selectedDeviceId}`);
        });

        // Request Location Refresh
        btnRequestLocation.addEventListener('click', () => {
            if (!selectedDeviceId) return;
            sendDeviceCommand(selectedDeviceId, 'requestLocationRefresh', true);
            logActivity(`Meminta pembaruan koordinat GPS terkini...`);
        });

        // Ping Device
        btnPingDevice.addEventListener('click', () => {
            if (!selectedDeviceId) return;
            sendDeviceCommand(selectedDeviceId, 'ping', Date.now());
            logActivity(`Ping terkirim. Menunggu respon perangkat.`);
        });

        // Center Map
        btnCenterMap.addEventListener('click', () => {
            window.deviceMap.centerOnDevice();
        });

        // Search Device Filter
        deviceSearchInput.addEventListener('input', () => {
            renderDeviceList();
        });

        // Refresh List Button
        btnRefreshDevices.addEventListener('click', () => {
            renderDeviceList();
            logActivity('Daftar perangkat dimuat ulang.');
        });

        // Clear Logs
        btnClearLogs.addEventListener('click', () => {
            activityLogsContainer.innerHTML = '';
            logActivity('Log dibersihkan.');
        });

        // Mobile Menu Toggle
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });

        // Demo Data Loader (Allows immediate offline/visual testing)
        btnLoadDemoData.addEventListener('click', () => {
            loadDemoSimulatorData();
        });

        // Configuration Modal
        btnOpenConfig.addEventListener('click', () => {
            const cfg = window.firebaseManager.config;
            cfgApiKey.value = cfg.apiKey || '';
            cfgDbUrl.value = cfg.databaseURL || '';
            cfgProjectId.value = cfg.projectId || '';
            cfgAppId.value = cfg.appId || '';
            configModal.classList.remove('hidden');
        });

        btnCloseConfig.addEventListener('click', () => {
            configModal.classList.add('hidden');
        });

        btnSaveConfig.addEventListener('click', () => {
            const newCfg = {
                apiKey: cfgApiKey.value.trim(),
                databaseURL: cfgDbUrl.value.trim(),
                projectId: cfgProjectId.value.trim(),
                appId: cfgAppId.value.trim()
            };
            window.firebaseManager.saveConfig(newCfg);
            configModal.classList.add('hidden');
            logActivity('Konfigurasi Firebase diperbarui.');
        });

        btnResetConfig.addEventListener('click', () => {
            if (confirm('Reset konfigurasi ke default?')) {
                window.firebaseManager.resetConfig();
                configModal.classList.add('hidden');
                logActivity('Konfigurasi Firebase direset ke default.');
            }
        });
    }

    /* ==========================================================================
       7. DEMO / SIMULATION MODE
       ========================================================================== */

    function loadDemoSimulatorData() {
        logActivity('Memuat data simulasi demo perangkat...');
        
        devicesData = {
            "DEVICE_TEST_GALAXY_S23": {
                info: {
                    deviceName: "Samsung Galaxy S23 Ultra",
                    model: "SM-S918B",
                    manufacturer: "Samsung",
                    osVersion: "Android 14 (OneUI 6.0)",
                    batteryLevel: 88,
                    isCharging: false,
                    ipAddress: "192.168.1.108",
                    online: true,
                    lastSeen: Date.now()
                },
                permissions: {
                    location: true,
                    camera: true,
                    media: true
                },
                location: {
                    latitude: -6.2088,
                    longitude: 106.8456,
                    accuracy: 8.5,
                    timestamp: Date.now()
                },
                commands: {
                    flashlight: false,
                    vibrate: false,
                    ping: 0
                }
            },
            "DEVICE_TEST_XIAOMI_13": {
                info: {
                    deviceName: "Xiaomi 13 Pro (Testing)",
                    model: "2210132G",
                    manufacturer: "Xiaomi",
                    osVersion: "Android 13 (HyperOS)",
                    batteryLevel: 45,
                    isCharging: true,
                    ipAddress: "192.168.1.115",
                    online: true,
                    lastSeen: Date.now() - 60000
                },
                permissions: {
                    location: true,
                    camera: true,
                    media: false
                },
                location: {
                    latitude: -6.1754,
                    longitude: 106.8272,
                    accuracy: 12.0,
                    timestamp: Date.now()
                },
                commands: {
                    flashlight: false,
                    vibrate: false,
                    ping: 0
                }
            }
        };

        renderDeviceList();
        selectDevice("DEVICE_TEST_GALAXY_S23");
        logActivity('Data simulasi demo berhasil dimuat! Anda dapat menguji On/Off senter dan melihat peta.');
    }

    /* ==========================================================================
       8. UTILITY HELPERS
       ========================================================================== */

    function logActivity(message) {
        const timeStr = new Date().toLocaleTimeString('id-ID');
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.innerHTML = `<span class="log-time">[${timeStr}]</span> <span class="log-msg">${escapeHtml(message)}</span>`;
        activityLogsContainer.prepend(entry);
    }

    function formatTimestamp(ts) {
        if (!ts) return '-';
        const d = new Date(ts);
        return d.toLocaleTimeString('id-ID') + ' ' + d.toLocaleDateString('id-ID');
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Start App
    initApplication();
});
