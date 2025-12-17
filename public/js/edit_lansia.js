// =========================================================
// FILE: edit_lansia.js (INLINE VERSION - FIXED & REVISED)
// Tujuan: Mengambil data lansia dari Firestore dan memperbaruinya
// =========================================================
document.addEventListener('DOMContentLoaded', function() {
    // Pastikan Firebase terinisialisasi dan variabel global tersedia
    if (typeof window.db === 'undefined' || typeof window.auth === 'undefined') {
        console.error("FIREBASE ERROR: Koneksi Firebase/Auth tidak ditemukan. Cek js/firebase-config.js");
        alert('❌ Koneksi Firebase gagal. Pastikan konfigurasi sudah benar.');
        return;
    }

    const formEditLansia = document.getElementById('formEditLansia');
    const submitBtn = formEditLansia ? formEditLansia.querySelector('button[type="submit"]') : null;
    if (!formEditLansia || !submitBtn) {
        console.error('Form atau tombol submit tidak ditemukan!');
        return;
    }
    const originalBtnText = submitBtn.innerHTML;

    // 1. Ambil ID Lansia dari URL
    const params = new URLSearchParams(window.location.search);
    const lansiaId = params.get('id');

    if (!lansiaId) {
        alert('⚠️ ID Lansia tidak ditemukan di URL. Kembali ke daftar.');
        setTimeout(() => {
            window.location.href = 'data_lansia.html';
        }, 100);
        return;
    }
    
    // Fungsi untuk menampilkan status loading pada tombol
    function setLoading(isLoading, text = originalBtnText) {
        submitBtn.disabled = isLoading;
        submitBtn.innerHTML = isLoading ? '<i class="fas fa-spinner fa-spin"></i> ' + text : originalBtnText;
    }

    // 2. Muat Data Lansia dari FIRESTORE
    async function loadDataLansia() {
        setLoading(true, 'Memuat data...');
        try {
            const doc = await window.db.collection('lansia').doc(lansiaId).get();

            if (!doc.exists) {
                alert('❌ Data lansia tidak ditemukan di Firestore.');
                window.location.href = 'data_lansia.html';
                return;
            }

            const lansiaToEdit = doc.data();

            // 3. Isi Formulir dengan Data
            document.getElementById('lansiaId').value = doc.id;
            document.getElementById('nama').value = lansiaToEdit.nama || '';
            // NIK harus diisi, dan karena input disabled, harusnya diambil dari data yang dimuat
            document.getElementById('nik').value = lansiaToEdit.nik || ''; 
            document.getElementById('umur').value = lansiaToEdit.umur || 60;
            document.getElementById('jenisKelamin').value = lansiaToEdit.jenisKelamin || '';
            document.getElementById('alamat').value = lansiaToEdit.alamat || '';
            document.getElementById('status').value = lansiaToEdit.status || '';

            console.log('✅ Data lansia berhasil dimuat:', lansiaToEdit);

        } catch (error) {
            console.error("Error memuat data lansia:", error);
            alert('❌ Gagal memuat data lansia! Pastikan Anda sudah login dan memiliki izin baca.\n\nError: ' + error.message);
            window.location.href = 'data_lansia.html';
        } finally {
            // Reset button state (walaupun navigasi jika error, tapi baik untuk ada)
            setLoading(false);
        }
    }
    
    loadDataLansia();

    // 4. Tangani Pengiriman Formulir (Update ke FIRESTORE)
    formEditLansia.addEventListener('submit', async function(e) {
        e.preventDefault();

        // Validasi form HTML5
        if (!formEditLansia.checkValidity()) {
            formEditLansia.reportValidity();
            return;
        }

        const updatedData = {
            nama: document.getElementById('nama').value.trim(),
            umur: parseInt(document.getElementById('umur').value),
            jenisKelamin: document.getElementById('jenisKelamin').value,
            alamat: document.getElementById('alamat').value.trim(),
            status: document.getElementById('status').value,
            // Menggunakan Server Timestamp untuk waktu update
            updatedAt: firebase.firestore.FieldValue.serverTimestamp() 
        };

        // Validasi Umur
        if (updatedData.umur < 60) {
            alert('⚠️ Umur minimal adalah 60 tahun untuk lansia.');
            return;
        }

        try {
            setLoading(true, 'Menyimpan...');

            // Update dokumen di Firestore
            await window.db.collection('lansia').doc(lansiaId).update(updatedData);

            console.log('✅ Data berhasil diperbarui:', updatedData);
            
            alert('✅ Berhasil!\n\nData lansia "' + updatedData.nama + '" telah diperbarui.');
            window.location.href = 'data_lansia.html';
            
        } catch (error) {
            console.error("Error memperbarui data:", error);
            alert('❌ Gagal memperbarui data! Pastikan Anda sudah login dan memiliki izin tulis.\n\nError: ' + error.message);
            
            // Reset button
            setLoading(false);
        }
    });
});