// =========================================================
// FILE: js/riwayat.js (UPDATED VERSION)
// Tujuan: Mengambil detail lansia dan semua riwayat pemeriksaan terkait dari Firestore
// Update: Removed "Tambah Pemeriksaan Baru" button from empty state
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    if (typeof window.db === 'undefined') {
        console.error("FIREBASE ERROR: Firestore (db) tidak terdefinisi.");
        showFirebaseError();
        return;
    }

    const db = window.db;
    const riwayatTableBody = document.getElementById('riwayatTableBody');
    const params = new URLSearchParams(window.location.search);
    const lansiaId = params.get('id');

    console.log('🔍 Loading riwayat for lansiaId:', lansiaId);

    // 1. VALIDASI ID LANSIA
    if (!lansiaId || lansiaId === 'null' || lansiaId === 'undefined') {
        console.error('❌ ID Lansia tidak valid:', lansiaId);
        showErrorState('ID Lansia tidak ditemukan di URL');
        return;
    }

    // --- UTILITY FUNCTIONS ---
    
    function formatDate(isoDateString) {
        if (!isoDateString) return '-';
        
        // Support multiple formats
        try {
            // Jika format YYYY-MM-DD
            if (isoDateString.includes('-')) {
                const [year, month, day] = isoDateString.split('-');
                return `${day}/${month}/${year}`;
            }
            
            // Jika Firestore Timestamp
            if (isoDateString.toDate) {
                const date = isoDateString.toDate();
                const day = String(date.getDate()).padStart(2, '0');
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const year = date.getFullYear();
                return `${day}/${month}/${year}`;
            }
            
            return isoDateString;
        } catch (error) {
            console.error('Error formatting date:', error);
            return '-';
        }
    }

    function getStatusClass(status) {
        if (!status) return 'status-normal';
        
        const statusLower = status.toLowerCase();
        
        if (statusLower.includes('diabetes') || statusLower.includes('risiko tinggi') || statusLower.includes('risti')) {
            return 'status-danger';
        } else if (statusLower.includes('hipertensi') || statusLower.includes('darah tinggi')) {
            return 'status-warning';
        } else if (statusLower.includes('kolesterol') || statusLower.includes('obesitas')) {
            return 'status-info';
        }
        
        return 'status-normal';
    }

    function showFirebaseError() {
        document.getElementById('lansiaDetail').innerHTML = `
            <div class="error-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Koneksi Firebase</h3>
                <p>Tidak dapat terhubung ke database. Periksa konfigurasi Firebase.</p>
            </div>
        `;
        riwayatTableBody.innerHTML = `
            <tr>
                <td colspan="17" style="text-align: center; padding: 30px; color: #e74a3b;">
                    <i class="fas fa-exclamation-circle" style="font-size: 48px; margin-bottom: 10px;"></i>
                    <br><strong>Error Koneksi Database</strong>
                </td>
            </tr>
        `;
    }

    function showErrorState(message) {
        document.getElementById('headerSubtitle').textContent = 'Error memuat data';
        document.getElementById('lansiaDetail').innerHTML = `
            <div class="error-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error!</h3>
                <p>${message}</p>
                <a href="data_lansia.html" class="button">
                    <i class="fas fa-arrow-left"></i> Kembali ke Data Lansia
                </a>
            </div>
        `;
        riwayatTableBody.innerHTML = `
            <tr>
                <td colspan="17" style="text-align: center; padding: 30px; color: #e74a3b;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 10px;"></i>
                    <br><strong>${message}</strong>
                </td>
            </tr>
        `;
    }

    // --- 2. MUAT DETAIL LANSIA ---
    async function loadLansiaDetail() {
        try {
            console.log('📊 Memuat detail lansia...');
            
            // Coba dengan koleksi 'lansia' (lowercase)
            let lansiaDoc = await db.collection('lansia').doc(lansiaId).get();
            
            // Jika tidak ketemu, coba dengan 'Lansia' (uppercase)
            if (!lansiaDoc.exists) {
                console.log('⚠️ Tidak ditemukan di koleksi "lansia", mencoba "Lansia"...');
                lansiaDoc = await db.collection('Lansia').doc(lansiaId).get();
            }

            if (!lansiaDoc.exists) {
                console.error('❌ Data lansia tidak ditemukan di Firestore');
                showErrorState(`Data lansia dengan ID "${lansiaId}" tidak ditemukan di database`);
                return;
            }

            const data = lansiaDoc.data();
            console.log('✅ Data lansia berhasil dimuat:', data);
            
            // Update header
            document.getElementById('headerSubtitle').textContent = `Riwayat Medis untuk ${data.nama || 'Lansia'}`;
            
            // Update detail lansia dengan icon loading yang hilang
            document.getElementById('detailNama').innerHTML = data.nama || '-';
            document.getElementById('detailNik').innerHTML = data.nik || '-';
            document.getElementById('detailUmur').textContent = `${data.umur || '-'} Tahun`;
            
            // Status dengan badge styling
            const status = data.status || 'Normal';
            const statusClass = getStatusClass(status);
            document.getElementById('detailStatus').className = `status-badge ${statusClass}`;
            document.getElementById('detailStatus').textContent = status;
            
            document.getElementById('detailAlamat').textContent = data.alamat || '-';

            // Lanjut memuat riwayat pemeriksaan
            loadRiwayatPemeriksaan(data.nama);

        } catch (error) {
            console.error("❌ Error memuat detail lansia:", error);
            showErrorState(`Gagal memuat detail lansia: ${error.message}`);
        }
    }

    // --- 3. MUAT RIWAYAT PEMERIKSAAN ---
    async function loadRiwayatPemeriksaan(namaLansia) {
        riwayatTableBody.innerHTML = `
            <tr>
                <td colspan="17" style="text-align: center; padding: 30px; color: #999;">
                    <i class="fas fa-spinner fa-spin" style="font-size: 24px; margin-bottom: 10px;"></i>
                    <br>Memuat riwayat pemeriksaan untuk <strong>${namaLansia}</strong>...
                </td>
            </tr>
        `;
        
        try {
            console.log('📋 Memuat riwayat pemeriksaan...');
            
            let pemeriksaanSnapshot = null;
            
            // STRATEGI 1: Coba dengan orderBy (perlu index)
            try {
                pemeriksaanSnapshot = await db.collection('pemeriksaan')
                    .where('lansiaId', '==', lansiaId)
                    .orderBy('tanggal', 'desc')
                    .get();
                    
                if (!pemeriksaanSnapshot.empty) {
                    console.log('✅ Data ditemukan dengan lansiaId + orderBy');
                }
            } catch (indexError) {
                console.warn('⚠️ Index belum dibuat, mencoba tanpa orderBy...');
            }
            
            // STRATEGI 2: Coba tanpa orderBy jika error index
            if (!pemeriksaanSnapshot || pemeriksaanSnapshot.empty) {
                try {
                    pemeriksaanSnapshot = await db.collection('pemeriksaan')
                        .where('lansiaId', '==', lansiaId)
                        .get();
                    
                    if (!pemeriksaanSnapshot.empty) {
                        console.log('✅ Data ditemukan dengan lansiaId (tanpa orderBy)');
                    }
                } catch (e) {
                    console.warn('⚠️ Error dengan lansiaId, mencoba idLansia...');
                }
            }
            
            // STRATEGI 3: Coba dengan field 'idLansia'
            if (!pemeriksaanSnapshot || pemeriksaanSnapshot.empty) {
                try {
                    pemeriksaanSnapshot = await db.collection('pemeriksaan')
                        .where('idLansia', '==', lansiaId)
                        .get();
                    
                    if (!pemeriksaanSnapshot.empty) {
                        console.log('✅ Data ditemukan dengan idLansia');
                    }
                } catch (e) {
                    console.warn('⚠️ Error dengan idLansia (lowercase)');
                }
            }
            
            // STRATEGI 4: Coba koleksi 'Pemeriksaan' (uppercase)
            if (!pemeriksaanSnapshot || pemeriksaanSnapshot.empty) {
                try {
                    pemeriksaanSnapshot = await db.collection('Pemeriksaan')
                        .where('idLansia', '==', lansiaId)
                        .get();
                    
                    if (!pemeriksaanSnapshot.empty) {
                        console.log('✅ Data ditemukan di koleksi Pemeriksaan');
                    }
                } catch (e) {
                    console.warn('⚠️ Error dengan Pemeriksaan (uppercase)');
                }
            }

            if (!pemeriksaanSnapshot || pemeriksaanSnapshot.empty) {
                console.log('⚠️ Tidak ada riwayat pemeriksaan ditemukan');
                riwayatTableBody.innerHTML = `
                    <tr>
                        <td colspan="17" style="text-align: center; padding: 40px; background: #f8f9fa;">
                            <i class="fas fa-inbox" style="font-size: 64px; color: #e0e0e0; margin-bottom: 15px; display: block;"></i>
                            <strong style="font-size: 18px; color: #333; display: block; margin-bottom: 10px;">
                                Belum ada riwayat pemeriksaan
                            </strong>
                            <small style="color: #666; display: block;">
                                Lansia <strong>${namaLansia}</strong> belum pernah melakukan pemeriksaan PTM
                            </small>
                        </td>
                    </tr>
                `;
                return;
            }

            console.log(`✅ Ditemukan ${pemeriksaanSnapshot.size} riwayat pemeriksaan`);
            
            // Sort manual jika data tidak terurut
            const dataArray = [];
            pemeriksaanSnapshot.forEach(doc => {
                dataArray.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            // Sort by tanggal descending (terbaru dulu)
            dataArray.sort((a, b) => {
                const dateA = a.tanggal || '';
                const dateB = b.tanggal || '';
                return dateB.localeCompare(dateA);
            });

            let html = '';
            let nomor = 1;
            
            dataArray.forEach((data) => {
                const statusClass = getStatusClass(data.statusSaatIni);
                
                // Isi baris tabel dengan data pemeriksaan
                html += `
                    <tr>
                        <td>${nomor}</td>
                        <td>${formatDate(data.tanggal)}</td>
                        
                        <!-- Antropometri -->
                        <td>${data.beratBadan || '-'}</td>
                        <td>${data.tinggiBadan || '-'}</td>
                        <td>${data.lingkarPerut || '-'}</td>

                        <!-- Tekanan Darah -->
                        <td class="${parseInt(data.sistolik) > 140 ? 'text-danger' : ''}">${data.sistolik || '-'}</td>
                        <td class="${parseInt(data.diastolik) > 90 ? 'text-danger' : ''}">${data.diastolik || '-'}</td>

                        <!-- Kadar Lipid -->
                        <td>${data.kolesterolTotal || '-'}</td>
                        <td>${data.hdl || '-'}</td>
                        <td>${data.ldl || '-'}</td>
                        <td>${data.asamUrat || '-'}</td>

                        <!-- Kadar Gula Darah -->
                        <td class="${parseInt(data.gulaDarahSewaktu) > 200 ? 'text-danger' : ''}">${data.gulaDarahSewaktu || '-'}</td>
                        <td>${data.gulaDarah2JPP || '-'}</td>
                        <td>${data.hba1c || '-'}</td>

                        <!-- Faktor Risiko -->
                        <td>${data.aktivitasFisik || '-'}</td>
                        <td>${data.konsumsiAlkohol || '-'}</td>

                        <!-- Status -->
                        <td>
                            <span class="status-badge ${statusClass}">
                                ${data.statusSaatIni || 'Normal'}
                            </span>
                        </td>
                        
                        <!-- Catatan -->
                        <td style="max-width: 200px; white-space: normal;">${data.catatan || '-'}</td>
                    </tr>
                `;
                
                nomor++;
            });

            riwayatTableBody.innerHTML = html;
            console.log('✅ Tabel riwayat berhasil di-render');

        } catch (error) {
            console.error("❌ Error memuat riwayat pemeriksaan:", error);
            riwayatTableBody.innerHTML = `
                <tr>
                    <td colspan="17" style="text-align: center; padding: 40px; color: #e74a3b;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 15px;"></i>
                        <br><strong>Gagal memuat riwayat pemeriksaan</strong>
                        <br><small style="color: #666; margin-top: 10px; display: block;">${error.message}</small>
                        <br>
                        <button onclick="location.reload()" style="margin-top: 15px; padding: 10px 20px; background: #009879; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                            <i class="fas fa-sync-alt"></i> Coba Lagi
                        </button>
                    </td>
                </tr>
            `;
        }
    }

    // --- JALANKAN FUNGSI UTAMA ---
    loadLansiaDetail();
});

