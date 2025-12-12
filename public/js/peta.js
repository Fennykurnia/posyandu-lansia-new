// =========================================================
// FILE: js/peta.js
// Tujuan: Menampilkan peta interaktif Leaflet, menggunakan koordinat dari FIRESTORE.
// Catatan: Membutuhkan objek 'db' dari js/firebase-config.js
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    
    // --- Pengecekan Firebase ---
    if (typeof db === 'undefined') {
        console.error("FIREBASE ERROR: Objek 'db' (Firestore) tidak terdefinisi.");
        // Lakukan inisialisasi peta dasar tanpa marker jika gagal terhubung
        initMapBase(); 
        return;
    }
    
    // --- 1. KOORDINAT PUSAT WILAYAH KERJA (Fallback) ---
    const centerLatDefault = 0.0450; 
    const centerLngDefault = 108.9700; 
    
    let map;

    // 2. Inisialisasi Peta Leaflet (dasar)
    function initMapBase() {
        map = L.map('map').setView([centerLatDefault, centerLngDefault], 15);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
    }
    
    // 3. DEFINISI CUSTOM ICON BERWARNA BERDASARKAN STATUS
    const MarkerIcon = L.Icon.extend({
        options: {
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34]
        }
    });

    const normalIcon = new MarkerIcon({iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png'});
    const hipertensiIcon = new MarkerIcon({iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png'});
    const diabetesIcon = new MarkerIcon({iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png'});
    const defaultIcon = new MarkerIcon({iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png'});

    function getStatusIcon(status) {
        if (!status) return defaultIcon;
        const s = status.toLowerCase();
        if (s.includes('normal')) return normalIcon;
        if (s.includes('hipertensi')) return hipertensiIcon;
        if (s.includes('diabetes')) return diabetesIcon;
        return defaultIcon;
    }
    
    function getStatusColor(status) {
        if (!status) return '#666';
        const s = status.toLowerCase();
        if (s.includes('normal')) return 'green';
        if (s.includes('hipertensi')) return 'red';
        if (s.includes('diabetes')) return 'purple';
        return '#666';
    }


    // 4. FUNGSI UTAMA: MENGAMBIL DATA DARI FIRESTORE DAN MENAMBAHKAN MARKER
    async function loadLansiaMarkers() {
        initMapBase(); // Inisialisasi peta
        
        try {
            const snapshot = await db.collection('lansia').get();
            const daftarLansia = [];
            snapshot.forEach(doc => {
                daftarLansia.push(doc.data());
            });

            if (daftarLansia.length === 0) {
                 L.marker([centerLatDefault, centerLngDefault])
                    .addTo(map)
                    .bindPopup("Pusat Wilayah Kerja. Tidak ada lansia terdaftar di database.")
                    .openPopup();
                return;
            }

            let bounds = []; 

            daftarLansia.forEach(lansia => {
                let lat, lng;
                let isAccurate = true;
                
                // >>> PERIKSA KOORDINAT DARI FIRESTORE <<<
                if (lansia.lat && lansia.lng && lansia.lat !== 0 && lansia.lng !== 0) {
                    lat = lansia.lat;
                    lng = lansia.lng;
                    
                } else {
                    // FALLBACK: Gunakan koordinat pusat default dengan randomisasi kecil
                    isAccurate = false;
                    const SPREAD_FACTOR = 0.0005; 
                    const idHash = lansia.nik ? lansia.nik.substring(0, 4) : 1000;
                    
                    // Simple random spread based on NIK or a fixed value
                    lat = centerLatDefault + (parseInt(idHash) / 10000) * (idHash % 2 === 0 ? 1 : -1) * SPREAD_FACTOR; 
                    lng = centerLngDefault + (parseInt(idHash) / 50000) * (idHash % 3 === 0 ? 1 : -1) * SPREAD_FACTOR;
                }
                
                // Konten Pop-up
                const statusLansia = lansia.status || 'Normal';
                const accuracyWarning = isAccurate 
                    ? '<hr><small style="color: green;">✓ Lokasi dipilih di peta (akurat)</small>' 
                    : '<hr><small style="color: orange;">⚠ Lokasi disimulasikan (koordinat tidak tersedia)</small>';
                
                const popupContent = `
                    <b>${lansia.nama}</b> (Usia: ${lansia.umur || '-'} th)<br>
                    <b>NIK:</b> ${lansia.nik || '-'}<br>
                    <b>Alamat:</b> ${lansia.alamat || '-'}<br>
                    <b>Status:</b> <span style="font-weight: bold; color: ${getStatusColor(statusLansia)};">${statusLansia}</span>
                    ${accuracyWarning}
                `;

                const icon = getStatusIcon(statusLansia);

                // Tambahkan marker ke peta
                L.marker([lat, lng], {icon: icon})
                    .addTo(map)
                    .bindPopup(popupContent);
                    
                bounds.push([lat, lng]);
            });
            
            // Sesuaikan tampilan peta agar mencakup semua marker
            if (bounds.length > 0) {
                map.fitBounds(bounds, {padding: [50, 50]}); 
            }
            
        } catch (error) {
            console.error("Error memuat marker lansia dari Firebase:", error);
             L.marker([centerLatDefault, centerLngDefault])
                .addTo(map)
                .bindPopup("Gagal memuat data marker dari Firebase.")
                .openPopup();
        }
    }

    // Jalankan fungsi utama
    loadLansiaMarkers();
});