document.addEventListener('DOMContentLoaded', function() {
    // 1. Ambil ID Lansia dari URL (Query Parameter)
    const params = new URLSearchParams(window.location.search);
    const lansiaId = parseInt(params.get('id'));

    if (!lansiaId) {
        alert('ID Lansia tidak ditemukan. Kembali ke daftar.');
        window.location.href = 'data_lansia.html';
        return;
    }

    // 2. Muat Data Lansia
    let daftarLansia = JSON.parse(localStorage.getItem('daftarLansia')) || [];
    const lansiaToEdit = daftarLansia.find(lansia => lansia.id === lansiaId);

    if (!lansiaToEdit) {
        alert('Data lansia tidak ditemukan.');
        window.location.href = 'data_lansia.html';
        return;
    }

    // 3. Isi Formulir dengan Data Lama
    document.getElementById('lansiaId').value = lansiaToEdit.id;
    document.getElementById('nama').value = lansiaToEdit.nama;
    document.getElementById('nik').value = lansiaToEdit.nik;
    document.getElementById('umur').value = lansiaToEdit.umur;
    document.getElementById('jenisKelamin').value = lansiaToEdit.jenisKelamin;
    document.getElementById('alamat').value = lansiaToEdit.alamat;
    document.getElementById('status').value = lansiaToEdit.status;

    // 4. Tangani Pengiriman Formulir (Update Logic)
    document.getElementById('formEditLansia').addEventListener('submit', function(e) {
        e.preventDefault();

        // Cari indeks data lansia yang akan diupdate
        const indexToUpdate = daftarLansia.findIndex(lansia => lansia.id === lansiaId);

        if (indexToUpdate !== -1) {
            // Perbarui objek data lansia dengan nilai baru dari form
            daftarLansia[indexToUpdate].nama = document.getElementById('nama').value;
            daftarLansia[indexToUpdate].umur = document.getElementById('umur').value;
            daftarLansia[indexToUpdate].jenisKelamin = document.getElementById('jenisKelamin').value;
            daftarLansia[indexToUpdate].alamat = document.getElementById('alamat').value;
            daftarLansia[indexToUpdate].status = document.getElementById('status').value;

            // Simpan kembali ke Local Storage
            localStorage.setItem('daftarLansia', JSON.stringify(daftarLansia));

            alert('Data Lansia Berhasil Diperbarui!');
            window.location.href = 'data_lansia.html'; // Kembali ke daftar
        } else {
            alert('Gagal memperbarui data.');
        }
    });
});