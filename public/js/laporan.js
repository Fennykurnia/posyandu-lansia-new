// =========================================================
// FILE: js/laporan.js (IMPROVED VERSION)
// Tujuan: Menangani filter data, preview, dan ekspor laporan (Excel/CSV) dari Firestore
// Update: Disesuaikan dengan style.css dan struktur index.js
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Memastikan Firebase tersedia
    if (typeof window.db === 'undefined') {
        console.error("FIREBASE ERROR: Firestore tidak terdefinisi.");
        showFirebaseError();
        return;
    }

    console.log('🚀 Laporan page loading...');

    const db = window.db;

    // Referensi elemen DOM
    const formLaporan = document.getElementById('formLaporan');
    const jenisDataSelect = document.getElementById('jenisData');
    const filterTambahanDiv = document.getElementById('filterTambahan');
    const filterStatusDiv = document.getElementById('filterStatus');
    const filterTanggalDiv = document.getElementById('filterTanggal');
    const filterTanggalAkhirDiv = document.getElementById('filterTanggalAkhir');
    const previewSection = document.getElementById('previewSection');
    const previewTableContainer = document.getElementById('previewTableContainer');
    const previewCount = document.getElementById('previewCount');
    const previewTitle = document.getElementById('previewTitle');

    // State
    let currentData = []; // Menyimpan data yang terakhir di-preview untuk di-download

    // --- UTILITY FUNCTIONS ---

    function formatDate(isoDate) {
        if (!isoDate) return '-';
        try {
            const date = new Date(isoDate);
            if (isNaN(date.getTime())) return '-';
            return date.toLocaleDateString('id-ID', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
        } catch (error) {
            console.error('Error formatting date:', error);
            return '-';
        }
    }

    function showFirebaseError() {
        const cards = document.querySelectorAll('.card p');
        cards.forEach(card => {
            card.innerHTML = '<i class="fas fa-exclamation-circle"></i>';
            card.style.color = '#ef4444';
        });
        
        setTimeout(() => {
            alert('❌ Firebase belum siap. Silakan refresh halaman.');
        }, 100);
    }

    function animateValue(element, start, end, duration) {
        if (!element) return;

        if (typeof end !== 'number') {
            element.textContent = end;
            return;
        }

        const range = end - start;
        const increment = range / (duration / 16);
        let current = start;

        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                element.textContent = end;
                clearInterval(timer);
            } else {
                element.textContent = Math.floor(current);
            }
        }, 16);
    }

    // --- LOGIKA FILTER TAMBAHAN (UI) ---
    if (jenisDataSelect) {
        jenisDataSelect.addEventListener('change', function() {
            // Sembunyikan semua filter tambahan
            filterTambahanDiv.classList.add('hidden');
            filterStatusDiv.classList.add('hidden');
            filterTanggalDiv.classList.add('hidden');
            filterTanggalAkhirDiv.classList.add('hidden');
            previewSection.classList.add('hidden'); // Sembunyikan preview saat jenis data berubah

            const jenis = this.value;

            if (jenis === 'lansia') {
                filterTambahanDiv.classList.remove('hidden');
                filterStatusDiv.classList.remove('hidden');
                console.log('✅ Filter status untuk lansia ditampilkan');
            } else if (jenis === 'pemeriksaan') {
                filterTambahanDiv.classList.remove('hidden');
                filterTanggalDiv.classList.remove('hidden');
                filterTanggalAkhirDiv.classList.remove('hidden');
                console.log('✅ Filter tanggal untuk pemeriksaan ditampilkan');
            } else if (jenis === 'statistik') {
                // Statistik tidak memerlukan filter tambahan
                console.log('✅ Jenis statistik dipilih (tidak ada filter tambahan)');
            }
        });
    }

    // --- 1. AMBIL & FILTER DATA DARI FIRESTORE ---
    async function fetchData(jenis, filter) {
        try {
            console.log(`📊 Mengambil data ${jenis} dari Firestore...`);

            if (jenis === 'lansia') {
                let query = db.collection('lansia').orderBy('nama', 'asc');
                
                if (filter.status && filter.status !== 'all') {
                    query = query.where('status', '==', filter.status);
                }
                
                const snapshot = await query.get();
                const data = snapshot.docs.map(doc => ({ 
                    id: doc.id, 
                    ...doc.data() 
                }));
                
                console.log(`✅ Berhasil memuat ${data.length} data lansia`);
                return data;

            } else if (jenis === 'pemeriksaan') {
                let query = db.collection('pemeriksaan').orderBy('tanggal', 'desc');
                
                // Filter tanggal
                if (filter.tanggalMulai) {
                    query = query.where('tanggal', '>=', filter.tanggalMulai);
                }
                if (filter.tanggalAkhir) {
                    query = query.where('tanggal', '<=', filter.tanggalAkhir);
                }
                
                const snapshot = await query.get();
                const pemeriksaanList = snapshot.docs.map(doc => ({ 
                    id: doc.id, 
                    ...doc.data() 
                }));
                
                // Ambil semua data lansia untuk denormalisasi nama
                const lansiaIds = [...new Set(pemeriksaanList.map(p => p.lansiaId))];
                const lansiaMap = {};
                
                if (lansiaIds.length > 0) {
                    const lansiaSnapshot = await db.collection('lansia').get();
                    lansiaSnapshot.forEach(doc => {
                        if (lansiaIds.includes(doc.id)) {
                            lansiaMap[doc.id] = doc.data().nama;
                        }
                    });
                }
                
                const data = pemeriksaanList.map(p => ({
                    ...p,
                    namaLansia: lansiaMap[p.lansiaId] || 'Tidak Diketahui'
                }));
                
                console.log(`✅ Berhasil memuat ${data.length} data pemeriksaan`);
                return data;

            } else if (jenis === 'statistik') {
                // Untuk statistik, ambil ringkasan dari data lansia
                const lansiaSnapshot = await db.collection('lansia').get();
                const totalLansia = lansiaSnapshot.size;
                const statusCounts = {};

                lansiaSnapshot.forEach(doc => {
                    const status = doc.data().status || 'Normal';
                    statusCounts[status] = (statusCounts[status] || 0) + 1;
                });
                
                const data = Object.keys(statusCounts).map(status => ({
                    status: status,
                    jumlah: statusCounts[status],
                    persentase: ((statusCounts[status] / totalLansia) * 100).toFixed(2) + '%'
                }));
                
                console.log(`✅ Berhasil membuat statistik dari ${totalLansia} lansia`);
                return data;
            }

            return [];

        } catch (error) {
            console.error("❌ Error fetching data dari Firestore:", error);
            alert(`❌ Gagal memuat data: ${error.message}`);
            return [];
        }
    }
    
    // --- 2. LOGIKA PREVIEW DATA ---
    window.previewData = async function() {
        const jenis = jenisDataSelect.value;
        
        if (!jenis) {
            alert("⚠️ Mohon pilih Jenis Laporan/Data terlebih dahulu!");
            return;
        }

        console.log(`🔍 Memulai preview data ${jenis}...`);

        const filter = {
            status: document.getElementById('filterStatusSelect')?.value,
            tanggalMulai: document.getElementById('tanggalMulai')?.value,
            tanggalAkhir: document.getElementById('tanggalAkhir')?.value
        };

        // Tampilkan loading state
        previewTableContainer.innerHTML = `
            <div style="text-align: center; padding: 40px;">
                <i class="fas fa-spinner fa-spin" style="font-size: 48px; color: #009879;"></i>
                <p style="margin-top: 20px; color: #666;">Memuat data...</p>
            </div>
        `;
        previewSection.classList.remove('hidden');

        // Fetch data
        currentData = await fetchData(jenis, filter);

        if (currentData.length === 0) {
            previewTableContainer.innerHTML = `
                <div style="text-align: center; padding: 40px;">
                    <i class="fas fa-inbox" style="font-size: 48px; color: #ccc;"></i>
                    <p style="margin-top: 20px; color: #666;">
                        Tidak ada data yang ditemukan berdasarkan filter ini.
                    </p>
                </div>
            `;
            previewCount.textContent = '0';
            previewTitle.textContent = jenis.toUpperCase();
            console.log('⚠️ Tidak ada data ditemukan');
            return;
        }

        // Generate tabel preview
        let html = '';
        let headers = [];
        
        if (jenis === 'lansia') {
            previewTitle.textContent = 'Data Lansia';
            headers = ["No", "Nama", "NIK", "Umur", "JK", "Alamat", "Status", "Latitude", "Longitude"];
            
            html += '<table class="data-table"><thead><tr>';
            headers.forEach(h => {
                html += `<th>${h}</th>`;
            });
            html += '</tr></thead><tbody>';
            
            currentData.forEach((d, i) => {
                html += `<tr>
                    <td>${i + 1}</td>
                    <td style="text-align: left;">${d.nama || '-'}</td>
                    <td>${d.nik || '-'}</td>
                    <td>${d.umur || '-'}</td>
                    <td>${d.jenisKelamin || '-'}</td>
                    <td style="text-align: left;">${d.alamat || '-'}</td>
                    <td>
                        <span style="
                            background: ${getStatusColor(d.status)};
                            color: white;
                            padding: 4px 10px;
                            border-radius: 6px;
                            font-size: 12px;
                            font-weight: 600;
                        ">${d.status || 'Normal'}</span>
                    </td>
                    <td>${d.koordinat?.lat || '-'}</td>
                    <td>${d.koordinat?.lng || '-'}</td>
                </tr>`;
            });
            html += '</tbody></table>';
            
        } else if (jenis === 'pemeriksaan') {
            previewTitle.textContent = 'Riwayat Pemeriksaan';
            headers = ["No", "Tanggal", "Nama Lansia", "BB (kg)", "TD (Sis)", "TD (Dias)", "Gula Darah", "Kolesterol", "Status"];
            
            html += '<table class="data-table"><thead><tr>';
            headers.forEach(h => {
                html += `<th>${h}</th>`;
            });
            html += '</tr></thead><tbody>';
            
            currentData.forEach((d, i) => {
                html += `<tr>
                    <td>${i + 1}</td>
                    <td>${formatDate(d.tanggal)}</td>
                    <td style="text-align: left;">${d.namaLansia || '-'}</td>
                    <td>${d.beratBadan || '-'}</td>
                    <td>${d.sistolik || '-'}</td>
                    <td>${d.diastolik || '-'}</td>
                    <td>${d.gulaDarah || '-'}</td>
                    <td>${d.kolesterolTotal || '-'}</td>
                    <td>
                        <span style="
                            background: ${getStatusColor(d.status)};
                            color: white;
                            padding: 4px 10px;
                            border-radius: 6px;
                            font-size: 12px;
                            font-weight: 600;
                        ">${d.status || 'Normal'}</span>
                    </td>
                </tr>`;
            });
            html += '</tbody></table>';
            
        } else if (jenis === 'statistik') {
            previewTitle.textContent = 'Laporan Statistik Ringkas';
            headers = ["No", "Status Kesehatan", "Jumlah Lansia", "Persentase"];
            
            html += '<table class="data-table"><thead><tr>';
            headers.forEach(h => {
                html += `<th>${h}</th>`;
            });
            html += '</tr></thead><tbody>';
            
            currentData.forEach((d, i) => {
                html += `<tr>
                    <td>${i + 1}</td>
                    <td style="text-align: left;">${d.status}</td>
                    <td style="font-weight: 700; color: #009879;">${d.jumlah}</td>
                    <td style="font-weight: 700; color: #4e73df;">${d.persentase}</td>
                </tr>`;
            });
            html += '</tbody></table>';
        }

        previewTableContainer.innerHTML = html;
        previewCount.textContent = currentData.length;
        
        console.log(`✅ Preview selesai: ${currentData.length} data ditampilkan`);
    };

    // Helper: Get status color
    function getStatusColor(status) {
        const statusLower = (status || '').toLowerCase();
        if (statusLower.includes('hipertensi')) return '#f6c23e';
        if (statusLower.includes('diabetes')) return '#e74a3b';
        if (statusLower.includes('kolesterol')) return '#36b9cc';
        if (statusLower.includes('obesitas')) return '#858796';
        return '#1cc88a'; // Normal
    }

    // --- 3. LOGIKA DOWNLOAD EXCEL ---
    if (formLaporan) {
        formLaporan.addEventListener('submit', function(e) {
            e.preventDefault();
            
            if (currentData.length === 0) {
                alert("⚠️ Mohon lakukan Preview Data terlebih dahulu atau pastikan data tidak kosong!");
                return;
            }

            // Cek apakah SheetJS library tersedia
            if (typeof XLSX === 'undefined') {
                alert("❌ Library SheetJS (xlsx) belum dimuat. Download Excel tidak dapat dilakukan.\n\nPastikan script SheetJS sudah dimuat di HTML.");
                return;
            }
            
            console.log('📥 Memulai download Excel...');

            try {
                // Buat worksheet dari data
                const worksheet = XLSX.utils.json_to_sheet(currentData);
                const workbook = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(workbook, worksheet, "LaporanData");
                
                // Generate filename dengan tanggal
                const today = new Date();
                const dateStr = today.toLocaleDateString('id-ID').replace(/\//g, '-');
                const fileName = `${jenisDataSelect.value}_laporan_${dateStr}.xlsx`;

                // Download file
                XLSX.writeFile(workbook, fileName);
                
                console.log(`✅ File Excel berhasil di-download: ${fileName}`);
                
                // Tampilkan notifikasi sukses
                setTimeout(() => {
                    alert(`✅ File Excel berhasil di-download!\n\nNama file: ${fileName}`);
                }, 100);

            } catch (error) {
                console.error('❌ Error saat download Excel:', error);
                alert(`❌ Gagal download Excel: ${error.message}`);
            }
        });
    }

    // --- 4. LOGIKA DOWNLOAD CSV ---
    window.downloadCSV = function() {
        if (currentData.length === 0) {
            alert("⚠️ Mohon lakukan Preview Data terlebih dahulu atau pastikan data tidak kosong!");
            return;
        }

        console.log('📥 Memulai download CSV...');

        try {
            const dataArray = currentData;
            
            // Ekstrak Header
            const headers = Object.keys(dataArray[0]);
            const csvRows = [];
            
            // Tambahkan Header
            csvRows.push(headers.join(';')); 

            // Tambahkan Data
            for (const row of dataArray) {
                const values = headers.map(header => {
                    const value = row[header];
                    // Handle string, pastikan koma/separator di-escape
                    return `"${(value || '').toString().replace(/"/g, '""')}"`;
                });
                csvRows.push(values.join(';')); 
            }

            const csvString = csvRows.join('\n');
            const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            
            // Generate filename dengan tanggal
            const today = new Date();
            const dateStr = today.toLocaleDateString('id-ID').replace(/\//g, '-');
            const fileName = `${jenisDataSelect.value}_laporan_${dateStr}.csv`;

            if (link.download !== undefined) {
                const url = URL.createObjectURL(blob);
                link.setAttribute('href', url);
                link.setAttribute('download', fileName);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                console.log(`✅ File CSV berhasil di-download: ${fileName}`);
                
                // Tampilkan notifikasi sukses
                setTimeout(() => {
                    alert(`✅ File CSV berhasil di-download!\n\nNama file: ${fileName}`);
                }, 100);
            } else {
                alert('❌ Browser Anda tidak mendukung fitur download otomatis CSV.');
            }

        } catch (error) {
            console.error('❌ Error saat download CSV:', error);
            alert(`❌ Gagal download CSV: ${error.message}`);
        }
    };
    
    // --- 5. LOAD STATISTIK AWAL (Cards) ---
    async function loadInitialStats() {
        try {
            console.log('📊 Memuat statistik awal untuk cards...');

            const [lansiaSnapshot, pemeriksaanSnapshot] = await Promise.all([
                db.collection('lansia').get(),
                db.collection('pemeriksaan').get()
            ]);
            
            const totalLansia = lansiaSnapshot.size;
            const totalPemeriksaan = pemeriksaanSnapshot.size;
            
            let totalHipertensi = 0;
            let totalDiabetes = 0;

            lansiaSnapshot.forEach(doc => {
                const status = doc.data().status?.toLowerCase() || '';
                if (status.includes('hipertensi')) totalHipertensi++;
                if (status.includes('diabetes')) totalDiabetes++;
            });

            // Update cards dengan animasi
            const totalLansiaEl = document.getElementById('totalLansia');
            const totalHipertensiEl = document.getElementById('totalHipertensi');
            const totalDiabetesEl = document.getElementById('totalDiabetes');
            const totalPemeriksaanEl = document.getElementById('totalPemeriksaan');

            animateValue(totalLansiaEl, 0, totalLansia, 1200);
            animateValue(totalHipertensiEl, 0, totalHipertensi, 1200);
            animateValue(totalDiabetesEl, 0, totalDiabetes, 1200);
            animateValue(totalPemeriksaanEl, 0, totalPemeriksaan, 1200);

            console.log('✅ Statistik awal berhasil dimuat');

        } catch (error) {
            console.error("❌ Error loading initial stats:", error);
            
            // Fallback tampilan error
            document.getElementById('totalLansia').innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
            document.getElementById('totalHipertensi').innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
            document.getElementById('totalDiabetes').innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
            document.getElementById('totalPemeriksaan').innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
        }
    }

    // --- JALANKAN FUNGSI UTAMA ---
    loadInitialStats();

    console.log('✅ Laporan.js loaded successfully');
});