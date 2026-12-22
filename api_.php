<?php
$file = 'pancakaki.db';
if (file_exists($file)) {
    echo "File database DITEMUKAN. ";
    if (is_writable($file)) {
        echo "File BISA ditulis.";
    } else {
        echo "File TIDAK BISA ditulis (Cek Permission).";
    }
} else {
    echo "File database TIDAK ADA di folder ini. Lokasi saat ini: " . getcwd();
}
?>