// =========================================================
// FILE: js/script.js 
// Tujuan: Menyediakan fungsi-fungsi utility umum (helper functions) yang dapat diakses global.
// =========================================================

// --- 1. Fungsi Utility Tanggal/Waktu ---

/**
 * Mengubah objek Timestamp Firebase atau string tanggal menjadi format DD-MM-YYYY.
 * @param {Date|firebase.firestore.Timestamp|string} timestampOrDate 
 * @returns {string} Tanggal dalam format DD-MM-YYYY atau '-' jika tidak valid.
 */
window.formatDateSimple = function(timestampOrDate) {
    if (!timestampOrDate) return '-';

    let date;
    
    // Jika itu Firebase Timestamp object
    if (typeof timestampOrDate.toDate === 'function') {
        date = timestampOrDate.toDate();
    } 
    // Jika itu string tanggal (misalnya dari input type="date" YYYY-MM-DD)
    else if (typeof timestampOrDate === 'string' || timestampOrDate instanceof Date) {
        date = new Date(timestampOrDate);
    } else {
        return '-';
    }

    if (isNaN(date)) return '-';

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Bulan dimulai dari 0
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
};

/**
 * Menghitung umur dalam tahun berdasarkan tanggal lahir (NIK).
 * @param {string} tglLahirString - Tanggal lahir dalam format YYYY-MM-DD.
 * @returns {number|string} Umur dalam tahun atau 'N/A' jika tidak valid.
 */
window.calculateAge = function(tglLahirString) {
    if (!tglLahirString) return 'N/A';
    
    const birthDate = new Date(tglLahirString);
    if (isNaN(birthDate)) return 'N/A';

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();
    
    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    
    return age;
};


// --- 2. Fungsi Utility Tampilan/UI ---

/**
 * Menampilkan pesan status (sukses/error) di elemen tertentu.
 * @param {HTMLElement} element - Elemen div tempat pesan akan ditampilkan.
 * @param {string} message - Isi pesan.
 * @param {string} type - 'success' atau 'error'.
 */
window.displayStatusMessage = function(element, message, type) {
    if (!element) return;
    
    // Clear class sebelumnya
    element.classList.remove('hidden', 'success', 'error');
    element.classList.add(type);
    element.innerHTML = message;
    
    element.classList.remove('hidden');

    // Sembunyikan setelah 5 detik (kecuali error)
    if (type === 'success') {
        setTimeout(() => {
            element.classList.add('hidden');
        }, 5000);
    }
};

/**
 * Fungsi untuk mendapatkan data dari NIK, termasuk Tgl Lahir dan Jenis Kelamin.
 * Catatan: Ini HANYA simulasi berdasarkan pola NIK Indonesia.
 * @param {string} nik - Nomor Induk Kependudukan (16 digit).
 * @returns {{tglLahir: string, jenisKelamin: string}|null}
 */
window.parseNIK = function(nik) {
    if (!nik || nik.length < 16) {
        return null;
    }
    
    try {
        let tglStr = nik.substring(6, 12); // Format DDMMYY
        let tgl = parseInt(tglStr.substring(0, 2));
        let bln = parseInt(tglStr.substring(2, 4));
        let thn = parseInt(tglStr.substring(4, 6));

        let jenisKelamin = 'Laki-laki';
        
        // Koreksi tanggal untuk perempuan (tgl + 40)
        if (tgl > 40) {
            tgl -= 40;
            jenisKelamin = 'Perempuan';
        }

        // Tentukan abad (asumsi lansia lahir antara 1900-2000an)
        // Perlu logika yang lebih kuat, tapi untuk simulasi:
        let tahunLengkap = thn > (new Date().getFullYear() % 100) ? 1900 + thn : 2000 + thn;

        // Format tanggal lahir menjadi YYYY-MM-DD
        const tglLahir = `${tahunLengkap}-${String(bln).padStart(2, '0')}-${String(tgl).padStart(2, '0')}`;
        
        return {
            tglLahir: tglLahir,
            jenisKelamin: jenisKelamin
        };
    } catch (e) {
        console.warn("Gagal memparsing NIK:", e);
        return null;
    }
};

console.log("✅ Global Script Utilities Loaded");