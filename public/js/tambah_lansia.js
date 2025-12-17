// =========================================================
// FILE: js/tambah_lansia.js 
// Tujuan: Menangani formulir tambah lansia baru, integrasi peta Leaflet untuk koordinat, dan penyimpanan ke Firestore.
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    if (typeof window.db === 'undefined' || typeof L === 'undefined') {
        console.error("ERROR: Firestore (db) atau Leaflet (L) tidak terdefinisi.");
        alert("Error: Firebase atau Leaflet tidak terload. Periksa koneksi internet.");
        return;
    }

    const db = window.db;
    const FieldValue = firebase.firestore.FieldValue;

    const formTambahLansia = document.getElementById('formTambahLansia');
    const displayLat = document.getElementById('displayLat');
    const displayLng = document.getElementById('displayLng');
    const inputLat = document.getElementById('latitude');
    const inputLng = document.getElementById('longitude');

    // Koordinat Default (Ganti dengan koordinat pusat wilayah kerja Anda)
    const initialLat = -6.2000;
    const initialLng = 106.8167;
    const initialZoom = 13;

    let map;
    let marker;

    // Custom Icon untuk Marker
    const redIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    // --- 1. INISIALISASI PETA LEAFLET ---
    function initMap() {
        try {
            map = L.map('pickMap').setView([initialLat, initialLng], initialZoom);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                maxZoom: 19
            }).addTo(map);

            // Event listener saat peta diklik
            map.on('click', function(e) {
                addOrUpdateMarker(e.latlng.lat, e.latlng.lng);
            });

            // Paksa map untuk menyesuaikan ukurannya
            setTimeout(() => { 
                map.invalidateSize(); 
                console.log("Peta berhasil diinisialisasi.");
            }, 300);

        } catch (error) {
            console.error("Error inisialisasi peta:", error);
            alert("Gagal memuat peta. Periksa koneksi internet.");
        }
    }

    // Fungsi untuk menambah atau update marker
    function addOrUpdateMarker(lat, lng) {
        const latFixed = parseFloat(lat).toFixed(6);
        const lngFixed = parseFloat(lng).toFixed(6);

        // Hapus marker lama jika ada
        if (marker) {
            map.removeLayer(marker);
        }

        // Tambah marker baru dengan opsi draggable
        marker = L.marker([latFixed, lngFixed], { 
            icon: redIcon,
            draggable: true // Marker bisa di-drag
        }).addTo(map);

        // Tambahkan popup
        marker.bindPopup(`<b>Lokasi Dipilih</b><br>Lat: ${latFixed}<br>Lng: ${lngFixed}`).openPopup();

        // Event saat marker di-drag
        marker.on('dragend', function(e) {
            const newLat = e.target.getLatLng().lat.toFixed(6);
            const newLng = e.target.getLatLng().lng.toFixed(6);
            updateCoordinates(newLat, newLng);
            marker.setPopupContent(`<b>Lokasi Dipilih</b><br>Lat: ${newLat}<br>Lng: ${newLng}`).openPopup();
        });

        // Update koordinat
        updateCoordinates(latFixed, lngFixed);
    }

    // Fungsi untuk update tampilan koordinat
    function updateCoordinates(lat, lng) {
        displayLat.textContent = lat;
        displayLng.textContent = lng;
        inputLat.value = lat;
        inputLng.value = lng;
    }

    // Panggil inisialisasi peta
    initMap();

    // --- 2. SUBMIT FORM KE FIRESTORE ---
    formTambahLansia.addEventListener('submit', async function(e) {
        e.preventDefault();

        const nama = document.getElementById('nama').value.trim();
        const nik = document.getElementById('nik').value.trim();
        const umur = parseInt(document.getElementById('umur').value);
        const jenisKelamin = document.getElementById('jenisKelamin').value;
        const alamat = document.getElementById('alamat').value.trim();
        const status = document.getElementById('status').value;
        const latitude = inputLat.value;
        const longitude = inputLng.value;

        // Validasi koordinat
        if (!latitude || !longitude) {
            alert('⚠️ Mohon klik pada peta untuk memilih lokasi rumah lansia.');
            return;
        }

        // Validasi NIK
        if (nik.length !== 16 || !/^\d+$/.test(nik)) {
            alert('⚠️ NIK harus terdiri dari 16 digit angka.');
            return;
        }

        // Validasi umur
        if (umur < 60) {
            alert('⚠️ Umur lansia minimal 60 tahun.');
            return;
        }

        // Konfirmasi sebelum simpan
        const konfirmasi = confirm(`Apakah data berikut sudah benar?\n\nNama: ${nama}\nNIK: ${nik}\nUmur: ${umur} tahun\nAlamat: ${alamat}\nLokasi: ${latitude}, ${longitude}`);
        
        if (!konfirmasi) {
            return;
        }

        // Disable tombol submit untuk mencegah double click
        const submitBtn = e.target.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';

        const newLansia = {
            nama: nama,
            nik: nik,
            umur: umur,
            jenisKelamin: jenisKelamin,
            alamat: alamat,
            status: status,
            koordinat: {
                lat: latitude,
                lng: longitude
            },
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp()
        };

        try {
            // Cek apakah NIK sudah terdaftar
            const nikCheck = await db.collection('lansia').where('nik', '==', nik).get();
            
            if (!nikCheck.empty) {
                alert('⚠️ NIK sudah terdaftar dalam sistem!');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Simpan Data Lansia';
                return;
            }

            // Simpan ke koleksi 'lansia' di Firestore
            const docRef = await db.collection('lansia').add(newLansia);

            alert(`✅ Data Lansia "${nama}" berhasil didaftarkan!\n\nID: ${docRef.id}`);
            
            // Reset form
            formTambahLansia.reset();
            
            // Reset marker dan koordinat
            if (marker) {
                map.removeLayer(marker);
                marker = null;
            }
            displayLat.textContent = '-';
            displayLng.textContent = '-';
            inputLat.value = '';
            inputLng.value = '';

            // Redirect ke halaman data lansia setelah 2 detik
            setTimeout(() => {
                window.location.href = 'data_lansia.html';
            }, 2000);

        } catch (error) {
            console.error("Error menambahkan data lansia ke Firestore:", error);
            alert(`❌ Gagal menyimpan data.\n\nError: ${error.message}`);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Simpan Data Lansia';
        }
    });

    // --- 3. FITUR TAMBAHAN: Deteksi Lokasi User (Opsional) ---
    // Uncomment kode di bawah jika ingin menambahkan tombol "Gunakan Lokasi Saya"
    
    /*
    const btnMyLocation = document.createElement('button');
    btnMyLocation.type = 'button';
    btnMyLocation.textContent = '📍 Gunakan Lokasi Saya';
    btnMyLocation.style.marginTop = '10px';
    btnMyLocation.addEventListener('click', function() {
        if (navigator.geolocation) {
            btnMyLocation.textContent = 'Mengambil lokasi...';
            btnMyLocation.disabled = true;
            
            navigator.geolocation.getCurrentPosition(
                function(position) {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    map.setView([lat, lng], 16);
                    addOrUpdateMarker(lat, lng);
                    
                    btnMyLocation.textContent = '📍 Gunakan Lokasi Saya';
                    btnMyLocation.disabled = false;
                },
                function(error) {
                    alert('Gagal mendapatkan lokasi: ' + error.message);
                    btnMyLocation.textContent = '📍 Gunakan Lokasi Saya';
                    btnMyLocation.disabled = false;
                }
            );
        } else {
            alert('Browser Anda tidak mendukung geolokasi.');
        }
    });
    document.querySelector('.map-section').appendChild(btnMyLocation);
    */

    console.log("✅ Form Tambah Lansia dan Peta berhasil dimuat.");
});