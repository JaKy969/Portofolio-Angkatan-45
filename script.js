let dataPortofolio = [];
let siswaKelasAktif = [];
let indeksPasanganSaatIni = 0;
let sedangAnimasi = false;
let errorMuatJson = '';

async function muatDataPortofolio() {
    if (dataPortofolio.length > 0) return dataPortofolio;

    try {
        errorMuatJson = '';
        const respon = await fetch('./Portofolio.json');
        if (!respon.ok) {
            throw new Error(`Gagal memuat Portofolio.json (${respon.status})`);
        }
        const json = await respon.json();
        if (!Array.isArray(json)) {
            throw new Error('Format Portofolio.json tidak sesuai.');
        }
        dataPortofolio = json;
    } catch (err) {
        errorMuatJson = 'Data tidak dapat dibaca dari Portofolio.json. Pastikan web dijalankan melalui server lokal (misalnya Live Server).';
        console.error(err);
    }

    return dataPortofolio;
}

muatDataPortofolio();

function ambilSiswaBerdasarkanKelas(nomorKelas) {
    const namaKelas = `XI-${nomorKelas}`;
    const itemKelas = dataPortofolio.find((k) => k.Kelas === namaKelas);
    return itemKelas && Array.isArray(itemKelas.Anggota_kelas)
        ? itemKelas.Anggota_kelas
        : [];
}

function adalahLinkValid(link) {
    return typeof link === 'string' && /^https?:\/\/.+/i.test(link.trim());
}

function escapeHTML(teks) {
    return String(teks)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function buatSiluetSVG() {
    return `
    <div class="silhouette-wrapper">
        <svg class="silhouette-svg" viewBox="0 0 300 340" xmlns="http://www.w3.org/2000/svg">
            <circle cx="150" cy="115" r="65" fill="#9ea7b3" stroke="#f3d9b1" stroke-width="6"/>
            <path d="M 35 340 C 35 245, 85 205, 150 205 C 215 205, 265 245, 265 340 Z" fill="#9ea7b3" stroke="#f3d9b1" stroke-width="6"/>
        </svg>
    </div>`;
}

function buatSlotSiswaHTML(siswa, alignClass = '') {
    const namaAman = escapeHTML(siswa.Nama);
    const linkAsli = (siswa.Link || '').trim();
    const punyaLink = adalahLinkValid(linkAsli);

    if (punyaLink) {
        const linkAman = escapeHTML(linkAsli);
        return `
        <div class="student-slot">
            <div class="student-info ${alignClass}">
                <a href="${linkAman}" target="_blank" rel="noopener noreferrer" class="student-name">${namaAman}</a>
            </div>
            ${buatSiluetSVG()}
        </div>`;
    }

    const catatanAman = escapeHTML(linkAsli || 'Link tidak tersedia');
    return `
    <div class="student-slot">
        <div class="student-info ${alignClass}">
            <span class="student-name no-link">${namaAman}</span>
            <p class="student-desc note-badge">${catatanAman}</p>
        </div>
        ${buatSiluetSVG()}
    </div>`;
}

function renderPasanganSiswa() {
    const container = document.getElementById('student-pair-container');
    if (!container) return;

    if (errorMuatJson) {
        container.innerHTML = `<p class="student-desc note-badge">${escapeHTML(errorMuatJson)}</p>`;
        return;
    }

    const total = siswaKelasAktif.length;
    if (total === 0) {
        container.innerHTML = `<p class="student-desc">Belum ada data siswa untuk kelas ini.</p>`;
        return;
    }

    const idxKiri = indeksPasanganSaatIni % total;
    const idxKanan = (indeksPasanganSaatIni + 1) % total;

    const siswaKiri = siswaKelasAktif[idxKiri];
    const siswaKanan = siswaKelasAktif[idxKanan];

    container.innerHTML =
        buatSlotSiswaHTML(siswaKiri, '') +
        buatSlotSiswaHTML(siswaKanan, 'right-align');
}

function geserSiswa(arah) {
    if (sedangAnimasi || siswaKelasAktif.length === 0) return;
    sedangAnimasi = true;

    const container = document.getElementById('student-pair-container');
    container.classList.add('fade-slide');

    setTimeout(() => {
        const total = siswaKelasAktif.length;
        indeksPasanganSaatIni = (indeksPasanganSaatIni + (arah * 2) + total) % total;
        renderPasanganSiswa();
        container.classList.remove('fade-slide');
        sedangAnimasi = false;
    }, 220);
}

const detailSection = document.getElementById('student-detail-section');
let touchStartX = 0;

if (detailSection) {
    detailSection.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    detailSection.addEventListener('touchend', (e) => {
        const touchEndX = e.changedTouches[0].screenX;
        const selisih = touchStartX - touchEndX;
        if (Math.abs(selisih) > 40) {
            geserSiswa(selisih > 0 ? 1 : -1);
        }
    }, { passive: true });

    detailSection.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaX) > 25) {
            e.preventDefault();
            geserSiswa(e.deltaX > 0 ? 1 : -1);
        }
    }, { passive: false });
}

