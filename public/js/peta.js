// =========================================================
// FILE: js/peta.js (IMPROVED VERSION)
// Tujuan: Menginisialisasi peta Leaflet dan memuat data lansia dari Firestore.
// Update: Disesuaikan dengan style baru + marker clustering + color coding
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Validasi dependency
    if (typeof L === 'undefined') {
        console.error("LEAFLET ERROR: Library Leaflet tidak ditemukan.");
        alert("Error: Library peta tidak dimuat. Refresh halaman.");
        return;
    }
    if (typeof window.db === 'undefined') {
        console.error("FIREBASE ERROR: Firestore (db) tidak terdefinisi.");
        alert("Error: Koneksi Firebase gagal. Cek konfigurasi.");
        return;
    }

    console.log('🗺️ Inisialisasi peta...');

    const db = window.db;

    // Referensi DOM
    const totalMarkersEl = document.getElementById('totalMarkers');
    const totalLansiaEl = document.getElementById('totalLansia');
    const totalRistiEl = document.getElementById('totalRisti');
    const loadingIndicator = document.getElementById('loadingIndicator');

    // Koordinat default - Puskesmas Semudun (sesuaikan dengan lokasi Anda)
    // Contoh koordinat Jakarta, ganti dengan koordinat wilayah kerja Anda
    const defaultLat = -6.2000;
    const defaultLng = 106.8167;
    const defaultZoom = 13;

    // 1. INISIALISASI PETA
    const map = L.map('map', {
        center: [defaultLat, defaultLng],
        zoom: defaultZoom,
        zoomControl: true,
        scrollWheelZoom: true,
        dragging: true
    });

    // Tambahkan Layer Peta (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(map);

    // Tambahkan kontrol zoom di kanan bawah
    map.zoomControl.setPosition('bottomright');

    // Inisialisasi Marker Cluster Group
    const markers = L.markerClusterGroup({
        chunkedLoading: true,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        maxClusterRadius: 50
    });

    // 2. FUNGSI: Dapatkan Icon Berdasarkan Status
    function getMarkerIcon(status) {
        const statusLower = (status || 'normal').toLowerCase();
        
        let color = 'green'; // Default: Normal
        
        if (statusLower.includes('diabetes') || statusLower.includes('risiko tinggi') || statusLower.includes('risti')) {
            color = 'red'; // Diabetes / Risiko Tinggi
        } else if (statusLower.includes('hipertensi') || statusLower.includes('darah tinggi')) {
            color = 'orange'; // Hipertensi
        } else if (statusLower.includes('kolesterol') || statusLower.includes('obesitas') || statusLower.includes('keterbatasan')) {
            color = 'blue'; // Kondisi Lainnya
        }

        return L.icon({
            iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
    }

    // 3. FUNGSI: Buat HTML Popup
    function createPopupContent(data, docId) {
        const status = data.status || 'Normal';
        const statusClass = getStatusClass(status);
        
        return `
            <div class="marker-popup">
                <div class="popup-header">
                    <i class="fas fa-user-circle"></i>
                    <strong>${data.nama || 'N/A'}</strong>
                </div>
                <div class="popup-content">
                    <div class="popup-item">
                        <i class="fas fa-id-card"></i>
                        <span><strong>NIK:</strong> ${data.nik || 'N/A'}</span>
                    </div>
                    <div class="popup-item">
                        <i class="fas fa-calendar"></i>
                        <span><strong>Umur:</strong> ${data.umur || 'N/A'} Tahun</span>
                    </div>
                    <div class="popup-item">
                        <i class="fas ${data.jenisKelamin === 'Laki-laki' ? 'fa-mars' : 'fa-venus'}"></i>
                        <span><strong>Jenis Kelamin:</strong> ${data.jenisKelamin || 'N/A'}</span>
                    </div>
                    <div class="popup-item">
                        <i class="fas fa-home"></i>
                        <span><strong>Alamat:</strong> ${data.alamat || 'N/A'}</span>
                    </div>
                    <div class="popup-item">
                        <i class="fas fa-heartbeat"></i>
                        <span><strong>Status:</strong> <span class="${statusClass}">${status}</span></span>
                    </div>
                    ${data.koordinat ? `
                    <div class="popup-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span><strong>Koordinat:</strong> ${parseFloat(data.koordinat.lat).toFixed(6)}, ${parseFloat(data.koordinat.lng).toFixed(6)}</span>
                    </div>
                    ` : ''}
                </div>
                <div class="popup-actions">
                    <a href="riwayat_pemeriksaan.html?id=${docId}" class="popup-btn" target="_blank">
                        <i class="fas fa-file-medical"></i> Lihat Riwayat Medis
                    </a>
                </div>
            </div>
        `;
    }

    // 4. FUNGSI: Get Status Class untuk styling
    function getStatusClass(status) {
        const statusLower = (status || '').toLowerCase();
        
        if (statusLower.includes('diabetes') || statusLower.includes('risiko tinggi')) {
            return 'status-danger';
        } else if (statusLower.includes('hipertensi')) {
            return 'status-warning';
        } else if (statusLower.includes('kolesterol') || statusLower.includes('obesitas')) {
            return 'status-info';
        }
        return 'status-normal';
    }

    // 5. FUNGSI: Muat Data Lansia dari Firestore
    async function loadLansiaMarkers() {
        // Tampilkan loading
        if (loadingIndicator) loadingIndicator.style.display = 'flex';
        if (totalMarkersEl) totalMarkersEl.textContent = '...';
        if (totalLansiaEl) totalLansiaEl.textContent = '...';
        if (totalRistiEl) totalRistiEl.textContent = '...';

        let bounds = [];
        let markerCount = 0;
        let lansiaCount = 0;
        let ristiCount = 0;
        
        try {
            console.log('📡 Mengambil data lansia dari Firestore...');
            const lansiaSnapshot = await db.collection('lansia').get();

            if (lansiaSnapshot.empty) {
                console.log("⚠️ Tidak ada data lansia ditemukan.");
                if (loadingIndicator) loadingIndicator.style.display = 'none';
                showNoDataMessage();
                return;
            }

            lansiaCount = lansiaSnapshot.size;

            lansiaSnapshot.forEach(doc => {
                const data = doc.data();
                const coord = data.koordinat;
                
                // Hitung risiko tinggi
                const status = (data.status || '').toLowerCase();
                if (status.includes('risiko tinggi') || status.includes('risti') || 
                    status.includes('diabetes') || status.includes('hipertensi')) {
                    ristiCount++;
                }
                
                // Validasi koordinat
                if (coord && coord.lat && coord.lng) {
                    const lat = parseFloat(coord.lat);
                    const lng = parseFloat(coord.lng);

                    if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
                        
                        // Buat marker dengan icon sesuai status
                        const icon = getMarkerIcon(data.status);
                        const marker = L.marker([lat, lng], { icon: icon });
                        
                        // Bind popup dengan konten custom
                        marker.bindPopup(createPopupContent(data, doc.id), {
                            maxWidth: 300,
                            className: 'custom-popup'
                        });

                        // Tambahkan ke cluster group
                        markers.addLayer(marker);
                        bounds.push([lat, lng]);
                        markerCount++;
                    }
                } else {
                    console.warn(`⚠️ Lansia "${data.nama}" tidak memiliki koordinat valid.`);
                }
            });
            
            // Tambahkan marker cluster ke peta
            map.addLayer(markers);
            
            // Update info panel
            if (totalMarkersEl) totalMarkersEl.textContent = markerCount;
            if (totalLansiaEl) totalLansiaEl.textContent = lansiaCount;
            if (totalRistiEl) totalRistiEl.textContent = ristiCount;
            if (loadingIndicator) loadingIndicator.style.display = 'none';

            // Atur batas peta jika ada marker
            if (bounds.length > 0) {
                const group = new L.featureGroup(bounds.map(b => L.marker(b)));
                map.fitBounds(group.getBounds(), { 
                    padding: [50, 50],
                    maxZoom: 15 
                });
                console.log(`✅ Berhasil memuat ${markerCount} marker dari ${lansiaCount} lansia`);
            } else {
                console.warn('⚠️ Tidak ada marker valid untuk ditampilkan.');
                showNoDataMessage();
            }

        } catch (error) {
            console.error("❌ Error memuat marker lansia dari Firestore:", error);
            if (loadingIndicator) loadingIndicator.style.display = 'none';
            showErrorMessage(error.message);
        }
    }

    // 6. FUNGSI: Tampilkan Pesan Jika Tidak Ada Data
    function showNoDataMessage() {
        if (totalMarkersEl) totalMarkersEl.textContent = '0';
        if (totalLansiaEl) totalLansiaEl.textContent = '0';
        if (totalRistiEl) totalRistiEl.textContent = '0';
        
        // Tambahkan popup info di tengah peta
        const popup = L.popup()
            .setLatLng([defaultLat, defaultLng])
            .setContent(`
                <div style="text-align: center; padding: 15px;">
                    <i class="fas fa-info-circle" style="font-size: 48px; color: #36b9cc; margin-bottom: 10px;"></i>
                    <h3>Tidak Ada Data Koordinat</h3>
                    <p>Belum ada lansia dengan koordinat yang valid di database.</p>
                    <small>Tambahkan koordinat saat input data lansia baru.</small>
                </div>
            `)
            .openOn(map);
    }

    // 7. FUNGSI: Tampilkan Error Message
    function showErrorMessage(message) {
        if (totalMarkersEl) totalMarkersEl.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
        if (totalLansiaEl) totalLansiaEl.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
        if (totalRistiEl) totalRistiEl.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
        
        alert(`Gagal memuat data peta!\n\nError: ${message}\n\nCek koneksi Firebase atau refresh halaman.`);
    }

    // 8. JALANKAN FUNGSI LOAD MARKERS
    loadLansiaMarkers();

    // 9. REAL-TIME LISTENER (Opsional - auto update ketika data berubah)
    db.collection('lansia').onSnapshot(() => {
        console.log('🔄 Data lansia berubah, memuat ulang peta...');
        
        // Hapus semua marker lama
        markers.clearLayers();
        
        // Reload markers
        loadLansiaMarkers();
    }, error => {
        console.error('❌ Error realtime listener:', error);
    });
});

