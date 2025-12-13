// =========================================================
// FILE: js/script.js (Dashboard Dinamis dengan Firebase)
// Tujuan: Mengambil data Lansia dan Pemeriksaan dari Firestore untuk metrik dan grafik.
// =========================================================

// --- PENTING: IMPORT MODUL FIREBASE DARI FILE KONFIGURASI ---
import { db } from './firebase-config.js'; 

document.addEventListener('DOMContentLoaded', function() {
    
    // --- HAPUS Pengecekan Global 'db' yang Lama ---
    if (!db) {
        console.error("FIREBASE ERROR: Objek 'db' (Firestore) tidak terdefinisi.");
        // Set fallback loading message
        const cardEl = document.querySelector('.card.blue h3 + p'); // Cari elemen p di dalam card blue
        if (cardEl) cardEl.textContent = '...';
        return;
    }
    
    // --- 1. MENGHITUNG DAN MENAMPILKAN METRIK (CARDS & CHARTS) ---
    
    async function hitungDanTampilkanMetrik() {
        // Tampilkan loading state awal
        const totalLansiaCard = document.querySelector('.card.blue p');
        if (totalLansiaCard) totalLansiaCard.textContent = '...';
        
        try {
            // A. Ambil data Lansia dari Firestore (Menggunakan db dari import)
            const lansiaSnapshot = await db.collection('lansia').get();
            const daftarLansia = [];
            lansiaSnapshot.forEach(doc => {
                daftarLansia.push(doc.data());
            });

            // B. Ambil data Pemeriksaan dari Firestore (Menggunakan db dari import)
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
            
            // --- 3. Tampilkan di Cards (Menggunakan query selector yang lebih robust) ---
            // Asumsi: Urutan card sama dengan urutan di index.html (Total Lansia, Lansia Aktif, Hipertensi, Diabetes)
            const cardElements = document.querySelectorAll('.cards p'); 
            if (cardElements[0]) cardElements[0].textContent = totalLansia;
            if (cardElements[1]) cardElements[1].textContent = lansiaAktif;
            if (cardElements[2]) cardElements[2].textContent = hipertensiCount;
            if (cardElements[3]) cardElements[3].textContent = diabetesCount;

            // --- 4. Panggil fungsi untuk mengisi Chart ---
            renderDashboardCharts(statusCounts, daftarPemeriksaan);

        } catch (error) {
            console.error("Error mengambil data untuk Dashboard:", error);
            const totalLansiaCard = document.querySelector('.card.blue p');
            if (totalLansiaCard) totalLansiaCard.textContent = 'Error';
        }
    }

    // --- 2. LOGIKA UNTUK CHART (TIDAK ADA PERUBAHAN) ---
    function renderDashboardCharts(statusCounts, daftarPemeriksaan) {
        // ... (Logika Chart.js Anda tetap sama)
        
        // --- GRAFIK 1: Tren Tekanan Darah ---
        const bpData = processBloodPressureData(daftarPemeriksaan);
        const ctx1 = document.getElementById('bloodPressureChart').getContext('2d');
        const bloodPressureChart = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: bpData.labels, 
                datasets: [{
                    label: 'TD Sistolik Rata-rata (mmHg)',
                    data: bpData.sistolik, 
                    borderColor: '#c62828', 
                    backgroundColor: 'rgba(198, 40, 40, 0.1)',
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'TD Diastolik Rata-rata (mmHg)',
                    data: bpData.diastolik, 
                    borderColor: '#0d6efd', 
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
                        min: 60, 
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

        // --- GRAFIK 2: Distribusi Status Lansia ---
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
    
    // --- UTILITY KHUSUS: MEMPROSES DATA TEKANAN DARAH (TIDAK ADA PERUBAHAN) ---
    function processBloodPressureData(pemeriksaanData) {
        if (!pemeriksaanData || pemeriksaanData.length === 0) {
            return { labels: ['Jan'], sistolik: [120], diastolik: [80] }; 
        }
        
        // 1. Kelompokkan data berdasarkan tanggal
        const groupedByDate = {};
        pemeriksaanData.forEach(p => {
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
        const labels = Object.keys(groupedByDate).sort(); 
        const sistolikAvg = [];
        const diastolikAvg = [];
        
        labels.forEach(dateKey => {
            const group = groupedByDate[dateKey];
            sistolikAvg.push(Math.round(group.totalSistolik / group.count));
            diastolikAvg.push(Math.round(group.totalDiastolik / group.count));
        });
        
        return { 
            labels: labels, 
            sistolik: sistolikAvg, 
            diastolik: diastolikAvg 
        };
    }

    // Jalankan semua fungsi saat halaman dimuat
    hitungDanTampilkanMetrik();
});