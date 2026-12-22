let currentPohon = "";

$(document).ready(function() {		

    // 1. Cek parameter di URL (Contoh: index.html?pohon=Nama+Pohon)
    const urlParams = new URLSearchParams(window.location.search);
		const isAdmin = urlParams.get('admin');
    const pohonUrl = urlParams.get('pohon');
		
		if (isAdmin !== '1') {
				$('.tree-selector').hide(); 
				$('#chart-container').hide(); 
		}

    if (pohonUrl) {
        currentPohon = pohonUrl;
        // Sembunyikan tombol-tombol admin jika diakses via share link (Opsional)
        $('.tree-selector').hide(); 
				$('#chart-container').show(); 
    }

    initDaftarPohon();

    $('#pilih-pohon').on('change', function() {
        currentPohon = $(this).val();
        // Update URL tanpa reload halaman agar bisa di-copy filenya
        const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + '?pohon=' + encodeURIComponent(currentPohon);
        window.history.pushState({path:newUrl}, '', newUrl);
        
        renderChart(currentPohon);
    });
});

// Tambahkan fungsi Share di dalam file ini
function sharePohon() {
    const shareUrl = window.location.href;
    
    // Gunakan SweetAlert untuk menampilkan link
    Swal.fire({
        title: 'Bagikan Pohon Ini',
        html: `
            <p style="font-size:13px">Salin link di bawah ini untuk membagikan silsilah <b>${currentPohon}</b>:</p>
            <input type="text" id="share-link" class="swal2-input" value="${shareUrl}" readonly onclick="this.select()">
        `,
        confirmButtonText: '<i class="fas fa-copy"></i> Salin Link',
        showCancelButton: true,
        cancelButtonText: 'Tutup'
    }).then((result) => {
        if (result.isConfirmed) {
            const copyText = document.getElementById("share-link");
            copyText.select();
            document.execCommand("copy");
            Swal.fire('Tersalin!', 'Link berhasil disalin ke clipboard.', 'success');
        }
    });
}

function initDaftarPohon() {
    fetch('api.php?get_list=1')
        .then(res => res.json())
        .then(list => {
            const select = $('#pilih-pohon');
            select.empty();
            
            list.forEach((p) => {
                // Jika currentPohon sudah terisi dari URL, set selected di dropdown
                const isSelected = (p === currentPohon) ? 'selected' : '';
                select.append(`<option value="${p}" ${isSelected}>${p}</option>`);
            });

            // Jika URL kosong, ambil yang pertama dari list
            if (!currentPohon && list.length > 0) {
                currentPohon = list[0];
            }

            renderChart(currentPohon);
        });
}

// Fungsi renderChart tetap sama, namun pastikan memanggil currentPohon yang sudah di-set

function renderChart(namaPohon) {
    if (!namaPohon) return;
    const container = $('#chart-container');
    
    // Reset kontainer agar bersih dari sisa pohon sebelumnya
    container.off().empty().removeClass('orgchart-container');

    fetch(`api.php?pohon=${encodeURIComponent(namaPohon)}`)
        .then(res => res.json())
        .then(data => {
            if (!data || Object.keys(data).length === 0) {
                container.html('<div style="padding-top:50px;">Pohon ini kosong.</div>');
                return;
            }

            container.orgchart({
                'data': data,
                'nodeContent': 'title',
                'nodeID': 'id',
                'pan': true,
                'zoom': true,
                'zoominLimit': 7,
                'zoomoutLimit': 0.01,
                'verticalLevel': 3, // Cucu ke bawah otomatis vertikal
                'createNode': function($node, nodeData) {
                    $node.addClass('level-' + nodeData.level);
                    $node.on('click', function(e) {
                        if ($(e.target).is('.edge')) return;
                        showMenu(nodeData);
                    });
                }
            });

            // --- LOGIKA AUTOFIT KHUSUS ANAK ---
						/*
            setTimeout(() => {
                const $chart = container.find('.orgchart');
                if ($chart.length) {
                    // Reset transform dulu untuk hitung lebar asli murni
                    $chart.css({'transform': 'none', 'transition': 'none', 'display': 'inline-block'});

                    const containerW = container.width();
                    // Ambil lebar baris anak (Level 2)
                    // Jika anak banyak, elemen .nodes pertama biasanya yang paling lebar secara horizontal
                    const $firstChildRow = $chart.find('.nodes').first();
                    const chartW = $firstChildRow.length ? $firstChildRow.outerWidth() : $chart.outerWidth();

                    // Hitung skala (Lebar Layar / Lebar Barisan Anak)
                    // Beri padding 40px agar tidak mepet tembok
                    let scale = (containerW - 40) / chartW;
                    
                    // Batasi agar tidak terlalu besar jika anaknya sedikit (max scale 1)
                    if (scale > 1) scale = 1;

                    // Terapkan skala agar pas di tengah
                    $chart.css({
                        'transform': `scale(${scale})`,
                        'transform-origin': 'center top',
                        'margin': '0 auto',
                        'transition': 'transform 0.5s ease-out'
                    });
                }
            }, 500); // Beri jeda agar DOM selesai dirender sempurna
						*/
        }).catch(err => console.error("Gagal render:", err));
}

