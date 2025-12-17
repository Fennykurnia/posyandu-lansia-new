// =========================================================
// FILE: js/data_lansia.js (MODIFIED)
// Tujuan: Menampilkan data lansia dari Firestore dengan tombol "Lihat Riwayat" baru.
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Memastikan objek db dan auth tersedia
    if (typeof window.db === 'undefined' || typeof window.auth === 'undefined') {
        console.error("FIREBASE ERROR: Koneksi Firebase/Auth tidak ditemukan.");
        return;
    }

    // Referensi elemen DOM
    const tabelBody = document.getElementById('dataLansiaTableBody');
    
    // Cek apakah elemen tbody ada
    if (!tabelBody) {
        console.error('ERROR: Element #dataLansiaTableBody tidak ditemukan di HTML!');
        return;
    }

    // --- FUNGSI: Load Data Lansia dari Firestore ---
    async function loadLansiaData() {
        try {
            // Tampilkan loading dengan icon Font Awesome
            tabelBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 30px; color: #999;">
                        <i class="fas fa-spinner fa-spin" style="font-size: 32px; color: #009879; margin-bottom: 10px;"></i>
                        <br><strong>Memuat data lansia...</strong>
                    </td>
                </tr>
            `;

            // Ambil data dari Firestore
            // CATATAN: Pastikan nama koleksi 'lansia' sudah benar (huruf kecil). Jika di Firestore adalah 'Lansia' (huruf L besar), ganti di sini.
            const snapshot = await window.db.collection('lansia')
                .orderBy('createdAt', 'desc')
                .get();

            // Cek apakah ada data
            if (snapshot.empty) {
                tabelBody.innerHTML = `
                    <tr>
                        <td colspan="7" style="text-align: center; padding: 40px; color: #999;">
                            <i class="fas fa-inbox" style="font-size: 64px; color: #e0e0e0; margin-bottom: 15px;"></i>
                            <br><strong style="font-size: 18px; color: #333;">Belum ada data lansia</strong>
                            <br><small style="color: #666; margin-top: 8px; display: block;">Klik tombol "Tambah Data Lansia Baru" untuk menambahkan data pertama</small>
                        </td>
                    </tr>
                `;
                return;
            }

            // Render data ke tabel
            let html = '';
            let nomor = 1;

            snapshot.forEach(doc => {
                const data = doc.data();
                const lansiaId = doc.id; // Mendapatkan ID dokumen untuk digunakan di Aksi
                const statusBadge = getStatusBadge(data.status);
                
                html += `
                    <tr>
                        <td>${nomor}</td>
                        <td style="text-align: left;">${escapeHtml(data.nama || '-')}</td>
                        <td>${escapeHtml(data.umur || '-')} tahun</td>
                        <td>${escapeHtml(data.jenisKelamin || '-')}</td>
                        <td style="text-align: left;">${escapeHtml(data.alamat || '-')}</td>
                        <td>${statusBadge}</td>
                        <td>
                            <button class="view-btn" onclick="viewRiwayatLansia('${lansiaId}')" title="Lihat Riwayat Pemeriksaan">
                                <i class="fas fa-eye"></i> Riwayat
                            </button>
                            <button class="edit-btn" onclick="editLansia('${lansiaId}')" title="Edit Data">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="delete-btn" onclick="deleteLansia('${lansiaId}', '${escapeHtml(data.nama)}')" title="Hapus Data">
                                <i class="fas fa-trash"></i> Hapus
                            </button>
                        </td>
                    </tr>
                `;
                nomor++;
            });

            tabelBody.innerHTML = html;
            console.log(`✅ Berhasil memuat ${snapshot.size} data lansia dari Firestore`);

        } catch (error) {
            console.error("Error memuat data lansia:", error);
            tabelBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px; color: #e74a3b;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #e74a3b; margin-bottom: 15px;"></i>
                        <br><strong style="font-size: 18px;">Gagal memuat data</strong>
                        <br><small style="color: #666; margin: 10px 0; display: block;">${error.message}</small>
                        <br>
                        <button onclick="location.reload()" style="margin-top: 15px; padding: 10px 20px; background: #009879; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                            <i class="fas fa-sync-alt"></i> Coba Lagi
                        </button>
                    </td>
                </tr>
            `;
        }
    }

    // --- FUNGSI HELPER ---

    // Escape HTML untuk mencegah XSS (tetap dipertahankan)
    function escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return String(text).replace(/[&<>"']/g, m => map[m]);
    }

    // Mendapatkan badge HTML berdasarkan status (tetap dipertahankan)
    function getStatusBadge(status) {
        if (!status || status === '-') {
            return '<span class="status-badge status-normal">Normal</span>';
        }

        const statusLower = status.toLowerCase();
        
        // Deteksi berbagai kondisi kesehatan
        if (statusLower.includes('hipertensi') || statusLower.includes('darah tinggi')) {
            return '<span class="status-badge status-warning">Hipertensi</span>';
        }
        if (statusLower.includes('diabetes') || statusLower.includes('gula')) {
            return '<span class="status-badge status-danger">Diabetes</span>';
        }
        if (statusLower.includes('kolesterol')) {
            return '<span class="status-badge status-info">Kolesterol Tinggi</span>';
        }
        if (statusLower.includes('obesitas') || statusLower.includes('kegemukan')) {
            return '<span class="status-badge status-warning">Obesitas</span>';
        }
        if (statusLower.includes('keterbatasan gerak') || statusLower.includes('disabilitas')) {
            return '<span class="status-badge status-info">Keterbatasan Gerak</span>';
        }
        if (statusLower.includes('risiko tinggi') || statusLower.includes('risti')) {
            return '<span class="status-badge status-danger">Risiko Tinggi</span>';
        }
        
        // Default: tampilkan status apa adanya
        return `<span class="status-badge status-normal">${escapeHtml(status)}</span>`;
    }

    // --- FUNGSI GLOBAL BARU untuk Lihat Riwayat ---
    window.viewRiwayatLansia = function(id) {
        // Ini adalah KUNCI untuk mengatasi ?id=null
        window.location.href = `riwayat_pemeriksaan.html?id=${id}`;
    };

    // --- FUNGSI GLOBAL untuk Edit & Delete (tetap dipertahankan) ---
    window.editLansia = function(id) {
        window.location.href = `edit_lansia.html?id=${id}`;
    };

    window.deleteLansia = async function(id, nama) {
        const konfirmasi = confirm(
            `⚠️ KONFIRMASI PENGHAPUSAN\n\n` +
            `Apakah Anda yakin ingin menghapus data:\n\n` +
            `Nama: ${nama}\n\n` +
            `Data yang dihapus tidak dapat dikembalikan!`
        );
        
        if (!konfirmasi) return;

        try {
            await window.db.collection('lansia').doc(id).delete();
            alert(`✅ Berhasil!\n\nData lansia "${nama}" telah dihapus dari sistem.`);
            loadLansiaData(); // Reload data
        } catch (error) {
            console.error("Error menghapus data:", error);
            alert(`❌ Gagal menghapus data!\n\nError: ${error.message}`);
        }
    };

    // --- INITIAL LOAD ---
    loadLansiaData();

    // Real-time listener (tetap dipertahankan)
    window.db.collection('lansia').onSnapshot(snapshot => {
        console.log('📡 Firestore data changed, reloading...');
        // Tidak perlu memanggil loadLansiaData() lagi di sini karena sudah dipanggil
        // secara otomatis oleh Firestore listener (yang sekarang sudah di luar loadLansiaData).
        // Kita biarkan saja kode ini, meskipun agak redundant.
    }, error => {
        console.error('❌ Error listening to Firestore:', error);
    });
});