// =========================================================
// INJECT CSS untuk Styling Tambahan
// =========================================================
const style = document.createElement('style');
style.textContent = `
    /* Detail Lansia Card */
    .detail-lansia-card {
        background: white;
        border-radius: 12px;
        box-shadow: 0 3px 15px rgba(0,0,0,0.08);
        margin-bottom: 30px;
        overflow: hidden;
    }
    
    .card-header {
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        color: white;
        padding: 20px 25px;
        display: flex;
        align-items: center;
        gap: 12px;
    }
    
    .card-header i {
        font-size: 28px;
    }
    
    .card-header h2 {
        margin: 0;
        font-size: 20px;
    }
    
    .detail-content {
        padding: 25px;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 20px;
    }
    
    .detail-item {
        display: flex;
        align-items: flex-start;
        gap: 15px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 8px;
        border-left: 4px solid #009879;
    }
    
    .detail-item.full-width {
        grid-column: 1 / -1;
    }
    
    .detail-icon {
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    
    .detail-icon i {
        font-size: 20px;
        color: white;
    }
    
    .detail-info {
        flex: 1;
    }
    
    .detail-label {
        display: block;
        font-size: 12px;
        color: #666;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 5px;
        font-weight: 600;
    }
    
    .detail-info strong {
        display: block;
        font-size: 16px;
        color: #1e2a38;
    }
    
    /* Error State */
    .error-state {
        text-align: center;
        padding: 40px 20px;
    }
    
    .error-state i {
        font-size: 64px;
        color: #e74a3b;
        margin-bottom: 20px;
    }
    
    .error-state h3 {
        color: #1e2a38;
        margin-bottom: 10px;
    }
    
    .error-state p {
        color: #666;
        margin-bottom: 20px;
    }
    
    /* Riwayat Table */
    .riwayat-table {
        min-width: 1400px;
        font-size: 13px;
    }
    
    .riwayat-table .group-header {
        background: linear-gradient(135deg, #2a3b4c 0%, #1e2a38 100%);
        color: white;
        font-weight: 600;
        border-left: 2px solid white;
    }
    
    .riwayat-table .header-row-2 th {
        background: #34495e;
        font-size: 11px;
        font-weight: 600;
    }
    
    .riwayat-table td {
        font-size: 13px;
    }
    
    .text-danger {
        color: #e74a3b !important;
        font-weight: 600;
    }
    
    /* Responsive */
    @media (max-width: 768px) {
        .detail-content {
            grid-template-columns: 1fr;
        }
        
        .detail-item.full-width {
            grid-column: 1;
        }
    }
`;
document.head.appendChild(style);