/**
 * GPS MAP MODULE (LEAFLET.JS)
 * Rat-Control Admin Panel
 */

class DeviceMap {
    constructor(elementId = 'leafletMap') {
        this.elementId = elementId;
        this.map = null;
        this.marker = null;
        this.accuracyCircle = null;
        this.currentCoords = { lat: -6.2088, lng: 106.8456 }; // Default: Jakarta
        this.isInitialized = false;
    }

    init() {
        if (this.isInitialized) return;
        const container = document.getElementById(this.elementId);
        if (!container) return;

        // Initialize Leaflet Map
        this.map = L.map(this.elementId, {
            zoomControl: true,
            attributionControl: true
        }).setView([this.currentCoords.lat, this.currentCoords.lng], 15);

        // OpenStreetMap Layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        // Custom Glowing Pin Marker
        const customIcon = L.divIcon({
            className: 'custom-map-pin',
            html: `
                <div style="
                    width: 28px;
                    height: 28px;
                    background: #6366f1;
                    border: 3px solid #ffffff;
                    border-radius: 50%;
                    box-shadow: 0 0 16px rgba(99, 102, 241, 0.9);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 13px;
                ">
                    <i class="fa-solid fa-mobile-screen"></i>
                </div>
            `,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -14]
        });

        this.marker = L.marker([this.currentCoords.lat, this.currentCoords.lng], { icon: customIcon }).addTo(this.map);
        this.marker.bindPopup('<b>Perangkat Terdeteksi</b><br>Lokasi GPS Live');

        // Accuracy Circle
        this.accuracyCircle = L.circle([this.currentCoords.lat, this.currentCoords.lng], {
            radius: 30,
            color: '#6366f1',
            fillColor: '#818cf8',
            fillOpacity: 0.15,
            weight: 1
        }).addTo(this.map);

        this.isInitialized = true;
    }

    updateLocation(lat, lng, accuracy = 15, deviceName = 'Target Device') {
        if (!lat || !lng) return;
        this.init();

        this.currentCoords = { lat, lng };
        const newLatLng = new L.LatLng(lat, lng);

        // Update Marker position
        if (this.marker) {
            this.marker.setLatLng(newLatLng);
            this.marker.getPopup().setContent(`<b>${deviceName}</b><br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`);
        }

        // Update Accuracy Circle
        if (this.accuracyCircle) {
            this.accuracyCircle.setLatLng(newLatLng);
            this.accuracyCircle.setRadius(accuracy || 15);
        }

        // Smooth Pan to new coordinates
        this.map.panTo(newLatLng, { animate: true, duration: 1.0 });

        // Update DOM elements
        const coordsDisplay = document.getElementById('coordsDisplay');
        const mapAccuracyText = document.getElementById('mapAccuracyText');
        const mapTimestampText = document.getElementById('mapTimestampText');

        if (coordsDisplay) coordsDisplay.innerText = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        if (mapAccuracyText) mapAccuracyText.innerHTML = `<i class="fa-solid fa-bullseye"></i> Akurasi: ±${Math.round(accuracy)}m`;
        if (mapTimestampText) mapTimestampText.innerHTML = `<i class="fa-regular fa-clock"></i> Update: ${new Date().toLocaleTimeString('id-ID')}`;
    }

    centerOnDevice() {
        if (!this.map || !this.currentCoords) return;
        this.map.setView([this.currentCoords.lat, this.currentCoords.lng], 16, { animate: true });
    }

    invalidateSize() {
        if (this.map) {
            setTimeout(() => this.map.invalidateSize(), 200);
        }
    }
}

// Global Map Instance
window.deviceMap = new DeviceMap();
