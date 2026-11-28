// Menampilkan atau menyembunyikan menu dropdown pilihan kelas
function toggleDropdown() {
    const dropdown = document.getElementById('kelas-dropdown');
    dropdown.classList.toggle('show');
}

// Menutup dropdown otomatis jika klik di luar area tombol
window.addEventListener('click', function(e) {
    if (!e.target.closest('.pilih-kelas-wrapper')) {
        const dropdown = document.getElementById('kelas-dropdown');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
    }
});

// Berpindah ke tampilan kelas yang dipilih (XI-1 sampai XI-4)
function bukaKelas(nomor) {
    document.getElementById('kelas-dropdown').classList.remove('show');
    document.getElementById('home-view').classList.add('hidden');
    document.getElementById('nav-home').classList.remove('active');

    // Tampilkan skeleton loader dan sembunyikan konten asli sementara
    const skeleton = document.getElementById('skeleton-loader');
    const actualContent = document.getElementById('actual-content');
    skeleton.classList.remove('hidden');
    actualContent.classList.add('hidden');

    // Izinkan halaman di-scroll ke bawah saat berada di halaman kelas
    document.body.style.overflowY = 'auto';
    window.scrollTo({ top: 0 });

    const folder = `assets/XI-${nomor}`;
    document.getElementById('img-student').src = `${folder}/XI-${nomor}Student.png`;
    document.getElementById('img-star').src = `${folder}/BlueStar-${nomor}.png`;
    document.getElementById('img-title').src = `${folder}/KelasXI-${nomor}.png`;
    document.getElementById('img-ball').src = `${folder}/BlueBall-${nomor}.png`;
    
    document.getElementById('img-tri-right').src = `${folder}/TriangleLeftBottom-${nomor}.png`;
    document.getElementById('img-tri-left').src = `${folder}/TriangleLeftBottom-${nomor}.png`;

    // Tampilkan BlueFlower hanya untuk XI-1, sembunyikan untuk XI-2 sampai XI-4
    const imgFlower = document.getElementById('img-flower');
    if (nomor === 1) {
        imgFlower.src = `${folder}/BlueFlower-1.png`;
        imgFlower.classList.remove('hidden');
    } else {
        imgFlower.src = '';
        imgFlower.classList.add('hidden');
    }

    document.getElementById('kelas-view').classList.remove('hidden');

    // Simulasi loading skeleton selama 800 milidetik sebelum konten muncul
    setTimeout(() => {
        skeleton.classList.add('hidden');
        actualContent.classList.remove('hidden');
    }, 800);
}

// Kembali ke tampilan awal (Home) saat klik menu HOME di navbar
function kembaliKeHome(event) {
    event.preventDefault();
    
    // Kunci kembali scroll di halaman Home
    document.body.style.overflowY = 'hidden';
    window.scrollTo({ top: 0 });

    document.getElementById('kelas-view').classList.add('hidden');
    document.getElementById('home-view').classList.remove('hidden');
    document.getElementById('nav-home').classList.add('active');
}