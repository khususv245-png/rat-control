/**
 * TESTING APP - WEB CLIENT SIMULATOR LOGIC
 * Rat-Control System
 */

document.addEventListener('DOMContentLoaded', () => {
    const DEVICE_ID = 'DEV_SIMULATOR_01';
    let firebaseDb = null;
    let isTorchOn = false;

    // DOM Elements - Status & Screen
    const simStatusDot = document.getElementById('simStatusDot');
    const simStatusText = document.getElementById('simStatusText');
    const screenBatteryBadge = document.getElementById('screenBatteryBadge');
    const screenConnectionText = document.getElementById('screenConnectionText');
    const screenDeviceId = document.getElementById('screenDeviceId');
    const screenFlashlightCard = document.getElementById('screenFlashlightCard');
    const screenFlashlightText = document.getElementById('screenFlashlightText');
    const torchBulb = document.getElementById('torchBulb');
    const torchBeam = document.getElementById('torchBeam');
    const vibrateAlert = document.getElementById('vibrateAlert');

    // DOM Elements - Permissions Status on Screen
    const simPermLocationText = document.getElementById('simPermLocationText');
    const simPermCameraText = document.getElementById('simPermCameraText');
    const simPermMediaText = document.getElementById('simPermMediaText');

    // DOM Elements - Controls
    const inputDeviceName = document.getElementById('inputDeviceName');
    const sliderBattery = document.getElementById('sliderBattery');
    const lblBatteryVal = document.getElementById('lblBatteryVal');
    const inputLatitude = document.getElementById('inputLatitude');
    const inputLongitude = document.getElementById('inputLongitude');
    const btnManualToggleTorch = document.getElementById('btnManualToggleTorch');
    const chkPermLocation = document.getElementById('chkPermLocation');
    const chkPermCamera = document.getElementById('chkPermCamera');
    const chkPermMedia = document.getElementById('chkPermMedia');
    const btnForceSync = document.getElementById('btnForceSync');
    const locationButtons = document.querySelectorAll('.btn-location');

    /* ==========================================================================
       1. FIREBASE INITIALIZATION
       ========================================================================== */

    function initFirebase() {
        const STORAGE_KEY = 'rat_control_firebase_config';
        let config = {
            apiKey: "AIzaSyCkQyoRiPc87SgwDNNgWQ433p4B44y_uAo",
            authDomain: "testing-r4t.firebaseapp.com",
            databaseURL: "https://testing-r4t-default-rtdb.firebaseio.com",
            projectId: "testing-r4t",
            storageBucket: "testing-r4t.firebasestorage.app",
            messagingSenderId: "108834737712",
            appId: "1:108834737712:web:05075573bcc328fa66e7f5",
            measurementId: "G-MW8VREL0JD"
        };

        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                config = { ...config, ...JSON.parse(saved) };
            } catch (e) {
                console.error("Gagal parse config", e);
            }
        }

        try {
            if (firebase.apps.length === 0) {
                firebase.initializeApp(config);
            }
            firebaseDb = firebase.database();

            // Monitor connection
            const connectedRef = firebaseDb.ref('.info/connected');
            connectedRef.on('value', (snap) => {
                const connected = snap.val() === true;
                updateConnectionStatus(connected);
                if (connected) {
                    registerDeviceInFirebase();
                    listenToRemoteCommands();
                }
            });

        } catch (error) {
            console.error('Firebase init error in simulator:', error);
            updateConnectionStatus(false, error.message);
        }
    }

    function updateConnectionStatus(isConnected, error = null) {
        if (isConnected) {
            simStatusDot.className = 'dot online';
            simStatusText.innerText = 'Terhubung ke Firebase';
            screenConnectionText.innerText = 'Aktif (Live)';
            screenConnectionText.className = 'text-green';
        } else {
            simStatusDot.className = 'dot offline';
            simStatusText.innerText = error ? `Gagal: ${error}` : 'Terputus dari Firebase';
            screenConnectionText.innerText = 'Terputus';
            screenConnectionText.className = 'text-red';
        }
    }

    /* ==========================================================================
       2. DEVICE REGISTRATION & SYNC
       ========================================================================== */

    function registerDeviceInFirebase() {
        if (!firebaseDb) return;

        const deviceRef = firebaseDb.ref(`devices/${DEVICE_ID}`);
        const infoRef = deviceRef.child('info');

        // On disconnect trigger
        infoRef.child('online').onDisconnect().setValue(false);
        infoRef.child('lastSeen').onDisconnect().setValue(firebase.database.ServerValue.TIMESTAMP);

        syncFullState();
    }

    function syncFullState() {
        if (!firebaseDb) return;

        const batteryVal = parseInt(sliderBattery.value, 10);
        const lat = parseFloat(inputLatitude.value) || -6.2088;
        const lng = parseFloat(inputLongitude.value) || 106.8456;
        const devName = inputDeviceName.value.trim() || 'Virtual Device Client';

        const devicePayload = {
            info: {
                deviceId: DEVICE_ID,
                deviceName: devName,
                model: "Virtual Simulator Phone",
                manufacturer: "Android Simulator",
                osVersion: "Android 14 (API 34)",
                batteryLevel: batteryVal,
                isCharging: false,
                ipAddress: "192.168.1.55",
                online: true,
                lastSeen: firebase.database.ServerValue.TIMESTAMP
            },
            permissions: {
                internet: true,
                location: chkPermLocation.checked,
                camera: chkPermCamera.checked,
                media: chkPermMedia.checked
            },
            location: {
                latitude: lat,
                longitude: lng,
                accuracy: 7.5,
                timestamp: Date.now()
            },
            commands: {
                flashlight: isTorchOn,
                vibrate: false
            }
        };

        firebaseDb.ref(`devices/${DEVICE_ID}`).update(devicePayload)
            .then(() => {
                console.log("Simulator data synced to Firebase successfully.");
            })
            .catch(err => console.error("Sync error:", err));

        updateScreenUI();
    }

    /* ==========================================================================
       3. LISTEN TO REMOTE COMMANDS (ADMIN -> SIMULATOR)
       ========================================================================== */

    function listenToRemoteCommands() {
        if (!firebaseDb) return;

        const commandsRef = firebaseDb.ref(`devices/${DEVICE_ID}/commands`);

        // Flashlight remote trigger
        commandsRef.child('flashlight').on('value', (snap) => {
            const shouldTurnOn = snap.val() === true;
            setFlashlightState(shouldTurnOn);
        });

        // Vibrate remote trigger
        commandsRef.child('vibrate').on('value', (snap) => {
            if (snap.val() === true) {
                triggerVibrateAnimation();
            }
        });
    }

    function setFlashlightState(turnOn) {
        isTorchOn = turnOn;

        if (turnOn) {
            torchBulb.classList.add('active');
            torchBeam.classList.remove('hidden');
            screenFlashlightCard.classList.add('active');
            screenFlashlightText.innerText = 'HIDUP (ON)';
            screenFlashlightText.style.color = 'var(--accent-yellow)';
        } else {
            torchBulb.classList.remove('active');
            torchBeam.classList.add('hidden');
            screenFlashlightCard.classList.remove('active');
            screenFlashlightText.innerText = 'MATI (OFF)';
            screenFlashlightText.style.color = 'inherit';
        }
    }

    function triggerVibrateAnimation() {
        vibrateAlert.classList.remove('hidden');
        setTimeout(() => {
            vibrateAlert.classList.add('hidden');
        }, 2500);
    }

    /* ==========================================================================
       4. SCREEN UI UPDATE
       ========================================================================== */

    function updateScreenUI() {
        const batteryVal = sliderBattery.value;
        lblBatteryVal.innerText = `${batteryVal}%`;
        screenBatteryBadge.innerText = `${batteryVal}% ⚡`;

        // Update Permissions on Screen
        updatePermBadge(simPermLocationText, chkPermLocation.checked);
        updatePermBadge(simPermCameraText, chkPermCamera.checked);
        updatePermBadge(simPermMediaText, chkPermMedia.checked);
    }

    function updatePermBadge(el, isGranted) {
        if (!el) return;
        el.className = isGranted ? 'perm-status granted' : 'perm-status denied';
        el.innerText = isGranted ? 'Aktif' : 'Ditolak';
    }

    /* ==========================================================================
       5. CONTROLS EVENT HANDLERS
       ========================================================================== */

    sliderBattery.addEventListener('input', () => {
        updateScreenUI();
        if (firebaseDb) {
            firebaseDb.ref(`devices/${DEVICE_ID}/info/batteryLevel`).set(parseInt(sliderBattery.value, 10));
        }
    });

    // Quick Location Buttons
    locationButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            locationButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const lat = parseFloat(btn.dataset.lat);
            const lng = parseFloat(btn.dataset.lng);

            inputLatitude.value = lat;
            inputLongitude.value = lng;

            if (firebaseDb) {
                firebaseDb.ref(`devices/${DEVICE_ID}/location`).update({
                    latitude: lat,
                    longitude: lng,
                    accuracy: 8.0,
                    timestamp: Date.now()
                });
            }
        });
    });

    inputLatitude.addEventListener('change', () => syncFullState());
    inputLongitude.addEventListener('change', () => syncFullState());
    inputDeviceName.addEventListener('change', () => syncFullState());

    // Permission Switches
    [chkPermLocation, chkPermCamera, chkPermMedia].forEach(chk => {
        chk.addEventListener('change', () => {
            updateScreenUI();
            if (firebaseDb) {
                firebaseDb.ref(`devices/${DEVICE_ID}/permissions`).update({
                    location: chkPermLocation.checked,
                    camera: chkPermCamera.checked,
                    media: chkPermMedia.checked
                });
            }
        });
    });

    // Manual Local Torch Toggle
    btnManualToggleTorch.addEventListener('click', () => {
        const nextState = !isTorchOn;
        setFlashlightState(nextState);
        if (firebaseDb) {
            firebaseDb.ref(`devices/${DEVICE_ID}/commands/flashlight`).set(nextState);
        }
    });

    btnForceSync.addEventListener('click', () => {
        syncFullState();
        alert('Data simulator berhasil disinkronkan ke Firebase!');
    });

    // Start Simulator
    initFirebase();
});