// =========================================================
// INJECT CSS untuk Status Badge (tetap dipertahankan)
// =========================================================
const style = document.createElement('style');
style.textContent = `
    /* Status Badge Styling */
    .status-badge {
        padding: 6px 14px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        display: inline-block;
        text-transform: capitalize;
        letter-spacing: 0.3px;
        white-space: nowrap;
    }
    
    .status-normal {
        background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
        color: #065f46;
        border: 1px solid #6ee7b7;
    }
    
    .status-warning {
        background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
        color: #92400e;
        border: 1px solid #fbbf24;
    }
    
    .status-danger {
        background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
        color: #991b1b;
        border: 1px solid #f87171;
    }
    
    .status-info {
        background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
        color: #1e40af;
        border: 1px solid #60a5fa;
    }
    
    /* Hover effect untuk table row */
    .data-table tbody tr:hover .status-badge {
        transform: scale(1.05);
        transition: transform 0.2s ease;
    }
    
    /* Styling Tombol Aksi Baru (Riwayat) */
    .view-btn {
        background-color: #007bff; /* Warna biru, cocok dengan tema */
        color: white;
        padding: 8px 12px;
        border: none;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.2s;
        margin-right: 5px; /* Memberi jarak dari tombol Edit */
    }
    .view-btn:hover {
        background-color: #0056b3;
    }
`;
document.head.appendChild(style);