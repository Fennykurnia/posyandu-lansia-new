// =========================================================
// FILE: js/laporan.js
// Tujuan: Mengaktifkan filter, preview, dan ekspor data laporan dari FIRESTORE.
// Catatan: Membutuhkan objek 'db' dari js/firebase-config.js
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    
    // --- Pengecekan Firebase ---
    if (typeof db === 'undefined') {
        console.error("FIREBASE ERROR: Objek 'db' (Firestore) tidak terdefinisi.");
        document.getElementById('totalLansia').textContent = 'Error';
        return;
    }

    // --- CACHED ELEMENTS ---
    const totalLansiaEl = document.getElementById('totalLansia');
    const totalHipertensiEl = document.getElementById('totalHipertensi');
    const totalDiabetesEl = document.getElementById('totalDiabetes');
    const totalPemeriksaanEl = document.getElementById('totalPemeriksaan');
    const jenisDataSelect = document.getElementById('jenisData');
    const filterTambahanDiv = document.getElementById('filterTambahan');
    const filterStatusDiv = document.getElementById('filterStatus');
    const filterTanggalDiv = document.getElementById('filterTanggal');
    const filterTanggalAkhirDiv = document.getElementById('filterTanggalAkhir');
    const previewSection = document.getElementById('previewSection');
    const previewCountEl = document.getElementById('previewCount');
    const previewTitleEl = document.getElementById('previewTitle');
    const previewTableContainer = document.getElementById('previewTableContainer');

    let currentData = []; // Data yang saat ini ditampilkan di preview
    let cachedLansiaData = []; // Cache untuk data lansia (dibutuhkan untuk join)
    
    // --- 1. INISIALISASI & STATISTIK RINGKASAN (DARI FIRESTORE) ---
    
    async function hitungStatistikRingkasan() {
        // Tampilkan loading state
        totalLansiaEl.textContent = '...';
        totalHipertensiEl.textContent = '...';

        try {
            const [lansiaSnapshot, pemeriksaanSnapshot] = await Promise.all([
                db.collection('lansia').get(),
                db.collection('pemeriksaan').get()
            ]);
            
            const daftarLansia = [];
            lansiaSnapshot.forEach(doc => {
                daftarLansia.push({ id: doc.id, ...doc.data() });
            });

            // Cache data lansia untuk keperluan join di export/preview
            cachedLansiaData = daftarLansia; 
            
            const daftarPemeriksaan = [];
            pemeriksaanSnapshot.forEach(doc => {
                daftarPemeriksaan.push(doc.data());
            });

            let hipertensiCount = 0;
            let diabetesCount = 0;

            daftarLansia.forEach(lansia => {
                const status = lansia.status ? lansia.status.toLowerCase() : '';
                if (status.includes('hipertensi')) {
                    hipertensiCount++;
                }
                if (status.includes('diabetes')) {
                    diabetesCount++;
                }
            });

            // Tampilkan di stat cards
            totalLansiaEl.textContent = daftarLansia.length;
            totalHipertensiEl.textContent = hipertensiCount;
            totalDiabetesEl.textContent = diabetesCount;
            totalPemeriksaanEl.textContent = daftarPemeriksaan.length;
            
        } catch (error) {
            console.error("Error menghitung statistik:", error);
            totalLansiaEl.textContent = 'Error';
        }
    }
    
    hitungStatistikRingkasan();

    // --- 2. LOGIKA TAMPILAN FILTER DINAMIS ---
    
    jenisDataSelect.addEventListener('change', function() {
        const jenis = this.value;
        
        // Sembunyikan semua filter terlebih dahulu
        filterTambahanDiv.classList.add('hidden');
        filterStatusDiv.classList.add('hidden');
        filterTanggalDiv.classList.add('hidden');
        filterTanggalAkhirDiv.classList.add('hidden');
        
        // Tampilkan filter yang sesuai
        if (jenis === 'lansia') {
            filterTambahanDiv.classList.remove('hidden');
            filterStatusDiv.classList.remove('hidden');
        } else if (jenis === 'pemeriksaan') {
            filterTambahanDiv.classList.remove('hidden');
            filterTanggalDiv.classList.remove('hidden');
            filterTanggalAkhirDiv.classList.remove('hidden');
        }
    });

    // --- 3. FUNGSI FILTER DATA UTAMA (DARI FIRESTORE) ---

    window.previewData = async function() {
        const jenis = jenisDataSelect.value;
        let data = [];
        let title = '';

        if (!jenis) {
            alert('Mohon pilih Jenis Laporan/Data terlebih dahulu.');
            return;
        }

        try {
            if (jenis === 'lansia') {
                data = await filterLansiaData();
                title = 'Data Lansia Lengkap';
            } else if (jenis === 'pemeriksaan') {
                data = await filterPemeriksaanData();
                title = 'Riwayat Semua Pemeriksaan';
            } else if (jenis === 'statistik') {
                data = getStatistikSummaryData(); 
                title = 'Ringkasan Statistik Kesehatan';
            }
            
            currentData = data;
            renderPreviewTable(data, jenis);
            previewTitleEl.textContent = `(${title})`;

        } catch (error) {
            console.error("Error saat preview data:", error);
            alert("Gagal memuat data laporan dari Firebase.");
        }
    };
    
    async function filterLansiaData() {
        const statusFilter = document.getElementById('filterStatusSelect').value;
        let lansiaCollection = db.collection('lansia');

        if (statusFilter !== 'all') {
            // Filter di Firestore hanya bisa menggunakan operator '=='
            // Kita akan memfilter status yang tidak terlalu kompleks (Normal, Hipertensi, Diabetes)
            if (statusFilter === 'Normal' || statusFilter === 'Hipertensi' || statusFilter === 'Diabetes') {
                 lansiaCollection = lansiaCollection.where('status', '==', statusFilter);
            } else {
                 // Untuk 'Lainnya', kita ambil semua dan filter sisanya di klien (karena Firestore tdk mendukung OR/NOT)
                 // Untuk aplikasi nyata, disarankan membuat indeks status yang lebih rapi
            }
        }
        
        const snapshot = await lansiaCollection.get();
        let filteredLansia = [];
        snapshot.forEach(doc => {
            filteredLansia.push({ id: doc.id, ...doc.data() });
        });

        // Filter 'Lainnya' di klien
        if (statusFilter === 'Lainnya') {
             filteredLansia = filteredLansia.filter(lansia => {
                const statusLower = (lansia.status || 'Lainnya');
                return statusLower !== 'Normal' && statusLower !== 'Hipertensi' && statusLower !== 'Diabetes';
             });
        }

        return filteredLansia;
    }

    async function filterPemeriksaanData() {
        const tMulai = document.getElementById('tanggalMulai').value;
        const tAkhir = document.getElementById('tanggalAkhir').value;
        
        let pemeriksaanCollection = db.collection('pemeriksaan');

        if (tMulai) {
            const dateMulai = firebase.firestore.Timestamp.fromDate(new Date(tMulai));
            pemeriksaanCollection = pemeriksaanCollection.where('recordedAt', '>=', dateMulai);
        }
        if (tAkhir) {
            // Tambahkan satu hari untuk mencakup seluruh hari akhir
            let dateAkhirObj = new Date(tAkhir);
            dateAkhirObj.setDate(dateAkhirObj.getDate() + 1);
            const dateAkhir = firebase.firestore.Timestamp.fromDate(dateAkhirObj);
            pemeriksaanCollection = pemeriksaanCollection.where('recordedAt', '<', dateAkhir);
        }
        
        // Urutkan berdasarkan tanggal pemeriksaan
        const snapshot = await pemeriksaanCollection.orderBy('recordedAt', 'asc').get();
        
        let filteredPemeriksaan = [];
        snapshot.forEach(doc => {
            // Gabungkan data pemeriksaan dengan detail lansia (JOIN)
            const pemeriksaanData = doc.data();
            const lansiaDetail = cachedLansiaData.find(l => l.id === pemeriksaanData.lansiaId);

            filteredPemeriksaan.push({
                ...pemeriksaanData,
                namaLansia: lansiaDetail ? lansiaDetail.nama : 'N/A',
                nik: lansiaDetail ? lansiaDetail.nik : 'N/A',
                // Format tanggal agar mudah dibaca di tabel preview
                tanggal: pemeriksaanData.tanggal, 
            });
        });
        
        return filteredPemeriksaan;
    }
    
    function getStatistikSummaryData() {
        // Ambil data statis dari cards (yang sudah dihitung oleh hitungStatistikRingkasan)
        return [{
            Metrik: 'Total Lansia', Nilai: totalLansiaEl.textContent,
        }, {
            Metrik: 'Total Hipertensi', Nilai: totalHipertensiEl.textContent,
        }, {
            Metrik: 'Total Diabetes', Nilai: totalDiabetesEl.textContent,
        }, {
            Metrik: 'Total Pemeriksaan', Nilai: totalPemeriksaanEl.textContent,
        }];
    }

    // --- 4. FUNGSI RENDERING PREVIEW ---
    // (Fungsi ini tidak perlu diubah, hanya memastikan format data input sudah benar)
    function renderPreviewTable(data, jenis) {
        previewSection.classList.remove('hidden');
        previewCountEl.textContent = data.length;
        
        let tableHTML = '<table>';

        if (data.length === 0) {
            tableHTML += `<tr><td>Tidak ada data ditemukan sesuai filter.</td></tr>`;
        } else {
            const headers = getTableHeaders(jenis);
            
            // Generate Header
            tableHTML += '<thead><tr>';
            headers.forEach(h => {
                if (h.subHeaders) {
                    tableHTML += `<th colspan="${h.subHeaders.length}">${h.label}</th>`;
                } else {
                    tableHTML += `<th rowspan="2">${h.label}</th>`;
                }
            });
            tableHTML += '</tr>';

            // Generate SubHeader
            const subHeaders = headers.filter(h => h.subHeaders).flatMap(h => h.subHeaders);
            if (subHeaders.length > 0) {
                tableHTML += '<tr>';
                subHeaders.forEach(sh => {
                    tableHTML += `<th>${sh.label}</th>`;
                });
                tableHTML += '</tr></thead>';
            } else {
                 tableHTML += '</thead>';
            }

            // Generate Body
            tableHTML += '<tbody>';
            data.forEach((item, index) => {
                tableHTML += `<tr><td>${index + 1}</td>`;
                headers.forEach(h => {
                    if (h.key === 'No') return;
                    
                    if (h.subHeaders) {
                        h.subHeaders.forEach(sh => {
                            let value = item[sh.key] !== undefined && item[sh.key] !== null ? item[sh.key] : '-';
                            if (sh.unit) {
                                value = value !== '-' && value !== '' ? `${value} ${sh.unit}` : '-';
                            }
                            // Handle pemotongan alamat hanya di preview
                            if (h.key === 'alamat' && value.length > 30) {
                                value = value.substring(0, 30) + '...';
                            }
                            tableHTML += `<td>${value}</td>`;
                        });
                    } else {
                        let value = item[h.key] !== undefined && item[h.key] !== null ? item[h.key] : '-';
                         if (h.key === 'alamat' && value.length > 30) {
                            value = value.substring(0, 30) + '...';
                        }
                        tableHTML += `<td>${value}</td>`;
                    }
                });
                tableHTML += '</tr>';
            });
            tableHTML += '</tbody>';
        }

        tableHTML += '</table>';
        previewTableContainer.innerHTML = tableHTML;
    }


    // Fungsi untuk mendapatkan struktur header tabel yang dinamis
    function getTableHeaders(jenis) {
        if (jenis === 'lansia') {
            return [
                { label: 'No', key: 'No' },
                { label: 'NIK', key: 'nik' },
                { label: 'Nama', key: 'nama' },
                { label: 'Umur', key: 'umur' },
                { label: 'Jenis Kelamin', key: 'jenisKelamin' },
                { label: 'Alamat', key: 'alamat' },
                { label: 'Status Kesehatan', key: 'status' },
                { label: 'Latitude', key: 'lat' },
                { label: 'Longitude', key: 'lng' }
            ];
        } else if (jenis === 'pemeriksaan') {
             return [
                 { label: 'No', key: 'No' },
                 { label: 'Tanggal', key: 'tanggal' },
                 { label: 'Nama Lansia', key: 'namaLansia' },
                 { label: 'Pemeriksaan Fisik', subHeaders: [
                     { label: 'BB', key: 'beratBadan', unit: 'kg' },
                     { label: 'TB', key: 'tinggiBadan', unit: 'cm' },
                     { label: 'LP', key: 'lingkarPerut', unit: 'cm' },
                     { label: 'TD Sistolik', key: 'tekananDarahSistolik' },
                     { label: 'TD Diastolik', key: 'tekananDarahDiastolik' }
                 ]},
                 { label: 'Kadar Lab', subHeaders: [
                     { label: 'Kol. Total', key: 'kolesterolTotal' },
                     { label: 'HDL', key: 'hdl' },
                     { label: 'LDL', key: 'ldl' },
                     { label: 'Asam Urat', key: 'asamUrat' },
                 ]},
                 { label: 'Gula Darah', subHeaders: [
                     { label: 'Sewaktu', key: 'gulaDarahSewaktu' },
                     { label: '2JPP', key: 'gulaDarah2JPP' },
                     { label: 'HbA1c', key: 'hba1c', unit: '%' }
                 ]},
                 { label: 'Faktor Risiko', subHeaders: [
                     { label: 'Alkohol', key: 'konsumsiAlkohol' },
                     { label: 'Fisik', key: 'aktivitasFisik' },
                 ]},
                 { label: 'Status Akhir', key: 'statusSaatIni' },
                 { label: 'Catatan', key: 'catatan' }
             ];
        } else if (jenis === 'statistik') {
            return [
                { label: 'No', key: 'No' },
                { label: 'Metrik', key: 'Metrik' },
                { label: 'Nilai', key: 'Nilai' }
            ];
        }
        return [];
    }

    // --- 5. FUNGSI EKSPOR DATA (CSV & EXCEL) ---

    // Fungsi untuk mendapatkan data gabungan (pemeriksaan + detail lansia)
    async function getExportData(jenis) {
        if (jenis === 'pemeriksaan') {
            // Ambil data pemeriksaan yang sudah difilter (yang sudah dijoin di filterPemeriksaanData)
            const daftarPemeriksaan = await filterPemeriksaanData(); 
            
            // Map data ke format flat yang siap di export CSV/Excel
            return daftarPemeriksaan.map(p => {
                return {
                    'NIK': p.nik || 'N/A',
                    'Nama Lansia': p.namaLansia || 'N/A',
                    'Tanggal Pemeriksaan': p.tanggal,
                    'BB (kg)': p.beratBadan,
                    'TB (cm)': p.tinggiBadan,
                    'LP (cm)': p.lingkarPerut,
                    'TD Sistolik': p.tekananDarahSistolik,
                    'TD Diastolik': p.tekananDarahDiastolik,
                    'GD Sewaktu': p.gulaDarahSewaktu,
                    'GD 2 Jam PP': p.gulaDarah2JPP,
                    'HbA1c (%)': p.hba1c,
                    'Kolesterol Total': p.kolesterolTotal,
                    'Trigliserida': p.trigliserida,
                    'HDL': p.hdl,
                    'LDL': p.ldl,
                    'Asam Urat': p.asamUrat,
                    'Aktivitas Fisik': p.aktivitasFisik,
                    'Konsumsi Alkohol': p.konsumsiAlkohol,
                    'Status Akhir': p.statusSaatIni,
                    'Catatan': p.catatan
                };
            });
        }
        
        // Jika data Lansia atau Statistik, gunakan currentData
        return currentData; 
    }
    
    // Fungsi untuk mengubah array data menjadi format CSV
    function convertToCSV(data) {
        if (data.length === 0) return '';
        
        // 1. Ambil Header
        const headers = Object.keys(data[0]);
        let csv = headers.join(',') + '\n';
        
        // 2. Ambil Baris Data
        data.forEach(row => {
            const values = headers.map(header => {
                let value = row[header];
                if (value === null || value === undefined) value = '';
                // Bersihkan nilai dari koma atau kutip ganda
                value = String(value).replace(/"/g, '""');
                if (value.includes(',')) value = `"${value}"`;
                return value;
            });
            csv += values.join(',') + '\n';
        });
        
        return csv;
    }

    window.downloadCSV = async function() {
        const jenis = jenisDataSelect.value;
        if (!jenis || currentData.length === 0) {
             alert('Mohon preview data terlebih dahulu atau pastikan data tidak kosong.');
             return;
        }

        // Ambil data terbaru dan terfilter sebelum export
        const dataToExport = await getExportData(jenis); 
        const csvString = convertToCSV(dataToExport);
        
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `${jenis}_laporan_${new Date().toLocaleDateString('id-ID')}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };
    
    // Fungsi Dummy untuk Download Excel
    document.getElementById('downloadExcel').addEventListener('click', function(e) {
        e.preventDefault();
        alert('Fitur Download Excel (.xls) memerlukan library JS eksternal atau backend server. Silakan gunakan Download CSV (yang dapat dibuka di Excel).');
    });
});