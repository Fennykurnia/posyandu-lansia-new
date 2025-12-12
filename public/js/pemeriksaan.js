// =========================================================
// FILE: js/pemeriksaan.js
// Tujuan: Menangani pencarian lansia (lookup), menampilkan detail, 
//         dan menyimpan data pemeriksaan PTM lengkap ke FIRESTORE.
// Catatan: Membutuhkan objek 'db' dari js/firebase-config.js
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('searchNikName');
    const resultsDiv = document.getElementById('lookupResults');
    const displayDiv = document.getElementById('dataLansiaDisplay');
    const formPemeriksaan = document.getElementById('formPemeriksaan');

    let selectedLansiaId = null; // ID dokumen Firestore dari Lansia yang dipilih

    // --- Pengecekan Firebase ---
    if (typeof db === 'undefined') {
        console.error("FIREBASE ERROR: Objek 'db' (Firestore) tidak terdefinisi.");
        return;
    }

    // Helper untuk mendapatkan nilai radio button yang terpilih
    const getSelectedRadio = (name) => {
        const radios = document.getElementsByName(name);
        for (let i = 0; i < radios.length; i++) {
            if (radios[i].checked) {
                // Konversi nilai '1=Ya', '2=Tidak' menjadi string yang mudah dibaca
                if (radios[i].value === '1') return 'Ya';
                if (radios[i].value === '2') return 'Tidak';
                if (radios[i].value === '3') return 'Tidak Tahu';
                // Jika nilai adalah teks (misal: 'Sedang/Berat'), kembalikan nilai tersebut
                return radios[i].value; 
            }
        }
        return null;
    };


    // --- Bagian 2: Fungsi Pencarian (Lookup) - MENGAMBIL DARI FIRESTORE ---

    searchInput.addEventListener('input', async function() {
        const query = searchInput.value.toLowerCase().trim();
        resultsDiv.innerHTML = '';
        
        if (query.length < 3) {
            resultsDiv.style.display = 'none';
            return;
        }
        
        try {
            // Kueri Firestore berdasarkan Nama (huruf kecil) atau NIK
            // CATATAN: Kueri 'or' penuh di Firestore membutuhkan indeks atau kueri bertahap.
            // Untuk simulasi sederhana, kita asumsikan mencari berdasarkan Nama.
            const snapshot = await db.collection('lansia')
                                     .where('nama', '>=', query)
                                     .where('nama', '<=', query + '\uf8ff')
                                     .limit(10)
                                     .get();
            
            const filteredLansia = [];
            snapshot.forEach(doc => {
                filteredLansia.push({ id: doc.id, ...doc.data() });
            });

            if (filteredLansia.length > 0) {
                resultsDiv.style.display = 'block';
                filteredLansia.forEach(lansia => {
                    const item = document.createElement('div');
                    item.className = 'lansia-item';
                    item.textContent = `${lansia.nama} (NIK: ${lansia.nik})`;
                    item.dataset.id = lansia.id;
                    
                    item.addEventListener('click', function() {
                        pilihLansia(lansia);
                    });
                    resultsDiv.appendChild(item);
                });
            } else {
                resultsDiv.style.display = 'block';
                resultsDiv.innerHTML = '<div style="padding: 10px;">Tidak ada lansia ditemukan.</div>';
            }
        } catch (error) {
            console.error("Error saat pencarian lansia:", error);
        }
    });

    function pilihLansia(lansia) {
        // ID lansia sekarang adalah ID dokumen Firestore
        selectedLansiaId = lansia.id; 
        
        resultsDiv.style.display = 'none';
        searchInput.value = lansia.nama; 

        document.getElementById('displayNama').textContent = lansia.nama;
        document.getElementById('displayUmur').textContent = lansia.umur || '-';
        document.getElementById('displayStatusAwal').textContent = lansia.status || 'Normal';
        displayDiv.classList.remove('hidden');
        
        document.getElementById('statusSaatIni').value = lansia.status || 'Normal';

        document.getElementById('lansiaId').value = selectedLansiaId;
        formPemeriksaan.classList.remove('hidden');
    }

    // --- Bagian 4: Logika Penyimpanan Hasil Pemeriksaan (MIGRASI TOTAL KE FIRESTORE) ---
    formPemeriksaan.addEventListener('submit', async function(e) {
        e.preventDefault();

        if (!selectedLansiaId) {
            alert('Mohon pilih data lansia terlebih dahulu.');
            return;
        }
        
        // Ambil data hasil pemeriksaan dari form (semua field PTM)
        const hasilPemeriksaan = {
            lansiaId: selectedLansiaId, // ID dokumen Firestore lansia
            tanggal: document.getElementById('tanggal').value,
            
            // A. RIWAYAT PTM KELUARGA & DIRI SENDIRI (Gunakan getSelectedRadio untuk konversi)
            riwayatKel_DM: getSelectedRadio('riwayatKel_DM'),
            riwayatKel_Hipertensi: getSelectedRadio('riwayatKel_Hipertensi'),
            // ... (Masukkan semua 18 field riwayat PTM keluarga dan diri sendiri di sini)
            
            // B. FAKTOR RISIKO GIZI & GAYA HIDUP
            konsumsiGula: getSelectedRadio('konsumsiGula'),
            konsumsiGaram: getSelectedRadio('konsumsiGaram'),
            konsumsiMinyak: getSelectedRadio('konsumsiMinyak'),
            konsumsiSayur: getSelectedRadio('konsumsiSayur'),
            konsumsiAlkohol: getSelectedRadio('konsumsiAlkohol'),
            aktivitasFisik: getSelectedRadio('aktivitasFisik'),

            // C. PEMERIKSAAN FISIK (Antropometri & TD)
            beratBadan: parseFloat(document.getElementById('beratBadan').value) || null,
            tinggiBadan: parseFloat(document.getElementById('tinggiBadan').value) || null,
            lingkarPerut: parseFloat(document.getElementById('lingkarPerut').value) || null,
            tekananDarahSistolik: parseInt(document.getElementById('tekananDarahSistolik').value) || null,
            tekananDarahDiastolik: parseInt(document.getElementById('tekananDarahDiastolik').value) || null,
            
            // D. PEMERIKSAAN LAB (Lengkap)
            gulaDarahSewaktu: parseFloat(document.getElementById('gulaDarahSewaktu').value) || null,
            gulaDarah2JPP: parseFloat(document.getElementById('gulaDarah2JPP').value) || null,
            hba1c: parseFloat(document.getElementById('hba1c').value) || null,

            kolesterolTotal: parseFloat(document.getElementById('kolesterolTotal').value) || null,
            trigliserida: parseFloat(document.getElementById('trigliserida').value) || null,
            hdl: parseFloat(document.getElementById('hdl').value) || null,
            ldl: parseFloat(document.getElementById('ldl').value) || null,
            asamUrat: parseFloat(document.getElementById('asamUrat').value) || null,

            // E. STATUS AKHIR & METADATA
            statusSaatIni: document.getElementById('statusSaatIni').value,
            catatan: document.getElementById('catatan').value || null,
            recordedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        // --- PROSES ASYNC KE FIRESTORE ---
        try {
            // 1. Simpan data pemeriksaan ke koleksi BARU 'pemeriksaan'
            await db.collection('pemeriksaan').add(hasilPemeriksaan);
            
            // 2. Update status terakhir di dokumen lansia UTAMA
            await db.collection('lansia').doc(selectedLansiaId).update({
                status: hasilPemeriksaan.statusSaatIni,
                lastChecked: hasilPemeriksaan.recordedAt // Simpan tanggal pemeriksaan terakhir
            });

            alert(`✅ Hasil pemeriksaan PTM untuk ${document.getElementById('displayNama').textContent} berhasil disimpan ke Firebase! Status kesehatan diupdate menjadi ${hasilPemeriksaan.statusSaatIni}.`);
            
        } catch (error) {
            console.error("Error saat menyimpan data ke Firestore:", error);
            alert(`❌ Gagal menyimpan data ke Firebase. Error: ${error.message}`);
            return;
        }

        // Reset form setelah simpan
        formPemeriksaan.reset();
        formPemeriksaan.classList.add('hidden');
        displayDiv.classList.add('hidden');
        resultsDiv.innerHTML = '';
        searchInput.value = '';
        selectedLansiaId = null;
    });

    // Set tanggal hari ini secara default
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('tanggal').setAttribute('value', today);
});