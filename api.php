<?php
header('Content-Type: application/json');
include 'db.php';

// 1. Fitur ambil daftar unik nama pohon (untuk dropdown)
if (isset($_GET['get_list'])) {
    try {
        $stmt = $db->query("SELECT DISTINCT nama_pohon FROM anggota WHERE nama_pohon IS NOT NULL");
        $list = $stmt->fetchAll(PDO::FETCH_COLUMN);
        echo json_encode($list ?: ["Keluarga Utama"]); // Default jika kosong
    } catch (Exception $e) {
        echo json_encode(["Error: " . $e->getMessage()]);
    }
    exit;
}

// 2. Fitur ambil data hirarki berdasarkan nama pohon
$pohon_terpilih = $_GET['pohon'] ?? 'Keluarga Utama';

try {
    $stmt = $db->prepare("SELECT * FROM anggota WHERE nama_pohon = ?");
    $stmt->execute([$pohon_terpilih]);
    $all_nodes = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Fungsi rekursif untuk membangun pohon JSON
    function build_tree($nodes, $parent_id = null) {
        $tree = [];
        foreach ($nodes as $node) {
            if ($node['parent_id'] == $parent_id) {
                $children = build_tree($nodes, $node['id']);
                
                // Format tampilan: Nama Utama & Nama Pasangan
                $display_name = $node['nama'];
                $display_title = $node['title'] ?: "";
                if (!empty($node['pasangan'])) {
                    $display_title = "Pasangan: " . $node['pasangan'] . "<br>" . $display_title;
                }

                $formatted = [
                    'id' => $node['id'],
                    'name' => $display_name,
                    'title' => $display_title,
                    // Simpan data asli untuk keperluan form Edit
                    'raw_nama' => $node['nama'],
                    'raw_pasangan' => $node['pasangan'],
                    'raw_title' => $node['title'],
                    'nama_pohon' => $node['nama_pohon']
                ];
                
                if (!empty($children)) {
                    $formatted['children'] = $children;
                }
                $tree[] = $formatted;
            }
        }
        // Jika ini root (parent_id null), ambil elemen pertama
        return $parent_id === null ? ($tree[0] ?? []) : $tree;
    }

    echo json_encode(build_tree($all_nodes));

} catch (Exception $e) {
    echo json_encode(["error" => $e->getMessage()]);
}
?>