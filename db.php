<?php
// Path absolut agar tidak tertukar saat diakses dari folder berbeda
$current_dir = __DIR__;
$db_path = $current_dir . '/pancakaki.db';

try {
    $db = new PDO("sqlite:$db_path");
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // 1. Buat tabel utama jika belum ada
    $db->exec("CREATE TABLE IF NOT EXISTS anggota (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT NOT NULL,
        pasangan TEXT,
        title TEXT,
        parent_id INTEGER,
        nama_pohon TEXT DEFAULT 'Keluarga Utama'
    )");

    // 2. Fitur Auto-Migration: Cek apakah kolom 'nama_pohon' sudah ada
    // Ini penting jika Anda sebelumnya sudah punya tabel 'anggota' versi lama
    $checkColumn = $db->query("PRAGMA table_info(anggota)")->fetchAll(PDO::FETCH_ASSOC);
    $hasPohonColumn = false;
    foreach ($checkColumn as $column) {
        if ($column['name'] === 'nama_pohon') {
            $hasPohonColumn = true;
            break;
        }
    }

    // Jika kolom belum ada, tambahkan manual
    if (!$hasPohonColumn) {
        $db->exec("ALTER TABLE anggota ADD COLUMN nama_pohon TEXT DEFAULT 'Keluarga Utama'");
    }

    // 3. Cek data awal (Seeder)
    // Jika tabel benar-benar kosong, buatkan satu entri sebagai contoh
    $count = $db->query("SELECT COUNT(*) FROM anggota")->fetchColumn();
    if ($count == 0) {
        $stmt = $db->prepare("INSERT INTO anggota (nama, pasangan, title, nama_pohon) VALUES (?, ?, ?, ?)");
        $stmt->execute([
            'Aki Ahmad', 
            'Nini Aminah', 
            'Generasi 1 (Pusat)', 
            'Keluarga Utama'
        ]);
    }

} catch (PDOException $e) {
    // Jika gagal konek, tampilkan pesan error yang jelas
    die("Koneksi Database Gagal: " . $e->getMessage());
}
?>