// =========================================================
// FILE: js/script.js (Dashboard Dinamis dengan Firebase)
// Tujuan: Mengambil data Lansia dan Pemeriksaan dari Firestore untuk metrik dan grafik.
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    
    // --- Pengecekan Firebase ---
    if (typeof db === 'undefined') {
        console.error("FIREBASE ERROR: Objek 'db' (Firestore) tidak terdefinisi.");
        // Set fallback loading message
        document.getElementById('totalLansiaCard').textContent = '...';
        return;
    }
    
    // --- 1. MENGHITUNG DAN MENAMPILKAN METRIK (CARDS & CHARTS) ---
    
    async function hitungDanTampilkanMetrik() {
        // Tampilkan loading state awal
        document.getElementById('totalLansiaCard').textContent = '...';
        
        try {
            // A. Ambil data Lansia dari Firestore
            const lansiaSnapshot = await db.collection('lansia').get();
            const daftarLansia = [];
            lansiaSnapshot.forEach(doc => {
                daftarLansia.push(doc.data());
            });

            // B. Ambil data Pemeriksaan dari Firestore
            const pemeriksaanSnapshot = await db.collection('pemeriksaan').get();
            const daftarPemeriksaan = [];
            pemeriksaanSnapshot.forEach(doc => {
                daftarPemeriksaan.push(doc.data());
            });


            // --- 1. Hitung Metrik Utama (CARDS) ---
            const totalLansia = daftarLansia.length;
            const totalPemeriksaan = daftarPemeriksaan.length;
            const lansiaAktif = totalLansia; 

            // --- 2. Hitung Status Kesehatan (untuk Cards & Doughnut Chart) ---
            let hipertensiCount = 0;
            let diabetesCount = 0;
            const statusCounts = {}; 

            daftarLansia.forEach(lansia => {
                const status = lansia.status || 'Normal';
                statusCounts[status] = (statusCounts[status] || 0) + 1;

                const statusLower = status.toLowerCase();
                if (statusLower.includes('hipertensi')) {
                    hipertensiCount++;
                }
                if (statusLower.includes('diabetes')) {
                    diabetesCount++;
                }
            });

            // --- 3. Tampilkan di Cards ---
            document.getElementById('totalLansiaCard').textContent = totalLansia;
            document.getElementById('lansiaAktifCard').textContent = lansiaAktif;
            document.getElementById('hipertensiCard').textContent = hipertensiCount;
            document.getElementById('diabetesCard').textContent = diabetesCount;

            // --- 4. Panggil fungsi untuk mengisi Chart ---
            renderDashboardCharts(statusCounts, daftarPemeriksaan);

        } catch (error) {
            console.error("Error mengambil data untuk Dashboard:", error);
            document.getElementById('totalLansiaCard').textContent = 'Error';
        }
    }

    // --- 2. LOGIKA UNTUK CHART ---
    
    function renderDashboardCharts(statusCounts, daftarPemeriksaan) {
        
        // --- GRAFIK 1: Tren Tekanan Darah (Menggunakan Data Nyata Pemeriksaan) ---
        
        const bpData = processBloodPressureData(daftarPemeriksaan);

        const ctx1 = document.getElementById('bloodPressureChart').getContext('2d');
        const bloodPressureChart = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: bpData.labels, // Tanggal/Bulan dari data pemeriksaan
                datasets: [{
                    label: 'TD Sistolik Rata-rata (mmHg)',
                    data: bpData.sistolik, 
                    borderColor: '#c62828', // Merah untuk Sistolik
                    backgroundColor: 'rgba(198, 40, 40, 0.1)',
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'TD Diastolik Rata-rata (mmHg)',
                    data: bpData.diastolik, 
                    borderColor: '#0d6efd', // Biru untuk Diastolik
                    backgroundColor: 'rgba(13, 110, 253, 0.1)',
                    tension: 0.4,
                    fill: false
                }]
            },
            options: { 
                responsive: true,
                maintainAspectRatio: false, 
                scales: {
                    y: {
                        min: 60, // Sesuaikan skala y agar grafik TD lebih representatif
                        max: 180,
                        title: { display: true, text: 'Tekanan Darah (mmHg)' }
                    },
                    x: {
                        display: true,
                        title: { display: true, text: 'Tanggal Pemeriksaan' }
                    }
                },
                plugins: {
                    title: { display: true, text: 'Tren Tekanan Darah' }
                }
            }
        });

        // --- GRAFIK 2: Distribusi Status Lansia (Data dari Firestore) ---
        
        const labels = Object.keys(statusCounts);
        const data = Object.values(statusCounts);

        const backgroundColors = labels.map(label => {
            if (label.toLowerCase().includes('hipertensi')) return '#c62828';
            if (label.toLowerCase().includes('diabetes')) return '#6a1b9a';
            if (label.toLowerCase().includes('normal')) return '#2e7d32';
            return '#0d6efd'; 
        });

        const ctx2 = document.getElementById('statusChart').getContext('2d');
        const statusChart = new Chart(ctx2, {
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
                maintainAspectRatio: false,
                plugins: { 
                    legend: { position: 'bottom' },
                    title: { display: true, text: 'Distribusi Status Lansia' }
                } 
            }
        });
    }
    
    // --- UTILITY KHUSUS: MEMPROSES DATA TEKANAN DARAH ---
    function processBloodPressureData(pemeriksaanData) {
        if (!pemeriksaanData || pemeriksaanData.length === 0) {
            return { labels: ['Jan'], sistolik: [120], diastolik: [80] }; // Data simulasi jika kosong
        }
        
        // 1. Kelompokkan data berdasarkan tanggal
        const groupedByDate = {};
        pemeriksaanData.forEach(p => {
            // Ambil tanggal dalam format YYYY-MM-DD
            const dateKey = p.tanggal; 
            
            if (p.tekananDarahSistolik && p.tekananDarahDiastolik) {
                if (!groupedByDate[dateKey]) {
                    groupedByDate[dateKey] = { totalSistolik: 0, totalDiastolik: 0, count: 0 };
                }
                groupedByDate[dateKey].totalSistolik += p.tekananDarahSistolik;
                groupedByDate[dateKey].totalDiastolik += p.tekananDarahDiastolik;
                groupedByDate[dateKey].count++;
            }
        });
        
        // 2. Hitung rata-rata dan siapkan untuk Chart.js
        const labels = Object.keys(groupedByDate).sort(); // Urutkan tanggal
        const sistolikAvg = [];
        const diastolikAvg = [];
        
        labels.forEach(dateKey => {
            const group = groupedByDate[dateKey];
            sistolikAvg.push(Math.round(group.totalSistolik / group.count));
            diastolikAvg.push(Math.round(group.totalDiastolik / group.count));
        });

        // Jika data terlalu banyak, mungkin perlu di-resample per minggu/bulan di aplikasi nyata
        
        return { 
            labels: labels, 
            sistolik: sistolikAvg, 
            diastolik: diastolikAvg 
        };
    }

    // Jalankan semua fungsi saat halaman dimuat
    hitungDanTampilkanMetrik();
});