// =========================================================
// FILE: js/index.js (IMPROVED VERSION)
// Tujuan: Menampilkan ringkasan statistik dan data terbaru di halaman Dashboard.
// Update: Disesuaikan dengan style.css yang baru + improved UX
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Memastikan Firebase tersedia
    if (typeof window.db === 'undefined' || typeof window.auth === 'undefined') {
        console.error("FIREBASE ERROR: Firestore atau Auth tidak terdefinisi.");
        showFirebaseError();
        return;
    }

    console.log('🚀 Dashboard loading...');

    const db = window.db;

    // Referensi elemen DOM
    const totalLansiaEl = document.getElementById('totalLansia');
    const lansiaAktifEl = document.getElementById('lansiaAktif');
    const kasusHipertensiEl = document.getElementById('kasusHipertensi');
    const kasusDiabetesEl = document.getElementById('kasusDiabetes');
    const userNameDisplayEl = document.getElementById('userNameDisplay');

    // Update nama user jika login
    window.auth.onAuthStateChanged(user => {
        if (user && userNameDisplayEl) {
            const displayName = user.displayName || user.email.split('@')[0];
            userNameDisplayEl.textContent = displayName;
            console.log(`👤 User logged in: ${displayName}`);
        }
    });

    // --- FUNGSI UTAMA: Load Dashboard Data ---
    async function loadDashboardData() {
        try {
            console.log('📊 Mengambil data dari Firestore...');

            // Tampilkan loading dengan spinner
            showLoading();

            // Ambil data lansia dan pemeriksaan secara paralel
            const [lansiaSnapshot, pemeriksaanSnapshot] = await Promise.all([
                db.collection('lansia').get(),
                db.collection('pemeriksaan').orderBy('createdAt', 'desc').limit(100).get()
            ]);

            if (lansiaSnapshot.empty) {
                console.log('⚠️ Tidak ada data lansia di Firestore');
                updateStatCards(0, 0, 0, 0);
                updateCharts([], []);
                return;
            }

            const allLansia = [];
            lansiaSnapshot.forEach(doc => {
                allLansia.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            const allPemeriksaan = [];
            pemeriksaanSnapshot.forEach(doc => {
                allPemeriksaan.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            console.log(`✅ Berhasil memuat ${allLansia.length} lansia dan ${allPemeriksaan.length} pemeriksaan`);

            // Hitung statistik
            const stats = calculateStatistics(allLansia);

            // Update kartu statistik dengan animasi
            updateStatCards(
                stats.totalLansia,
                stats.lansiaAktif,
                stats.kasusHipertensi,
                stats.kasusDiabetes
            );

            // Update charts
            updateCharts(allLansia, allPemeriksaan);

        } catch (error) {
            console.error('❌ Error memuat data dashboard:', error);
            showError(error.message);
        }
    }

    // --- FUNGSI: Show Loading State ---
    function showLoading() {
        const spinner = '<i class="fas fa-spinner fa-spin"></i>';
        if (totalLansiaEl) totalLansiaEl.innerHTML = spinner;
        if (lansiaAktifEl) lansiaAktifEl.innerHTML = spinner;
        if (kasusHipertensiEl) kasusHipertensiEl.innerHTML = spinner;
        if (kasusDiabetesEl) kasusDiabetesEl.innerHTML = spinner;
    }

    // --- FUNGSI: Show Error State ---
    function showError(message) {
        const errorIcon = '<i class="fas fa-exclamation-triangle"></i>';
        if (totalLansiaEl) totalLansiaEl.innerHTML = errorIcon;
        if (lansiaAktifEl) lansiaAktifEl.innerHTML = errorIcon;
        if (kasusHipertensiEl) kasusHipertensiEl.innerHTML = errorIcon;
        if (kasusDiabetesEl) kasusDiabetesEl.innerHTML = errorIcon;
        
        console.error('Dashboard Error:', message);
    }

    // --- FUNGSI: Show Firebase Error ---
    function showFirebaseError() {
        const cards = document.querySelectorAll('.card p');
        cards.forEach(card => {
            card.innerHTML = '<i class="fas fa-exclamation-circle"></i>';
            card.style.color = '#ef4444';
        });
    }

    // --- FUNGSI: Hitung Statistik ---
    function calculateStatistics(dataLansia) {
        const totalLansia = dataLansia.length;

        // Hitung lansia aktif (yang terdaftar dalam 12 bulan terakhir)
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

        const lansiaAktif = dataLansia.filter(lansia => {
            if (lansia.createdAt && lansia.createdAt.toDate) {
                return lansia.createdAt.toDate() >= oneYearAgo;
            }
            return true; // Jika tidak ada tanggal, anggap aktif
        }).length;

        // Hitung kasus berdasarkan status
        const kasusHipertensi = dataLansia.filter(l => {
            const status = (l.status || '').toLowerCase();
            return status.includes('hipertensi') || status.includes('hypertension') || status.includes('darah tinggi');
        }).length;

        const kasusDiabetes = dataLansia.filter(l => {
            const status = (l.status || '').toLowerCase();
            return status.includes('diabetes') || status.includes('gula');
        }).length;

        return {
            totalLansia,
            lansiaAktif: lansiaAktif || totalLansia, // Default semua aktif jika tidak ada data createdAt
            kasusHipertensi,
            kasusDiabetes
        };
    }

    // --- FUNGSI: Update Kartu Statistik dengan Animasi ---
    function updateStatCards(total, aktif, hipertensi, diabetes) {
        animateValue(totalLansiaEl, 0, total, 1200);
        animateValue(lansiaAktifEl, 0, aktif, 1200);
        animateValue(kasusHipertensiEl, 0, hipertensi, 1200);
        animateValue(kasusDiabetesEl, 0, diabetes, 1200);
    }

    // --- FUNGSI: Animasi Count-Up ---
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

    // --- FUNGSI: Update Charts ---
    function updateCharts(dataLansia, dataPemeriksaan) {
        updateDistribusiChart(dataLansia);
        updateTrenTekananDarah(dataPemeriksaan);
    }

    // --- FUNGSI: Chart Distribusi Status ---
    function updateDistribusiChart(dataLansia) {
        const chartCanvas = document.getElementById('statusChart');
        if (!chartCanvas) {
            console.log('⚠️ Canvas statusChart tidak ditemukan');
            return;
        }

        // Hitung distribusi status
        const distribusi = {};
        dataLansia.forEach(lansia => {
            const status = lansia.status || 'Normal';
            // Normalisasi status
            let statusKey = status;
            if (status.toLowerCase().includes('hipertensi')) statusKey = 'Hipertensi';
            else if (status.toLowerCase().includes('diabetes')) statusKey = 'Diabetes';
            else if (status.toLowerCase().includes('kolesterol')) statusKey = 'Kolesterol Tinggi';
            else if (status.toLowerCase().includes('obesitas')) statusKey = 'Obesitas';
            else if (status.toLowerCase().includes('normal')) statusKey = 'Normal';
            
            distribusi[statusKey] = (distribusi[statusKey] || 0) + 1;
        });

        const labels = Object.keys(distribusi);
        const data = Object.values(distribusi);
        
        // Warna yang konsisten dengan style
        const colorMap = {
            'Normal': '#1cc88a',
            'Hipertensi': '#f6c23e',
            'Diabetes': '#e74a3b',
            'Kolesterol Tinggi': '#36b9cc',
            'Obesitas': '#858796'
        };
        
        const colors = labels.map(label => colorMap[label] || '#4e73df');

        // Hapus chart lama
        if (window.chartDistribusi) {
            window.chartDistribusi.destroy();
        }

        // Buat chart baru
        const ctx = chartCanvas.getContext('2d');
        window.chartDistribusi = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 3,
                    borderColor: '#ffffff',
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: { size: 13 },
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value} lansia (${percentage}%)`;
                            }
                        },
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        titleFont: { size: 14, weight: 'bold' },
                        bodyFont: { size: 13 }
                    }
                }
            }
        });

        console.log('✅ Chart distribusi status berhasil dibuat');
    }

    // --- FUNGSI: Chart Tren Tekanan Darah ---
    function updateTrenTekananDarah(dataPemeriksaan) {
        const chartCanvas = document.getElementById('bloodPressureChart');
        if (!chartCanvas) {
            console.log('⚠️ Canvas bloodPressureChart tidak ditemukan');
            return;
        }

        // Jika tidak ada data pemeriksaan, gunakan data dummy
        let trendData;
        if (dataPemeriksaan.length === 0) {
            trendData = generateDummyTrendData();
        } else {
            trendData = processTrendData(dataPemeriksaan);
        }

        // Hapus chart lama
        if (window.chartTren) {
            window.chartTren.destroy();
        }

        // Buat chart baru
        const ctx = chartCanvas.getContext('2d');
        window.chartTren = new Chart(ctx, {
            type: 'line',
            data: {
                labels: trendData.labels,
                datasets: [
                    {
                        label: 'Sistolik (mmHg)',
                        data: trendData.sistolik,
                        borderColor: '#e74a3b',
                        backgroundColor: 'rgba(231, 74, 59, 0.1)',
                        tension: 0.4,
                        fill: true,
                        borderWidth: 3,
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        pointBackgroundColor: '#e74a3b',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    },
                    {
                        label: 'Diastolik (mmHg)',
                        data: trendData.diastolik,
                        borderColor: '#4e73df',
                        backgroundColor: 'rgba(78, 115, 223, 0.1)',
                        tension: 0.4,
                        fill: true,
                        borderWidth: 3,
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        pointBackgroundColor: '#4e73df',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            padding: 15,
                            font: { size: 13 },
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        titleFont: { size: 14, weight: 'bold' },
                        bodyFont: { size: 13 }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        min: 60,
                        max: 180,
                        ticks: {
                            stepSize: 20,
                            font: { size: 12 }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    x: {
                        ticks: {
                            font: { size: 12 }
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });

        console.log('✅ Chart tren tekanan darah berhasil dibuat');
    }

    // --- FUNGSI: Proses Data Tren dari Pemeriksaan Real ---
    function processTrendData(dataPemeriksaan) {
        // Ambil 12 bulan terakhir
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const currentMonth = new Date().getMonth();
        
        // Buat array 12 bulan terakhir
        const labels = [];
        for (let i = 11; i >= 0; i--) {
            const monthIndex = (currentMonth - i + 12) % 12;
            labels.push(months[monthIndex]);
        }

        // Hitung rata-rata sistolik dan diastolik per bulan
        const sistolikData = new Array(12).fill(0);
        const diastolikData = new Array(12).fill(0);
        const counts = new Array(12).fill(0);

        dataPemeriksaan.forEach(p => {
            if (p.createdAt && p.sistolik && p.diastolik) {
                const date = p.createdAt.toDate();
                const monthsDiff = (new Date().getFullYear() - date.getFullYear()) * 12 + 
                                  (new Date().getMonth() - date.getMonth());
                
                if (monthsDiff >= 0 && monthsDiff < 12) {
                    const index = 11 - monthsDiff;
                    sistolikData[index] += parseInt(p.sistolik) || 0;
                    diastolikData[index] += parseInt(p.diastolik) || 0;
                    counts[index]++;
                }
            }
        });

        // Hitung rata-rata
        for (let i = 0; i < 12; i++) {
            if (counts[i] > 0) {
                sistolikData[i] = Math.round(sistolikData[i] / counts[i]);
                diastolikData[i] = Math.round(diastolikData[i] / counts[i]);
            } else {
                // Jika tidak ada data, gunakan nilai sebelumnya atau default
                sistolikData[i] = i > 0 ? sistolikData[i-1] : 120;
                diastolikData[i] = i > 0 ? diastolikData[i-1] : 80;
            }
        }

        return {
            labels: labels,
            sistolik: sistolikData,
            diastolik: diastolikData
        };
    }

    // --- FUNGSI: Generate Data Dummy ---
    function generateDummyTrendData() {
        const currentMonth = new Date().getMonth();
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        
        const labels = [];
        for (let i = 11; i >= 0; i--) {
            const monthIndex = (currentMonth - i + 12) % 12;
            labels.push(months[monthIndex]);
        }
        
        const sistolik = [125, 128, 122, 130, 127, 125, 128, 126, 124, 127, 125, 123];
        const diastolik = [82, 85, 80, 88, 84, 82, 85, 83, 81, 84, 82, 80];

        return {
            labels: labels,
            sistolik: sistolik,
            diastolik: diastolik
        };
    }

    // --- REAL-TIME LISTENER ---
    db.collection('lansia').onSnapshot(() => {
        console.log('🔄 Data lansia berubah, memuat ulang dashboard...');
        loadDashboardData();
    }, error => {
        console.error('❌ Error realtime listener:', error);
    });

    // --- JALANKAN FUNGSI UTAMA ---
    loadDashboardData();
});