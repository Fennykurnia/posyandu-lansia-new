// =========================================================
// FILE: js/riwayat.js
// Tujuan: Mengambil ID Lansia dari URL dan menampilkan riwayat pemeriksaan PTM lengkap DARI FIRESTORE.
// Catatan: Membutuhkan objek 'db' dari js/firebase-config.js
// =========================================================

document.addEventListener('DOMContentLoaded', async function() {
    const urlParams = new URLSearchParams(window.location.search);
    const lansiaId = urlParams.get('id'); // ID Lansia (ID Dokumen Firestore)

    const riwayatTableBody = document.getElementById('riwayatTableBody');
    const detailNamaEl = document.getElementById('detailNama');
    const detailNikEl = document.getElementById('detailNik');
    const detailUmurEl = document.getElementById('detailUmur');
    const detailStatusEl = document.getElementById('detailStatus');
    const detailAlamatEl = document.getElementById('detailAlamat');
    const headerSubtitleEl = document.getElementById('headerSubtitle');
    
    // --- Pengecekan Firebase & ID ---
    if (typeof db === 'undefined' || !lansiaId) {
        riwayatTableBody.innerHTML = '<tr><td colspan="17">Error: ID Lansia tidak ditemukan atau gagal terhubung ke database.</td></tr>';
        detailNamaEl.textContent = 'Data Error';
        return;
    }

    // --- 1. Ambil Detail Lansia dari FIRESTORE ---
    try {
        // Ambil dokumen lansia berdasarkan ID Firestore
        const lansiaDoc = await db.collection('lansia').doc(lansiaId).get();
        
        if (lansiaDoc.exists) {
            const lansia = lansiaDoc.data();
            
            detailNamaEl.textContent = lansia.nama;
            detailNikEl.textContent = lansia.nik || '-';
            detailUmurEl.textContent = lansia.umur || '-';
            detailStatusEl.textContent = lansia.status || 'Belum Diperiksa';
            detailAlamatEl.textContent = lansia.alamat || '-';
            headerSubtitleEl.textContent = `Rekam Medis: ${lansia.nama}`;
            
            // Panggil fungsi untuk menampilkan riwayat
            tampilkanRiwayat(lansiaId);
            
        } else {
            detailNamaEl.textContent = 'Tidak Ditemukan';
            riwayatTableBody.innerHTML = '<tr><td colspan="17">Data lansia tidak ditemukan di database utama.</td></tr>';
        }
    } catch (error) {
        console.error("Error mengambil detail Lansia:", error);
        detailNamaEl.textContent = 'Gagal Memuat';
        riwayatTableBody.innerHTML = '<tr><td colspan="17" style="color: red;">Gagal memuat detail lansia dari Firebase.</td></tr>';
    }


    // --- 2. Tampilkan Riwayat Pemeriksaan (MENGAMBIL DARI FIRESTORE) ---
    async function tampilkanRiwayat(id) {
        riwayatTableBody.innerHTML = '<tr><td colspan="17" style="text-align: center;">Memuat riwayat pemeriksaan...</td></tr>';
        
        try {
            // Kueri koleksi 'pemeriksaan' untuk dokumen yang cocok dengan lansiaId
            const snapshot = await db.collection('pemeriksaan')
                .where('lansiaId', '==', id)
                .orderBy('tanggal', 'desc') // Urutkan dari tanggal terbaru
                .get();

            const riwayatLansia = [];
            snapshot.forEach(doc => {
                riwayatLansia.push(doc.data());
            });
            
            riwayatTableBody.innerHTML = ''; // Kosongkan placeholder loading

            if (riwayatLansia.length === 0) {
                riwayatTableBody.innerHTML = '<tr><td colspan="17" style="text-align: center;">Belum ada riwayat pemeriksaan untuk lansia ini.</td></tr>'; 
                return;
            }

            // Render data ke tabel
            riwayatLansia.forEach((data, index) => {
                const row = riwayatTableBody.insertRow();
                
                // 1. No
                row.insertCell().textContent = index + 1;
                
                // 2. Tanggal
                row.insertCell().textContent = data.tanggal || '-';
                
                // 3. Antropometri
                row.insertCell().textContent = data.beratBadan || '-'; // BB
                row.insertCell().textContent = data.tinggiBadan || '-'; // TB
                row.insertCell().textContent = data.lingkarPerut || '-'; // LP
                
                // 4. Tekanan Darah (Sistolik/Diastolik)
                row.insertCell().textContent = data.tekananDarahSistolik || '-'; 
                row.insertCell().textContent = data.tekananDarahDiastolik || '-'; 
                
                // 5. Kadar Lipid dan Asam Urat
                row.insertCell().textContent = data.kolesterolTotal || '-'; // Kol. Total 
                row.insertCell().textContent = data.hdl || '-'; // HDL
                row.insertCell().textContent = data.ldl || '-'; // LDL
                row.insertCell().textContent = data.asamUrat || '-'; // Asam Urat 

                // 6. Kadar Gula Darah
                row.insertCell().textContent = data.gulaDarahSewaktu || '-'; // GD Sewaktu 
                row.insertCell().textContent = data.gulaDarah2JPP || '-'; // GD 2JPP 
                row.insertCell().textContent = data.hba1c || '-'; // HbA1c 

                // 7. Faktor Risiko (Gaya Hidup)
                row.insertCell().textContent = data.aktivitasFisik || '-'; // Aktivitas Fisik 
                row.insertCell().textContent = data.konsumsiAlkohol || '-'; // Alkohol 

                // 8. Status & Catatan
                row.insertCell().textContent = data.statusSaatIni || '-'; // Status Saat Itu
                row.insertCell().textContent = data.catatan || '-'; // Catatan
                
            });

        } catch (error) {
            console.error("Error menampilkan riwayat pemeriksaan:", error);
            riwayatTableBody.innerHTML = '<tr><td colspan="17" style="color: red;">Gagal memuat riwayat dari Firebase.</td></tr>';
        }
    }
});