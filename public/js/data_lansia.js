// =========================================================
// FILE: js/data_lansia.js
// Tujuan: Menampilkan dan menghapus data lansia menggunakan Firestore
// Catatan: Membutuhkan objek 'db' dari js/firebase-config.js
// =========================================================

document.addEventListener('DOMContentLoaded', function() {

    // --- Pengecekan Firebase ---
    if (typeof db === 'undefined') {
        console.error("FIREBASE ERROR: Objek 'db' (Firestore) tidak terdefinisi. Pastikan Firebase SDK dan js/firebase-config.js dimuat sebelum script ini.");
        document.getElementById('dataLansiaTableBody').innerHTML = '<tr><td colspan="7" style="text-align: center; color: red;">Gagal terhubung ke database.</td></tr>';
        return;
    }
    
    // 1. Definisikan data default (tidak digunakan lagi, hanya sebagai catatan)
    // const centerLatDefault = 0.0450; 
    // const centerLngDefault = 108.9700; 

    // 2. Fungsi untuk menampilkan data ke tabel (ASYNC - MENGAMBIL DARI FIRESTORE)
    async function tampilkanDataLansia() {
        const tbody = document.getElementById('dataLansiaTableBody');
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Memuat data dari Firebase...</td></tr>';

        try {
            // Ambil data dari koleksi 'lansia'
            const snapshot = await db.collection('lansia').get();
            const daftarLansia = [];
            
            // Konversi dokumen Firestore menjadi array JavaScript
            snapshot.forEach(doc => {
                // PENTING: ID lansia sekarang adalah ID dokumen Firestore (doc.id)
                daftarLansia.push({ id: doc.id, ...doc.data() });
            });
            
            tbody.innerHTML = ''; // Kosongkan placeholder loading

            if (daftarLansia.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Tidak ada data lansia yang terdaftar di database.</td></tr>';
                return;
            }

            // Render data ke tabel
            daftarLansia.forEach((lansia, index) => {
                const row = tbody.insertRow();
                row.insertCell().textContent = index + 1;
                row.insertCell().textContent = lansia.nama;
                row.insertCell().textContent = lansia.umur || '-'; // Tambahkan fallback jika umur belum ada
                row.insertCell().textContent = lansia.jenisKelamin;
                row.insertCell().textContent = lansia.alamat;
                row.insertCell().textContent = lansia.status || 'Normal';
                
                // Tambahkan Tombol Aksi (Riwayat dan Hapus)
                const aksiCell = row.insertCell();
                
                // Tombol Riwayat 
                const riwayatBtn = document.createElement('button');
                riwayatBtn.textContent = 'Riwayat'; 
                riwayatBtn.className = 'edit-btn'; 
                riwayatBtn.style.marginRight = '5px';
                riwayatBtn.onclick = function() {
                    // Menggunakan ID dokumen Firestore
                    window.location.href = `riwayat_pemeriksaan.html?id=${lansia.id}`;
                };
                
                // Tombol Hapus (Delete)
                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = 'Hapus';
                deleteBtn.className = 'delete-btn';
                deleteBtn.style.backgroundColor = '#c62828';
                deleteBtn.onclick = function() {
                    hapusLansia(lansia.id, lansia.nama);
                };

                aksiCell.appendChild(riwayatBtn);
                aksiCell.appendChild(deleteBtn);
            });

        } catch (error) {
            console.error("Error mengambil data lansia dari Firestore:", error);
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: red;">Gagal memuat data. Cek koneksi Firebase.</td></tr>';
        }
    }

    // 3. Fungsi untuk menghapus data lansia (Delete) (ASYNC - MENGHAPUS DI FIRESTORE)
    async function hapusLansia(id, nama) {
        if (confirm(`Yakin ingin menghapus data lansia atas nama ${nama}? Tindakan ini TIDAK menghapus riwayat pemeriksaan terkait.`)) {
            try {
                // Hapus dokumen di Firestore berdasarkan ID (doc.id)
                await db.collection('lansia').doc(id).delete();
                
                alert(`Data lansia ${nama} berhasil dihapus dari database.`);
                tampilkanDataLansia(); // Muat ulang tabel
            } catch (error) {
                console.error("Error menghapus data lansia di Firestore:", error);
                alert(`Gagal menghapus ${nama}. Error: ${error.message}`);
            }
        }
    }
    
    // Panggil fungsi saat halaman dimuat
    tampilkanDataLansia();

    // Jadikan fungsi hapusLansia tersedia secara global
    window.hapusLansia = hapusLansia;
    // PENTING: Hapus getLansiaData dan saveLansiaData global karena tidak lagi menggunakan Local Storage
});