function toggleDropdown() {
    const dropdown = document.getElementById('kelas-dropdown');
    dropdown.classList.toggle('show');
}

window.addEventListener('click', function(e) {
    if (!e.target.closest('.pilih-kelas-wrapper')) {
        const dropdown = document.getElementById('kelas-dropdown');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
    }
});

function setNavbarFixedMode(isFixed) {
    const navbar = document.getElementById('main-navbar');
    const mainContent = document.getElementById('main-content');
    if (isFixed) {
        navbar.classList.remove('scrollable-nav');
        mainContent.classList.remove('no-top-margin');
    } else {
        navbar.classList.add('scrollable-nav');
        mainContent.classList.add('no-top-margin');
    }
}

function bukaAboutUs(event) {
    if (event) event.preventDefault();

    const dropdown = document.getElementById('kelas-dropdown');
    if (dropdown) dropdown.classList.remove('show');

    setNavbarFixedMode(true);
    document.body.style.overflowY = 'hidden';
    window.scrollTo({ top: 0 });

    document.getElementById('home-view').classList.add('hidden');
    document.getElementById('kelas-view').classList.add('hidden');
    document.getElementById('project-view').classList.add('hidden');

    const aboutView = document.getElementById('about-view');
    aboutView.classList.remove('hidden');

    const overlay = document.getElementById('about-overlay-content');
    if (overlay) {
        overlay.style.animation = 'none';
        void overlay.offsetWidth;
        overlay.style.animation = '';
    }

    const navHome = document.getElementById('nav-home');
    navHome.textContent = 'BACK';
    navHome.classList.remove('active');
    document.getElementById('nav-about').classList.add('active');
    document.getElementById('nav-project').classList.remove('active');
}

function bukaProject(event) {
    if (event) event.preventDefault();

    const dropdown = document.getElementById('kelas-dropdown');
    if (dropdown) dropdown.classList.remove('show');

    setNavbarFixedMode(false);
    document.body.style.overflowY = 'auto';
    window.scrollTo({ top: 0 });

    document.getElementById('home-view').classList.add('hidden');
    document.getElementById('kelas-view').classList.add('hidden');
    document.getElementById('about-view').classList.add('hidden');
    document.getElementById('project-view').classList.remove('hidden');

    const navHome = document.getElementById('nav-home');
    navHome.textContent = 'BACK';
    navHome.classList.remove('active');
    document.getElementById('nav-about').classList.remove('active');
    document.getElementById('nav-project').classList.add('active');
}