function showMenu(nodeData) {
    Swal.fire({
        title: nodeData.raw_nama,
        text: "Menu Kelola Keluarga",
        icon: 'info',
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-plus"></i> Tambah Anak',
        denyButtonText: '<i class="fas fa-edit"></i> Edit / Hapus',
        confirmButtonColor: '#3498db',
        denyButtonColor: '#f39c12'
    }).then((result) => {
        if (result.isConfirmed) formTambah(nodeData.id, nodeData.raw_nama);
        else if (result.isDenied) formEdit(nodeData);
    });
}

function formTambah(parentId, parentName) {
    Swal.fire({
        title: 'Tambah Anak',
        html: `
            <p style="font-size:12px">Keturunan dari <b>${parentName}</b></p>
            <input id="in-nama" class="swal2-input" placeholder="Nama">
            <input id="in-pasangan" class="swal2-input" placeholder="Pasangan">
            <input id="in-title" class="swal2-input" placeholder="Keterangan">
        `,
        preConfirm: () => {
            const nama = $('#in-nama').val();
            if (!nama) return Swal.showValidationMessage('Nama wajib diisi!');
            return { 
                action: 'tambah', 
                parent_id: parentId, 
                nama_pohon: currentPohon, 
                nama, 
                pasangan: $('#in-pasangan').val(), 
                title: $('#in-title').val() 
            }
        }
    }).then(res => { if(res.isConfirmed) kirimData(res.value); });
}

function formEdit(nodeData) {
    Swal.fire({
        title: 'Edit Data',
        html: `
            <input id="ed-nama" class="swal2-input" value="${nodeData.raw_nama || ''}" placeholder="Nama">
            <input id="ed-pasangan" class="swal2-input" value="${nodeData.raw_pasangan || ''}" placeholder="Pasangan">
            <input id="ed-title" class="swal2-input" value="${nodeData.raw_title || ''}" placeholder="Keterangan">
            <hr>
            <button type="button" onclick="hapusNode(${nodeData.id}, '${nodeData.raw_nama}')" class="swal2-confirm swal2-styled" style="background-color:#e74c3c;">Hapus Anggota</button>
        `,
        preConfirm: () => {
            const nama = $('#ed-nama').val();
            if (!nama) return Swal.showValidationMessage('Nama wajib diisi!');
            return { 
                action: 'edit', 
                id: nodeData.id, 
                nama: nama, 
                pasangan: $('#ed-pasangan').val(), 
                title: $('#ed-title').val() 
            }
        }
    }).then(res => { if(res.isConfirmed) kirimData(res.value); });
}

function formPohonBaru() {
    Swal.fire({
        title: 'Buat Pohon Baru',
        html: `
            <input id="p-pohon" class="swal2-input" placeholder="Nama Kelompok (Contoh: Bani Yusuf)">
            <hr>
            <input id="p-kepala" class="swal2-input" placeholder="Nama Kepala (Aki)">
            <input id="p-pasangan" class="swal2-input" placeholder="Pasangan (Nini)">
        `,
        preConfirm: () => {
            const p = $('#p-pohon').val();
            const n = $('#p-kepala').val();
            if (!p || !n) return Swal.showValidationMessage('Nama Pohon & Kepala wajib ada!');
            return { action: 'buat_pohon_baru', nama_pohon: p, nama: n, pasangan: $('#p-pasangan').val() }
        }
    }).then(res => {
        if(res.isConfirmed) {
            currentPohon = res.value.nama_pohon;
            kirimData(res.value, true); // True untuk refresh list pohon
        }
    });
}

function formEditPohon() {
    if (!currentPohon) return;

    Swal.fire({
        title: 'Edit Nama Kelompok Keluarga',
        input: 'text',
        inputValue: currentPohon,
        inputLabel: 'Masukkan nama baru untuk seluruh pohon ini',
        showCancelButton: true,
        confirmButtonText: 'Simpan Perubahan',
        preConfirm: (namaBaru) => {
            if (!namaBaru) return Swal.showValidationMessage('Nama tidak boleh kosong!');
            return {
                action: 'edit_nama_pohon',
                nama_pohon_lama: currentPohon,
                nama_pohon_baru: namaBaru
            }
        }
    }).then(res => {
        if (res.isConfirmed) {
            fetch('proses.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(res.value)
            })
            .then(r => r.json())
            .then(data => {
                if (data.status === 'success') {
                    currentPohon = res.value.nama_pohon_baru; // Update state lokal
                    Swal.fire('Berhasil!', 'Nama pohon telah diperbarui.', 'success');
                    initDaftarPohon(); // Refresh dropdown
                }
            });
        }
    });
}

window.hapusNode = function(id, nama) {
    Swal.fire({ 
        title: 'Hapus ' + nama + '?', 
        text: "Keturunan di bawahnya mungkin tidak akan terlihat lagi.",
        icon: 'warning', 
        showCancelButton: true, 
        confirmButtonColor: '#d33', 
        confirmButtonText: 'Ya, Hapus!' 
    }).then(res => { 
        if(res.isConfirmed) kirimData({ action: 'hapus', id: id }); 
    });
}

function kirimData(payload, refreshList = false) {
    fetch('proses.php', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(payload) 
    })
    .then(r => r.json())
    .then(res => { 
        if(res.status === 'success') { 
            Swal.fire('Berhasil!', '', 'success'); 
            if (refreshList) {
                initDaftarPohon();
            } else {
                renderChart(currentPohon); 
            }
        } else {
            Swal.fire('Gagal', res.message || 'Terjadi kesalahan', 'error');
        }
    });
}

function resetView() { $('.orgchart').css('transform', 'matrix(1, 0, 0, 1, 0, 0)'); }