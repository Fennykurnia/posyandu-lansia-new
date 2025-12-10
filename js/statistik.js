// =========================================================
// FILE: js/statistik.js
// Tujuan: Memperbaiki opsi Chart.js agar grafik tidak meluber
// =========================================================

document.addEventListener('DOMContentLoaded', function() {

    // --- UTILITY FUNCTIONS ---

    function getLansiaData() {
        return JSON.parse(localStorage.getItem('daftarLansia')) || [];
    }

    function getPemeriksaanData() {
        return JSON.parse(localStorage.getItem('daftarPemeriksaan')) || [];
    }
    
    // --- 1. MENGHITUNG METRIK UNTUK CARDS ---

    function hitungMetrik() {
        const daftarLansia = getLansiaData();
        const daftarPemeriksaan = getPemeriksaanData();

        const totalLansia = daftarLansia.length;
        const totalPemeriksaan = daftarPemeriksaan.length;

        // Menghitung kasus hipertensi dan diabetes berdasarkan status terakhir di daftarLansia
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

        // Menampilkan hasil di cards
        document.getElementById('totalLansia').textContent = totalLansia;
        document.getElementById('totalPemeriksaan').textContent = totalPemeriksaan;
        document.getElementById('kasusHipertensi').textContent = hipertensiCount;
        document.getElementById('kasusDiabetes').textContent = diabetesCount;

        // Mengembalikan data untuk Chart
        return { daftarLansia, daftarPemeriksaan, totalLansia };
    }

    const { daftarLansia, daftarPemeriksaan, totalLansia } = hitungMetrik();

    // Jika tidak ada data lansia, hentikan proses Chart
    if (totalLansia === 0) return;

    // --- 2. GRAFIK 1: DISTRIBUSI STATUS KESEHATAN (Doughnut Chart) ---
    
    function renderStatusKesehatanChart() {
        const statusCounts = {};
        
        // Menghitung jumlah lansia per status
        daftarLansia.forEach(lansia => {
            const status = lansia.status || 'Tidak Diketahui';
            statusCounts[status] = (statusCounts[status] || 0) + 1;
        });

        const labels = Object.keys(statusCounts);
        const data = Object.values(statusCounts);

        const backgroundColors = labels.map(label => {
            if (label.toLowerCase().includes('hipertensi')) return '#c62828'; // Merah
            if (label.toLowerCase().includes('diabetes')) return '#6a1b9a';  // Ungu
            if (label.toLowerCase().includes('normal')) return '#2e7d32';    // Hijau
            return '#0d6efd'; // Biru (Default/Lainnya)
        });

        new Chart(document.getElementById('statusKesehatanChart'), {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColors
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false, // <<< KUNCI PERBAIKAN UKURAN
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: true,
                        text: 'Distribusi Status Lansia Terakhir'
                    }
                }
            }
        });
        
    }

    // --- 3. GRAFIK 2: TREN KUNJUNGAN BULANAN (Bar Chart) ---
    
    function renderKunjunganBulananChart() {
        const kunjunganBulan = {};
        
        // Hitung kunjungan berdasarkan bulan dari data pemeriksaan
        daftarPemeriksaan.forEach(pemeriksaan => {
            if (pemeriksaan.tanggal) {
                // Format: YYYY-MM-DD
                const [year, month] = pemeriksaan.tanggal.split('-');
                const label = `${year}-${month}`; // Misalnya: 2025-12
                kunjunganBulan[label] = (kunjunganBulan[label] || 0) + 1;
            }
        });
        
        // Urutkan data berdasarkan bulan
        const sortedLabels = Object.keys(kunjunganBulan).sort();
        const sortedData = sortedLabels.map(label => kunjunganBulan[label]);

        // Ubah format label menjadi nama bulan yang lebih mudah dibaca
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
        const readableLabels = sortedLabels.map(label => {
            const [year, month] = label.split('-');
            return `${monthNames[parseInt(month) - 1]} ${year}`;
        });

        new Chart(document.getElementById('kunjunganBulananChart'), {
            type: 'bar',
            data: {
                labels: readableLabels,
                datasets: [{
                    label: 'Jumlah Kunjungan',
                    data: sortedData,
                    backgroundColor: '#004d40',
                    borderColor: '#004d40',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false, // <<< KUNCI PERBAIKAN UKURAN
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Frekuensi Kunjungan'
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Jumlah Pemeriksaan per Bulan'
                    }
                }
            }
        });
    }

    // --- JALANKAN SEMUA FUNGSI RENDERING ---
    renderStatusKesehatanChart();
    renderKunjunganBulananChart();
});