async function bukaKelas(nomor) {
    document.getElementById('kelas-dropdown').classList.remove('show');
    document.getElementById('home-view').classList.add('hidden');
    document.getElementById('about-view').classList.add('hidden');
    document.getElementById('project-view').classList.add('hidden');

    const kelasView = document.getElementById('kelas-view');
    kelasView.classList.remove('kelas-theme-1', 'kelas-theme-2', 'kelas-theme-3', 'kelas-theme-4');
    kelasView.classList.add(`kelas-theme-${nomor}`);

    setNavbarFixedMode(true);
    const navHome = document.getElementById('nav-home');
    navHome.textContent = 'HOME';
    navHome.classList.remove('active');
    document.getElementById('nav-about').classList.remove('active');
    document.getElementById('nav-project').classList.remove('active');

    const skeleton = document.getElementById('skeleton-loader');
    const actualContent = document.getElementById('actual-content');
    skeleton.classList.remove('hidden');
    actualContent.classList.add('hidden');

    document.body.style.overflowY = 'auto';
    window.scrollTo({ top: 0 });

    const folder = `assets/XI-${nomor}`;
    document.getElementById('img-student').src = `${folder}/XI-${nomor}Student.png`;
    document.getElementById('img-star').src = `${folder}/BlueStar-${nomor}.png`;
    document.getElementById('img-title').src = `${folder}/KelasXI-${nomor}.png`;
    document.getElementById('img-ball').src = `${folder}/BlueBall-${nomor}.png`;
    document.getElementById('img-tri-right').src = `${folder}/TriangleLeftBottom-${nomor}.png`;
    document.getElementById('img-tri-left').src = `${folder}/TriangleLeftBottom-${nomor}.png`;

    const imgFlower = document.getElementById('img-flower');
    if (nomor === 1) {
        imgFlower.src = `${folder}/BlueFlower-1.png`;
        imgFlower.classList.remove('hidden');
    } else {
        imgFlower.src = '';
        imgFlower.classList.add('hidden');
    }

    const studentFolder = `assets/XI-${nomor}Students`;
    document.getElementById('std-deco-bang').src = `${studentFolder}/Blue!-${nomor}.png`;
    document.getElementById('std-deco-camera').src = `${studentFolder}/BlueCamera-${nomor}.png`;
    
    const imgBg = document.getElementById('std-deco-bg');
    imgBg.src = `${studentFolder}/BlueBG-${nomor}.png`;
    imgBg.classList.remove('hidden');

    const imgCat = document.getElementById('std-deco-cat');
    const imgCenter = document.getElementById('std-deco-center');

    if (nomor === 4) {
        imgCat.src = `${studentFolder}/BrownCat-4.png`;
        imgCat.className = 'std-deco-cat';
        imgCat.classList.remove('hidden');

        imgCenter.src = '';
        imgCenter.className = 'hidden';
    } else {
        imgCat.src = '';
        imgCat.classList.add('hidden');

        if (nomor === 1) {
            imgCenter.src = `${studentFolder}/BlueCloud-1.png`;
            imgCenter.className = 'std-deco-cloud';
            imgCenter.classList.remove('hidden');
        } else if (nomor === 2) {
            imgCenter.src = `${studentFolder}/RedStrawberry-2.png`;
            imgCenter.className = 'std-deco-strawberry';
            imgCenter.classList.remove('hidden');
        } else if (nomor === 3) {
            imgCenter.src = `${studentFolder}/GreenBush-3.png`;
            imgCenter.className = 'std-deco-bush';
            imgCenter.classList.remove('hidden');
        }
    }

    await muatDataPortofolio();
    siswaKelasAktif = ambilSiswaBerdasarkanKelas(nomor);
    indeksPasanganSaatIni = 0;
    renderPasanganSiswa();

    kelasView.classList.remove('hidden');

    setTimeout(() => {
        skeleton.classList.add('hidden');
        actualContent.classList.remove('hidden');
    }, 700);
}

function kembaliKeHome(event) {
    if (event) event.preventDefault();
    
    setNavbarFixedMode(true);
    document.body.style.overflowY = 'hidden';
    window.scrollTo({ top: 0 });

    document.getElementById('kelas-view').classList.add('hidden');
    document.getElementById('about-view').classList.add('hidden');
    document.getElementById('project-view').classList.add('hidden');
    document.getElementById('home-view').classList.remove('hidden');

    const navHome = document.getElementById('nav-home');
    navHome.textContent = 'HOME';
    navHome.classList.add('active');
    document.getElementById('nav-about').classList.remove('active');
    document.getElementById('nav-project').classList.remove('active');
}