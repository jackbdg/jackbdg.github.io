<?php
header('Content-Type: application/json');
include 'db.php';

// Ambil input JSON dari frontend
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data || !isset($data['action'])) {
    echo json_encode(['status' => 'error', 'message' => 'Invalid Request']);
    exit;
}

try {
    $action = $data['action'];

    // A. TAMBAH ANAK
    if ($action == 'tambah') {
        $stmt = $db->prepare("INSERT INTO anggota (nama, pasangan, title, parent_id, nama_pohon) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([
            $data['nama'], 
            $data['pasangan'], 
            $data['title'], 
            $data['parent_id'], 
            $data['nama_pohon']
        ]);
        echo json_encode(['status' => 'success']);
    }

    // B. EDIT DATA
    elseif ($action == 'edit') {
        $stmt = $db->prepare("UPDATE anggota SET nama = ?, pasangan = ?, title = ? WHERE id = ?");
        $stmt->execute([
            $data['nama'], 
            $data['pasangan'], 
            $data['title'], 
            $data['id']
        ]);
        echo json_encode(['status' => 'success']);
    }

    // C. HAPUS DATA
    elseif ($action == 'hapus') {
        // Catatan: Ini hanya menghapus satu node. 
        // Idealnya hapus rekursif, tapi untuk simpelnya kita hapus satu per satu.
        $stmt = $db->prepare("DELETE FROM anggota WHERE id = ?");
        $stmt->execute([$data['id']]);
        echo json_encode(['status' => 'success']);
    }

    // D. BUAT POHON BARU (Root baru tanpa parent_id)
    elseif ($action == 'buat_pohon_baru') {
        $stmt = $db->prepare("INSERT INTO anggota (nama, pasangan, title, nama_pohon, parent_id) VALUES (?, ?, ?, ?, NULL)");
        $stmt->execute([
            $data['nama'], 
            $data['pasangan'], 
            'Kepala Keluarga', 
            $data['nama_pohon']
        ]);
        echo json_encode(['status' => 'success']);
    }

    elseif ($action == 'edit_nama_pohon') {
        $nama_lama = $data['nama_pohon_lama'];
        $nama_baru = $data['nama_pohon_baru'];
    
        if (empty($nama_baru)) {
            echo json_encode(['status' => 'error', 'message' => 'Nama baru tidak boleh kosong']);
            exit;
        }
    
        $stmt = $db->prepare("UPDATE anggota SET nama_pohon = ? WHERE nama_pohon = ?");
        $stmt->execute([$nama_baru, $nama_lama]);
        echo json_encode(['status' => 'success']);
    }
    
    elseif ($action == 'hapus_seluruh_pohon') {
        $stmt = $db->prepare("DELETE FROM anggota WHERE nama_pohon = ?");
        $stmt->execute([$data['nama_pohon']]);
        echo json_encode(['status' => 'success']);
    }

} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>