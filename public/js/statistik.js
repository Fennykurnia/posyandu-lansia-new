// =========================================================
// FILE: js/statistik.js 
// Tujuan: Mengambil data Lansia dari Firestore untuk metrik dan grafik.
// Status: [FINAL] Menggabungkan calculateAge untuk mengatasi error 404 utils.js
// =========================================================

// --- FUNGSI HELPER: Calculate Age (Digabungkan) ---
function calculateAge(dateString) {
    if (!dateString) return 0;
    
    // Asumsi format dateString adalah YYYY-MM-DD
    const today = new Date();
    const birthDate = new Date(dateString);

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}


document.addEventListener('DOMContentLoaded', async function() {
    // Pastikan semua dependency sudah dimuat (tanpa utils.js)
    if (typeof window.db === 'undefined' || typeof Chart === 'undefined') {
        console.error("FIREBASE ERROR: 'db' atau Chart.js tidak terdefinisi.");
        return;
    }

    try {
        // --- FUNGSI UTAMA: HITUNG SEMUA METRIK DARI DATA MENTAH ---
        const metrikData = await hitungSemuaMetrik();

        if (metrikData.totalLansia === 0) {
            console.log("Tidak ada data lansia untuk ditampilkan statistiknya.");
            tampilkanPesanKosong();
            return; 
        }

        // 1. Render Summary Cards
        renderSummaryCards(metrikData);

        // 2. Render Charts
        renderUsiaChart(metrikData.usiaGroups);
        renderGenderChart(metrikData.genderCounts);
        renderRisikoPtmChart(metrikData.risikoPtmCounts);
        
        // 3. Render Detail Table
        renderRisikoTable(metrikData.risikoPtmCounts, metrikData.totalLansia);

    } catch (error) {
        console.error("❌ Error saat memuat data statistik:", error);
        tampilkanError();
    }
});

// =========================================================
//     FUNGSI UTAMA PENGHITUNGAN DATA MENTAH
// =========================================================

async function hitungSemuaMetrik() {
    const db = window.db;

    // Ambil data Lansia
    const lansiaSnapshot = await db.collection('lansia').get();

    const daftarLansia = [];
    lansiaSnapshot.forEach(doc => daftarLansia.push(doc.data()));

    const totalLansia = daftarLansia.length;

    // Inisialisasi penghitung
    let totalUmur = 0;
    let lansiaRisti = 0; 
    let lansiaKeterbatasanGerak = 0;
    const usiaGroups = { '60-69': 0, '70-79': 0, '80+': 0 };
    const genderCounts = { 'Laki-laki': 0, 'Perempuan': 0 };
    
    const risikoPtmCounts = {
        'Hipertensi': 0, 
        'Diabetes': 0, 
        'Kolesterol Tinggi': 0, 
        'Kekurangan Fisik': 0,
    };
    
    daftarLansia.forEach(lansia => {
        // --- 1. Hitung Umur dan Kelompok Usia ---
        // Menggunakan fungsi calculateAge yang baru digabungkan
        const umur = lansia.umur || calculateAge(lansia.tglLahir); 
        if (typeof umur === 'number' && umur > 0) {
            totalUmur += umur;
            if (umur >= 60 && umur <= 69) usiaGroups['60-69']++;
            else if (umur >= 70 && umur <= 79) usiaGroups['70-79']++;
            else if (umur >= 80) usiaGroups['80+']++;
        }

        // --- 2. Hitung Jenis Kelamin ---
        const jk = lansia.jenisKelamin;
        if (jk === 'Laki-laki') genderCounts['Laki-laki']++;
        else if (jk === 'Perempuan') genderCounts['Perempuan']++;

        // --- 3. Hitung Status PTM, Keterbatasan, dan Risiko Tinggi ---
        const statusLower = (lansia.status || '').toLowerCase();
        let isRisti = false;

        // Deteksi PTM Spesifik
        if (statusLower.includes('hipertensi') || statusLower.includes('hypertension')) {
            risikoPtmCounts['Hipertensi']++;
            isRisti = true;
        }
        if (statusLower.includes('diabetes')) {
            risikoPtmCounts['Diabetes']++;
            isRisti = true;
        }
        if (statusLower.includes('kolesterol')) {
            risikoPtmCounts['Kolesterol Tinggi']++;
            isRisti = true;
        }
        if (statusLower.includes('kekurangan fisik')) {
            risikoPtmCounts['Kekurangan Fisik']++;
            isRisti = true;
        }
        
        // Deteksi Keterbatasan Gerak
        if (statusLower.includes('keterbatasan gerak')) {
            lansiaKeterbatasanGerak++;
            isRisti = true; 
        }
        
        // Periksa apakah lansia adalah Risti 
        if (isRisti || statusLower.includes('risiko tinggi')) {
             lansiaRisti++;
        }
    });
    
    const rataRataUsia = totalLansia > 0 ? (totalUmur / totalLansia).toFixed(1) : 0;

    return { 
        daftarLansia, 
        totalLansia, 
        usiaGroups, 
        genderCounts, 
        risikoPtmCounts,
        lansiaRisti,
        lansiaKeterbatasanGerak,
        rataRataUsia
    };
}


