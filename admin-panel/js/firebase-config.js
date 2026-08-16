/**
 * FIREBASE CONFIGURATION & INITIALIZER
 * Rat-Control Admin Panel
 */

const STORAGE_KEY = 'rat_control_firebase_config';

// User's Firebase project configuration
const defaultConfig = {
    apiKey: "AIzaSyCkQyoRiPc87SgwDNNgWQ433p4B44y_uAo",
    authDomain: "testing-r4t.firebaseapp.com",
    databaseURL: "https://testing-r4t-default-rtdb.firebaseio.com",
    projectId: "testing-r4t",
    storageBucket: "testing-r4t.firebasestorage.app",
    messagingSenderId: "108834737712",
    appId: "1:108834737712:web:05075573bcc328fa66e7f5",
    measurementId: "G-MW8VREL0JD"
};

class FirebaseManager {
    constructor() {
        this.app = null;
        this.database = null;
        this.isConnected = false;
        this.config = this.loadConfig();
        this.connectionListeners = [];
    }

    loadConfig() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Ensure latest credentials take precedence if user updated default
                return { ...defaultConfig, ...parsed };
            } catch (e) {
                console.error("Gagal membaca konfigurasi Firebase dari localStorage", e);
            }
        }
        return { ...defaultConfig };
    }

    saveConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
        return this.init();
    }

    resetConfig() {
        localStorage.removeItem(STORAGE_KEY);
        this.config = { ...defaultConfig };
        return this.init();
    }

    init() {
        try {
            if (firebase.apps.length > 0) {
                firebase.app().delete();
            }

            this.app = firebase.initializeApp(this.config);
            this.database = firebase.database();

            // Monitor Firebase connection status (.info/connected)
            const connectedRef = this.database.ref(".info/connected");
            connectedRef.on("value", (snap) => {
                this.isConnected = snap.val() === true;
                this.notifyConnectionListeners(this.isConnected);
            });

            console.log("Firebase initialized successfully with project:", this.config.projectId);
            return true;
        } catch (error) {
            console.error("Firebase init error:", error);
            this.isConnected = false;
            this.notifyConnectionListeners(false, error.message);
            return false;
        }
    }

    onConnectionChange(callback) {
        this.connectionListeners.push(callback);
    }

    notifyConnectionListeners(status, errorMsg = null) {
        this.connectionListeners.forEach(cb => cb(status, errorMsg));
    }

    getDatabase() {
        return this.database;
    }
}

// Global Singleton Instance
window.firebaseManager = new FirebaseManager();