// =========================================================
// INJECT CSS untuk Popup Styling
// =========================================================
const style = document.createElement('style');
style.textContent = `
    /* Map Info Panel */
    .map-info-panel {
        display: flex;
        gap: 15px;
        margin-bottom: 20px;
        flex-wrap: wrap;
    }
    
    .info-item {
        background: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        display: flex;
        align-items: center;
        gap: 12px;
        flex: 1;
        min-width: 200px;
    }
    
    .info-item i {
        font-size: 24px;
        color: #009879;
    }
    
    .info-item span {
        font-size: 14px;
        color: #666;
    }
    
    .info-item strong {
        font-size: 20px;
        color: #1e2a38;
        display: block;
    }
    
    /* Map Legend */
    .map-legend {
        background: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        margin-bottom: 20px;
    }
    
    .map-legend h3 {
        margin: 0 0 12px 0;
        font-size: 14px;
        color: #1e2a38;
        display: flex;
        align-items: center;
        gap: 8px;
    }
    
    .legend-item {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 8px;
        font-size: 13px;
    }
    
    .legend-item i {
        font-size: 18px;
    }
    
    /* Custom Popup Styling */
    .marker-popup {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        min-width: 250px;
    }
    
    .popup-header {
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        color: white;
        padding: 12px 15px;
        margin: -10px -10px 12px -10px;
        border-radius: 8px 8px 0 0;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .popup-header i {
        font-size: 20px;
    }
    
    .popup-content {
        padding: 0 5px;
    }
    
    .popup-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 10px;
        font-size: 13px;
        line-height: 1.4;
    }
    
    .popup-item i {
        color: #009879;
        font-size: 14px;
        margin-top: 2px;
        min-width: 16px;
    }
    
    .popup-item span {
        flex: 1;
    }
    
    .popup-item .status-normal {
        color: #1cc88a;
        font-weight: 600;
    }
    
    .popup-item .status-warning {
        color: #f6c23e;
        font-weight: 600;
    }
    
    .popup-item .status-danger {
        color: #e74a3b;
        font-weight: 600;
    }
    
    .popup-item .status-info {
        color: #36b9cc;
        font-weight: 600;
    }
    
    .popup-actions {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid #e0e0e0;
    }
    
    .popup-btn {
        display: inline-block;
        width: 100%;
        padding: 10px;
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        color: white;
        text-decoration: none;
        border-radius: 6px;
        text-align: center;
        font-weight: 600;
        font-size: 13px;
        transition: all 0.3s ease;
    }
    
    .popup-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 152, 121, 0.3);
    }
    
    .popup-btn i {
        margin-right: 6px;
    }
    
    /* Custom Leaflet Popup */
    .leaflet-popup-content-wrapper {
        border-radius: 10px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
    }
    
    .leaflet-popup-content {
        margin: 10px;
    }
    
    /* Responsive */
    @media (max-width: 768px) {
        .map-info-panel {
            flex-direction: column;
        }
        
        .info-item {
            min-width: 100%;
        }
        
        .marker-popup {
            min-width: 200px;
        }
    }
`;
document.head.appendChild(style);