// =========================================================
//     FUNGSI RENDER DASHBOARD (TIDAK BERUBAH)
// =========================================================

function renderSummaryCards(metrikData) {
    // Update kartu ringkasan di HTML
    document.getElementById('totalLansia').textContent = metrikData.totalLansia;
    document.getElementById('lansiaRisti').textContent = metrikData.lansiaRisti;
    document.getElementById('rataRataUsia').textContent = `${metrikData.rataRataUsia} Tahun`;
    document.getElementById('lansiaKeterbatasanGerak').textContent = metrikData.lansiaKeterbatasanGerak;
}


// --- 1. Sebaran Usia ---
function renderUsiaChart(usiaGroups) {
    const labels = Object.keys(usiaGroups);
    const data = Object.values(usiaGroups);

    const ctx = document.getElementById('usiaChart');
    if (!ctx) return; 

    new Chart(ctx, {
        type: 'bar',
        data: { 
            labels: labels, 
            datasets: [{ 
                label: 'Jumlah Lansia', 
                data: data, 
                backgroundColor: ['#4e73df', '#1cc88a', '#f6c23e'],
                borderColor: ['#2e59d9', '#17a673', '#f4b619'],
                borderWidth: 2
            }] 
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { 
                y: { 
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                } 
            },
            plugins: { 
                legend: { display: false }, 
                title: { 
                    display: false
                } 
            }
        }
    });
}

// --- 2. Jenis Kelamin ---
function renderGenderChart(genderCounts) {
    const labels = Object.keys(genderCounts);
    const data = Object.values(genderCounts);

    const ctx = document.getElementById('genderChart');
    if (!ctx) return; 

    new Chart(ctx, {
        type: 'doughnut',
        data: { 
            labels: labels, 
            datasets: [{ 
                data: data, 
                backgroundColor: ['#4e73df', '#e74a3b'],
                borderWidth: 3,
                borderColor: '#fff'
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
                        font: {
                            size: 13
                        }
                    }
                }
            } 
        }
    });
}

// --- 3. Risiko PTM ---
function renderRisikoPtmChart(risikoPtmCounts) {
    // Filter hanya label yang memiliki kasus > 0
    const labels = Object.keys(risikoPtmCounts).filter(k => risikoPtmCounts[k] > 0);
    const data = labels.map(k => risikoPtmCounts[k]);
    
    // Warna yang lebih konsisten
    const backgroundColors = labels.map(label => {
        if (label.includes('Hipertensi')) return '#e74a3b';
        if (label.includes('Diabetes')) return '#f6c23e';
        if (label.includes('Kolesterol')) return '#36b9cc';
        if (label.includes('Kekurangan')) return '#858796';
        return '#4e73df';
    });

    const ctx = document.getElementById('risikoPtmChart');
    if (!ctx) return; 

    new Chart(ctx, {
        type: 'bar',
        data: { 
            labels: labels, 
            datasets: [{ 
                label: 'Jumlah Kasus', 
                data: data, 
                backgroundColor: backgroundColors,
                borderWidth: 2,
                borderColor: backgroundColors.map(c => c)
            }] 
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            indexAxis: 'y', // Mengubah menjadi bar horizontal
            scales: { 
                x: { // Skala sumbu x (horizontal)
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                } 
            },
            plugins: { 
                legend: { display: false }
            }
        }
    });
}

// --- 4. Detail Table ---
function renderRisikoTable(risikoPtmCounts, totalLansia) {
    const tableBody = document.getElementById('risikoTableBody');
    if (!tableBody) return;

    let html = '';
    const entries = Object.entries(risikoPtmCounts).filter(([, count]) => count > 0);
    
    if (entries.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: #666;">Tidak ada kasus risiko PTM terdeteksi.</td></tr>`;
        return;
    }
    
    entries.sort((a, b) => b[1] - a[1]);

    entries.forEach(([faktor, jumlah]) => {
        if (totalLansia > 0) {
            const persentase = ((jumlah / totalLansia) * 100).toFixed(1);
            html += `
                <tr>
                    <td style="text-align: left; padding-left: 15px;">${faktor}</td>
                    <td>${jumlah}</td>
                    <td><strong>${persentase}%</strong></td>
                </tr>
            `;
        }
    });

    tableBody.innerHTML = html;
}

// --- FUNGSI HELPER (TIDAK BERUBAH) ---
function tampilkanPesanKosong() {
    document.getElementById('totalLansia').textContent = '0';
    document.getElementById('lansiaRisti').textContent = '0';
    document.getElementById('rataRataUsia').textContent = '0 Tahun';
    document.getElementById('lansiaKeterbatasanGerak').textContent = '0';
    document.getElementById('risikoTableBody').innerHTML = 
        `<tr><td colspan="3" style="text-align: center; color: #666;">Belum ada data lansia terdaftar.</td></tr>`;
}

function tampilkanError() {
    document.querySelectorAll('.summary-number').forEach(el => el.textContent = 'ERROR');
    document.getElementById('rataRataUsia').textContent = 'ERROR';
    document.getElementById('risikoTableBody').innerHTML = 
        `<tr><td colspan="3" style="text-align: center; color: #e74a3b;">Gagal memuat data. Silakan refresh halaman.</td></tr>`;
}