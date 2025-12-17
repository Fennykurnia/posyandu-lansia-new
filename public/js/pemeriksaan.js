// =========================================================
// FILE: js/pemeriksaan.js (IMPROVED VERSION)
// Tujuan: Menangani form pemeriksaan lansia dengan auto-calculate status
// Update: Disesuaikan dengan style.css dan struktur yang konsisten
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Memastikan Firebase tersedia
    if (typeof window.db === 'undefined' || typeof window.auth === 'undefined') {
        console.error("FIREBASE ERROR: Auth atau Firestore tidak terdefinisi.");
        showFirebaseError();
        return;
    }

    console.log('🚀 Form Pemeriksaan loading...');

    const db = window.db;
    const FieldValue = firebase.firestore.FieldValue;

    // Referensi elemen DOM
    const formPemeriksaan = document.getElementById('formPemeriksaan');
    const searchInput = document.getElementById('searchNikName');
    const lookupResults = document.getElementById('lookupResults');
    const dataLansiaDisplay = document.getElementById('dataLansiaDisplay');
    
    // State
    let selectedLansiaId = null;
    let selectedLansiaData = null;
    let lansiaDataCache = [];

    // Set tanggal hari ini sebagai default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('tanggal').value = today;

    // --- UTILITY FUNCTIONS ---

    function showFirebaseError() {
        alert('❌ Firebase belum siap. Silakan refresh halaman.');
    }
    
    function calculateBMI(weight, height) {
        if (!weight || !height) return null;
        const heightInMeters = height / 100;
        return (weight / (heightInMeters * heightInMeters)).toFixed(1);
    }

    function calculateStatus(sistolik, diastolik, gulaDarah, kolesterol) {
        let conditions = [];

        // 1. Hipertensi: Sistolik >= 140 OR Diastolik >= 90
        if (sistolik >= 140 || diastolik >= 90) {
            conditions.push('Hipertensi');
        }

        // 2. Diabetes/Pradiabetes
        if (gulaDarah >= 200) {
            conditions.push('Diabetes');
        } else if (gulaDarah >= 140 && gulaDarah < 200) {
            conditions.push('Pradiabetes');
        } 

        // 3. Hiperkolesterol: Kolesterol Total >= 240
        if (kolesterol >= 240) {
            conditions.push('Hiperkolesterol');
        }

        // Prioritas Status
        if (conditions.includes('Diabetes')) return 'Diabetes';
        if (conditions.includes('Hipertensi') && conditions.includes('Hiperkolesterol')) return 'Perlu Rujukan';
        if (conditions.includes('Hipertensi')) return 'Hipertensi';
        if (conditions.includes('Hiperkolesterol')) return 'Hiperkolesterol';
        if (conditions.includes('Pradiabetes')) return 'Pradiabetes';

        return 'Normal';
    }

    // --- 1. MUAT DATA LANSIA ---
    async function loadLansiaData() {
        try {
            console.log('📊 Mengambil data lansia dari Firestore...');
            
            const snapshot = await db.collection('lansia').orderBy('nama').get();
            lansiaDataCache = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            console.log(`✅ Berhasil memuat ${lansiaDataCache.length} data lansia`);
        } catch (error) {
            console.error("❌ Error loading lansia data:", error);
            alert("Gagal memuat data lansia. Periksa koneksi Firebase.");
        }
    }
    loadLansiaData();

    // --- 2. SEARCH & SELECT LANSIA ---
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase().trim();
            lookupResults.innerHTML = '';
            
            if (searchTerm.length < 2) {
                dataLansiaDisplay.classList.add('hidden');
                formPemeriksaan.classList.add('hidden');
                selectedLansiaId = null;
                selectedLansiaData = null;
                return;
            }

            const filtered = lansiaDataCache.filter(item => 
                item.nama?.toLowerCase().includes(searchTerm) || 
                item.nik?.includes(searchTerm)
            ).slice(0, 8); 

            if (filtered.length === 0) {
                lookupResults.innerHTML = `
                    <div style="text-align: center; padding: 20px; color: #999;">
                        <i class="fas fa-search" style="font-size: 32px; margin-bottom: 10px;"></i>
                        <p style="font-style: italic;">Tidak ditemukan lansia dengan NIK/Nama: "${searchTerm}"</p>
                    </div>
                `;
                return;
            }

            filtered.forEach(item => {
                const div = document.createElement('div');
                div.className = 'lansia-item';
                div.innerHTML = `
                    <strong style="font-size: 15px; color: #1e2a38;">${item.nama}</strong><br>
                    <small style="color: #666;">
                        <i class="fas fa-id-card"></i> NIK: ${item.nik || '-'} | 
                        <i class="fas fa-calendar"></i> ${item.umur || '-'} tahun | 
                        <i class="fas fa-heartbeat"></i> ${item.status || 'Belum Ada'}
                    </small>
                `;
                div.addEventListener('click', () => selectLansia(item));
                lookupResults.appendChild(div);
            });

            console.log(`🔍 Ditemukan ${filtered.length} lansia yang cocok`);
        });
    }

    function selectLansia(item) {
        selectedLansiaId = item.id;
        selectedLansiaData = item;
        lookupResults.innerHTML = '';
        searchInput.value = `${item.nama} (${item.nik})`;

        // Update display
        document.getElementById('displayNama').textContent = item.nama;
        document.getElementById('displayUmur').textContent = item.umur || 'N/A';
        document.getElementById('displayStatusAwal').textContent = item.status || 'Belum Ada';
        document.getElementById('lansiaId').value = item.id;

        // Tampilkan form dengan animasi
        dataLansiaDisplay.classList.remove('hidden');
        formPemeriksaan.classList.remove('hidden');

        setTimeout(() => {
            formPemeriksaan.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 200);

        console.log(`✅ Lansia dipilih: ${item.nama} (ID: ${item.id})`);
    }

    // --- 3. AUTO-CALCULATE BMI & STATUS ---
    const bbInput = document.getElementById('beratBadan');
    const tbInput = document.getElementById('tinggiBadan');
    const sistolikInput = document.getElementById('tekananDarahSistolik');
    const diastolikInput = document.getElementById('tekananDarahDiastolik');
    const gulaDarahInput = document.getElementById('gulaDarahSewaktu');
    const kolesterolInput = document.getElementById('kolesterolTotal');
    const statusSelect = document.getElementById('statusSaatIni');

    function updateBMIAndStatus() {
        // Update BMI (optional: bisa ditampilkan di UI jika ada elemen)
        const bb = parseFloat(bbInput.value);
        const tb = parseFloat(tbInput.value);
        if (bb && tb) {
            const bmi = calculateBMI(bb, tb);
            console.log(`📊 BMI calculated: ${bmi}`);
        }

        // Update Status
        const sis = parseInt(sistolikInput.value) || 0;
        const dias = parseInt(diastolikInput.value) || 0;
        const gd = parseInt(gulaDarahInput.value) || 0;
        const kol = parseInt(kolesterolInput.value) || 0;
        
        if (sis || dias || gd || kol) {
            const status = calculateStatus(sis, dias, gd, kol);
            statusSelect.value = status;
            console.log(`🔄 Auto-Calc Status: ${status}`);
        } else {
            statusSelect.value = 'Normal'; 
        }
    }

    // Attach listeners untuk auto-calculate
    [bbInput, tbInput, sistolikInput, diastolikInput, gulaDarahInput, kolesterolInput].forEach(input => {
        if (input) {
            input.addEventListener('input', updateBMIAndStatus);
        }
    });

    // --- 4. VALIDASI FORM SEBELUM SUBMIT ---
    function validateForm() {
        if (!selectedLansiaId) {
            alert('⚠️ Mohon pilih lansia terlebih dahulu!');
            searchInput.focus();
            return false;
        }

        const tanggal = document.getElementById('tanggal').value;
        if (!tanggal) {
            alert('⚠️ Tanggal pemeriksaan harus diisi!');
            return false;
        }
        
        // Cek minimal TD atau GDS/Kolesterol diisi
        const sis = sistolikInput.value;
        const dias = diastolikInput.value;
        const gd = gulaDarahInput.value;
        const kol = kolesterolInput.value;
        
        if (!sis && !dias && !gd && !kol) {
            const confirm = window.confirm('⚠️ Data Tanda Vital (TD, Gula Darah, Kolesterol) kosong. Lanjutkan menyimpan?');
            if (!confirm) return false;
        }

        return true;
    }

    // --- 5. SUBMIT FORM KE FIRESTORE ---
    if (formPemeriksaan) {
        formPemeriksaan.addEventListener('submit', async function(e) {
            e.preventDefault();

            if (!validateForm()) {
                return;
            }

            const btnSubmit = formPemeriksaan.querySelector('button[type="submit"]');
            btnSubmit.disabled = true;
            const originalHTML = btnSubmit.innerHTML;
            btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan data...';
            
            // Simpan ID Lansia sebelum di-reset
            const idLansiaUntukRedirect = selectedLansiaId; 

            try {
                console.log('💾 Menyimpan data pemeriksaan...');

                const formData = new FormData(formPemeriksaan);
                
                const bb = parseFloat(formData.get('beratBadan'));
                const tb = parseFloat(formData.get('tinggiBadan'));
                const bmi = calculateBMI(bb, tb);

                // Helper functions
                const getInt = (key) => parseInt(formData.get(key)) || null;
                const getFloat = (key) => parseFloat(formData.get(key)) || null;
                const getNumOrStr = (key) => {
                    const val = formData.get(key);
                    if (val === null || val === '') return null; 
                    const parsedInt = parseInt(val);
                    return isNaN(parsedInt) ? val : parsedInt;
                };
                
                // Data pemeriksaan lengkap
                const pemeriksaanData = {
                    // Info Lansia
                    lansiaId: idLansiaUntukRedirect,
                    lansiaName: selectedLansiaData.nama,
                    lansiaNIK: selectedLansiaData.nik,
                    tanggal: formData.get('tanggal'),
                    
                    // Riwayat Keluarga
                    riwayatKel_DM: getNumOrStr('riwayatKel_DM'),
                    riwayatKel_Hipertensi: getNumOrStr('riwayatKel_Hipertensi'),
                    riwayatKel_Jantung: getNumOrStr('riwayatKel_Jantung'),
                    riwayatKel_Stroke: getNumOrStr('riwayatKel_Stroke'),
                    riwayatKel_Kanker: getNumOrStr('riwayatKel_Kanker'),
                    riwayatKel_Thalasemia: getNumOrStr('riwayatKel_Thalasemia'),
                    
                    // Riwayat Diri Sendiri
                    riwayatDiri_DM: getNumOrStr('riwayatDiri_DM'),
                    riwayatDiri_Hipertensi: getNumOrStr('riwayatDiri_Hipertensi'),
                    riwayatDiri_Jantung: getNumOrStr('riwayatDiri_Jantung'),
                    riwayatDiri_Stroke: getNumOrStr('riwayatDiri_Stroke'),
                    riwayatDiri_Asma: getNumOrStr('riwayatDiri_Asma'),
                    riwayatDiri_PPOK: getNumOrStr('riwayatDiri_PPOK'),
                    riwayatDiri_Kolesterol: getNumOrStr('riwayatDiri_Kolesterol'),
                    riwayatDiri_Thalasemia: getNumOrStr('riwayatDiri_Thalasemia'),
                    riwayatDiri_Lupus: getNumOrStr('riwayatDiri_Lupus'),
                    riwayatDiri_Penglihatan: getNumOrStr('riwayatDiri_Penglihatan'),
                    riwayatDiri_Pendengaran: getNumOrStr('riwayatDiri_Pendengaran'),
                    riwayatDiri_Mental: getNumOrStr('riwayatDiri_Mental'),
                    riwayatDiri_Emosional: getNumOrStr('riwayatDiri_Emosional'),
                    riwayatDiri_Disabilitas: getNumOrStr('riwayatDiri_Disabilitas'), 
                    
                    // Gaya Hidup
                    merokokIntensitas: getNumOrStr('merokokIntensitas'), 
                    merokok_NapasPendek: getNumOrStr('merokok_NapasPendek'), 
                    merokok_FungsiParu: getNumOrStr('merokok_FungsiParu'), 
                    merokok_Dahak: getNumOrStr('merokok_Dahak'), 
                    merokok_Batuk: getNumOrStr('merokok_Batuk'), 
                    konsumsiGula: getNumOrStr('konsumsiGula'), 
                    konsumsiGaram: getNumOrStr('konsumsiGaram'), 
                    konsumsiMinyak: getNumOrStr('konsumsiMinyak'), 
                    konsumsiSayur: getNumOrStr('konsumsiSayur'), 
                    konsumsiAlkohol: getNumOrStr('konsumsiAlkohol'), 
                    aktivitasFisik: getNumOrStr('aktivitasFisik'), 
                    
                    // Antropometri
                    beratBadan: getFloat('beratBadan'),
                    tinggiBadan: getFloat('tinggiBadan'),
                    bmi: bmi,
                    lingkarPerut: getInt('lingkarPerut'),
                    
                    // Tekanan Darah
                    sistolik: getInt('tekananDarahSistolik'),
                    diastolik: getInt('tekananDarahDiastolik'),
                    
                    // Pemeriksaan Mata
                    visus_kanan: getNumOrStr('visus_kanan'),
                    katarak_kanan: getNumOrStr('katarak_kanan'),
                    glaukoma_kanan: getNumOrStr('glaukoma_kanan'),
                    retinopati_kanan: getNumOrStr('retinopati_kanan'),
                    visus_kiri: getNumOrStr('visus_kiri'),
                    katarak_kiri: getNumOrStr('katarak_kiri'),
                    glaukoma_kiri: getNumOrStr('glaukoma_kiri'),
                    retinopati_kiri: getNumOrStr('retinopati_kiri'),
                    
                    // Pemeriksaan Telinga
                    dengar_kanan: getNumOrStr('dengar_kanan'),
                    presbikusis_kanan: getNumOrStr('presbikusis_kanan'),
                    serumen_kanan: getNumOrStr('serumen_kanan'),
                    congkek_kanan: getNumOrStr('congkek_kanan'),
                    dengar_kiri: getNumOrStr('dengar_kiri'),
                    presbikusis_kiri: getNumOrStr('presbikusis_kiri'),
                    serumen_kiri: getNumOrStr('serumen_kiri'),
                    congkek_kiri: getNumOrStr('congkek_kiri'),
                    
                    // Kanker
                    hasilIVA: formData.get('hasilIVA'),
                    sadanis_kanan: formData.get('sadanis_kanan'),
                    sadanis_kiri: formData.get('sadanis_kiri'),

                    // Laboratorium
                    gulaDarahSewaktu: getInt('gulaDarahSewaktu'),
                    gulaDarah2JPP: getInt('gulaDarah2JPP'),
                    hba1c: getFloat('hba1c'),
                    kolesterolTotal: getInt('kolesterolTotal'),
                    trigliserida: getInt('trigliserida'),
                    hdl: getInt('hdl'),
                    ldl: getInt('ldl'),
                    asamUrat: getFloat('asamUrat'),
                    
                    // Status dan Catatan
                    statusSaatIni: formData.get('statusSaatIni'),
                    catatan: formData.get('catatan')?.trim() || '',
                    
                    // Metadata
                    createdAt: FieldValue.serverTimestamp(),
                    createdBy: window.auth.currentUser?.email || 'unknown'
                };
                
                // Simpan ke Firestore (collection: pemeriksaan)
                const docRef = await db.collection('pemeriksaan').add(pemeriksaanData);
                console.log("✅ Pemeriksaan disimpan dengan ID:", docRef.id);

                // Update status lansia (collection: lansia)
                await db.collection('lansia').doc(idLansiaUntukRedirect).update({
                    status: pemeriksaanData.statusSaatIni,
                    lastCheckup: pemeriksaanData.tanggal,
                    updatedAt: FieldValue.serverTimestamp()
                });
                console.log("✅ Status lansia berhasil diupdate");

                // Sukses
                alert(`✅ Data pemeriksaan ${selectedLansiaData.nama} berhasil disimpan!\n\nStatus: ${pemeriksaanData.statusSaatIni}`);
                
                // Reset form state
                formPemeriksaan.reset();
                searchInput.value = '';
                dataLansiaDisplay.classList.add('hidden');
                formPemeriksaan.classList.add('hidden');
                selectedLansiaId = null;
                selectedLansiaData = null;
                document.getElementById('tanggal').value = today;

                // Redirect ke riwayat
                setTimeout(() => {
                    if (confirm('Lihat riwayat pemeriksaan lansia ini?')) {
                        window.location.href = `riwayat_pemeriksaan.html?id=${idLansiaUntukRedirect}`; 
                    }
                }, 100);

            } catch (error) {
                console.error("❌ Error menyimpan pemeriksaan:", error);
                alert(`❌ Gagal menyimpan data!\n\nError: ${error.message}`);
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.innerHTML = originalHTML;
            }
        });
    }

    console.log("✅ Form Pemeriksaan Lansia ready!");
});