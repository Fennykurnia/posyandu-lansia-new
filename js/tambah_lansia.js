// =========================================================
// FILE: js/tambah_lansia.js
// Tujuan: Mengambil data form dan menyimpannya ke Firestore, 
//         termasuk penanganan Peta dan pencegahan duplikasi NIK.
// Catatan: Membutuhkan objek 'db' dari js/firebase-config.js
// =========================================================

// --- Variabel Global untuk Peta ---
let pickMap;
let currentMarker;

// --- Inisialisasi saat halaman dimuat ---
document.addEventListener('DOMContentLoaded', function() {
    // Memastikan objek db sudah tersedia dari firebase-config.js
    if (typeof db === 'undefined') {
        console.error("FIREBASE ERROR: Objek 'db' (Firestore) tidak terdefinisi. Pastikan js/firebase-config.js dimuat sebelum script ini.");
        return;
    }
    initPickMap();
    setupFormSubmit();
});

// --- Fungsi Inisialisasi Peta untuk Memilih Lokasi ---
function initPickMap() {
    // Koordinat pusat wilayah kerja (default)
    const centerLat = 0.0450;
    const centerLng = 108.9700;
    
    // Inisialisasi peta
    pickMap = L.map('pickMap').setView([centerLat, centerLng], 15);

    // Tambahkan tile layer OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(pickMap);

    // Event klik pada peta untuk menandai lokasi
    pickMap.on('click', function(e) {
        const lat = e.latlng.lat.toFixed(6);
        const lng = e.latlng.lng.toFixed(6);

        // Hapus marker lama jika ada
        if (currentMarker) {
            pickMap.removeLayer(currentMarker);
        }

        // Buat custom icon untuk marker
        const customIcon = L.divIcon({
            className: 'custom-marker',
            html: '<div style="background-color: #dc3545; width: 30px; height: 30px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;"><span style="transform: rotate(45deg); font-size: 18px;">📍</span></div>',
            iconSize: [30, 30],
            iconAnchor: [15, 30]
        });

        // Buat marker baru di lokasi yang diklik
        currentMarker = L.marker([lat, lng], { icon: customIcon })
            .addTo(pickMap)
            .bindPopup(`<b>Lokasi Terpilih</b><br>Lat: ${lat}<br>Lng: ${lng}`)
            .openPopup();

        // Update koordinat di form
        document.getElementById('latitude').value = lat;
        document.getElementById('longitude').value = lng;
        document.getElementById('displayLat').textContent = lat;
        document.getElementById('displayLng').textContent = lng;
    });
}

// --- Setup Form Submit (MIGRASI KE FIRESTORE) ---
function setupFormSubmit() {
    document.getElementById('formTambahLansia').addEventListener('submit', handleFormSubmit);
}

async function handleFormSubmit(e) {
    e.preventDefault();

    // 1. Ambil data dari form
    const dataLansiaBaru = {
        nama: document.getElementById('nama').value.trim(),
        nik: document.getElementById('nik').value.trim(),
        umur: document.getElementById('umur').value,
        jenisKelamin: document.getElementById('jenisKelamin').value,
        alamat: document.getElementById('alamat').value.trim(),
        status: document.getElementById('status').value,
        lat: parseFloat(document.getElementById('latitude').value) || null,
        lng: parseFloat(document.getElementById('longitude').value) || null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp() // Timestamp server
    };
    
    // 2. Validasi NIK (Pencegahan Duplikasi) - MENGGUNAKAN FIRESTORE
    try {
        const nikQuery = await db.collection('lansia').where('nik', '==', dataLansiaBaru.nik).get();

        if (!nikQuery.empty) {
            alert('Gagal! NIK ' + dataLansiaBaru.nik + ' sudah terdaftar di database.');
            return;
        }
    } catch (error) {
        console.error("Error saat cek duplikasi NIK:", error);
        alert('Gagal cek NIK ke database. Coba lagi.');
        return;
    }

    // 3. Validasi koordinat
    if (!dataLansiaBaru.lat || !dataLansiaBaru.lng) {
        if (confirm('⚠️ Lokasi belum dipilih di peta!\n\nData akan disimpan dengan lokasi default (kurang akurat).\nLanjutkan?')) {
            dataLansiaBaru.lat = 0.0450;
            dataLansiaBaru.lng = 108.9700;
        } else {
            return; // Batalkan penyimpanan
        }
    }
    
    // 4. Simpan data ke FIRESTORE
    try {
        await db.collection('lansia').add(dataLansiaBaru);

        alert(`✅ Data lansia ${dataLansiaBaru.nama} berhasil disimpan ke Firebase!\n\nLokasi: ${dataLansiaBaru.lat}, ${dataLansiaBaru.lng}`);
        
        // 5. Redirect ke halaman data lansia
        window.location.href = 'data_lansia.html'; 

    } catch (error) {
        console.error("Error saat menyimpan data ke Firestore:", error);
        alert(`❌ Gagal menyimpan data ke Firebase. Error: ${error.message}`);
    }
}