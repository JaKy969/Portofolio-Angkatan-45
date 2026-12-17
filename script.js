let dataPortofolio = null;
let siswaKelasAktif = [];
let indeksPasanganSaatIni = 0;
let sedangAnimasi = false;
let errorMuatJson = '';
let fotoPasanganTerakhir = ['', ''];

function tutupIntroNotice() {
    const modal = document.getElementById('intro-notice-modal');
    if (!modal) return;
    modal.classList.add('fade-out');
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('fade-out');
    }, 350);
}

async function muatDataPortofolio() {
    if (dataPortofolio) return dataPortofolio;

    try {
        errorMuatJson = '';
        const respon = await fetch('./Database.json');
        if (!respon.ok) {
            throw new Error(`Gagal memuat Database.json (${respon.status})`);
        }
        const json = await respon.json();
        if (!json || typeof json !== 'object') {
            throw new Error('Format Database.json tidak sesuai.');
        }
        dataPortofolio = json;
    } catch (err) {
        errorMuatJson = 'Data tidak dapat dibaca dari Database.json. Pastikan web dijalankan melalui server lokal (misalnya Live Server).';
        console.error(err);
    }

    return dataPortofolio;
}

muatDataPortofolio();

function ambilNomorAbsen(idStr) {
    if (typeof idStr !== 'string') return Number.MAX_SAFE_INTEGER;
    const bagian = idStr.split('.');
    if (bagian.length < 2) return Number.MAX_SAFE_INTEGER;
    const angka = parseInt(bagian[1], 10);
    return Number.isNaN(angka) ? Number.MAX_SAFE_INTEGER : angka;
}

function ambilSiswaBerdasarkanKelas(nomorKelas) {
    const namaKelas = `XI-${nomorKelas}`;
    const itemKelas = dataPortofolio && dataPortofolio[namaKelas];
    const daftar = itemKelas && Array.isArray(itemKelas.Anggota_kelas)
        ? [...itemKelas.Anggota_kelas]
        : [];

    daftar.sort((a, b) => ambilNomorAbsen(a.Id) - ambilNomorAbsen(b.Id));
    return daftar;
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

function buatSiluetSVG(extraClass = '') {
    return `
    <svg class="silhouette-svg ${extraClass}" viewBox="0 0 300 340" xmlns="http://www.w3.org/2000/svg">
        <circle cx="150" cy="115" r="65" fill="#9ea7b3" stroke="#f3d9b1" stroke-width="6"/>
        <path d="M 35 340 C 35 245, 85 205, 150 205 C 215 205, 265 245, 265 340 Z" fill="#9ea7b3" stroke="#f3d9b1" stroke-width="6"/>
    </svg>`;
}

function dapatkanKandidatPathFoto(siswa) {
    const namaFoto = (siswa.Foto || '').trim();
    const namaSiswa = (siswa.Nama || '').trim();
    const hasil = [];

    if (namaFoto) {
        hasil.push(`Profil/${encodeURIComponent(namaFoto)}`);
        const tanpaEkstensi = namaFoto.replace(/\.(jpg|jpeg|png|webp)$/i, '');
        if (tanpaEkstensi) {
            for (const ext of ['.jpg', '.jpeg', '.png', '.webp']) {
                const kandidat = `Profil/${encodeURIComponent(`${tanpaEkstensi}${ext}`)}`;
                if (!hasil.includes(kandidat)) hasil.push(kandidat);
            }
        }
    }

    if (namaSiswa) {
        for (const ext of ['.jpg', '.jpeg', '.png', '.webp']) {
            const kandidat = `Profil/${encodeURIComponent(`${namaSiswa}${ext}`)}`;
            if (!hasil.includes(kandidat)) hasil.push(kandidat);
        }
    }

    return hasil;
}

function cekSatuGambarAda(url) {
    return new Promise((resolve) => {
        if (!url) {
            resolve(false);
            return;
        }
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url;
    });
}

async function cariPathFotoProfil(siswa) {
    const kandidatList = dapatkanKandidatPathFoto(siswa);
    for (const url of kandidatList) {
        if (await cekSatuGambarAda(url)) {
            return url;
        }
    }
    return '';
}

function bukaZoomFoto(indexSiswa, slotIndex = 0) {
    const siswa = siswaKelasAktif[indexSiswa];
    const modal = document.getElementById('photo-zoom-modal');
    if (!siswa || !modal) return;

    const nama = siswa.Nama || 'Siswa';
    const noAbsen = ambilNomorAbsen(siswa.Id);
    const labelAbsen = noAbsen !== Number.MAX_SAFE_INTEGER ? `Absen ${noAbsen}` : '';
    const pathFoto = fotoPasanganTerakhir[slotIndex] || '';

    const mediaEl = document.getElementById('photo-zoom-media');
    const absenEl = document.getElementById('photo-zoom-absen');
    const nameEl = document.getElementById('photo-zoom-name');

    if (pathFoto) {
        mediaEl.innerHTML = `<img src="${escapeHTML(pathFoto)}" alt="Foto ${escapeHTML(nama)}" class="photo-zoom-img">`;
    } else {
        mediaEl.innerHTML = buatSiluetSVG('photo-zoom-silhouette');
    }

    absenEl.textContent = labelAbsen;
    absenEl.classList.toggle('hidden', !labelAbsen);
    nameEl.textContent = nama;

    modal.classList.remove('hidden');
}

function tutupZoomFoto(event) {
    const modal = document.getElementById('photo-zoom-modal');
    if (!modal) return;
    if (event && event.target !== modal && event.currentTarget !== modal) {
        return;
    }
    modal.classList.add('hidden');
}

window.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const zoomModal = document.getElementById('photo-zoom-modal');
        if (zoomModal && !zoomModal.classList.contains('hidden')) {
            zoomModal.classList.add('hidden');
            return;
        }
        const linkModal = document.getElementById('link-popup-modal');
        if (linkModal && !linkModal.classList.contains('hidden')) {
            linkModal.classList.add('hidden');
        }
    }
});

function buatFotoProfilHTML(siswa, indexSiswa, slotIndex, pathFoto, extraCardClass = '') {
    const namaAman = escapeHTML(siswa.Nama);
    const isiMedia = pathFoto
        ? `<img src="${pathFoto}" alt="Foto ${namaAman}" class="student-profile-img">`
        : buatSiluetSVG();

    return `
    <div class="silhouette-wrapper">
        <button 
            type="button"
            class="photo-card-frame ${extraCardClass}" 
            onclick="bukaZoomFoto(${indexSiswa}, ${slotIndex})"
            title="Klik untuk memperbesar foto ${namaAman}"
            aria-label="Perbesar foto ${namaAman}"
        >
            ${isiMedia}
        </button>
    </div>`;
}

function bukaPopupLink(nama, noAbsen, alasan) {
    const modal = document.getElementById('link-popup-modal');
    if (!modal) return;

    document.getElementById('popup-student-name').textContent = nama;
    document.getElementById('popup-student-id').textContent = noAbsen ? `Absen ${noAbsen}` : '';
    document.getElementById('popup-student-reason').textContent = alasan || 'tidak ada';
    modal.classList.remove('hidden');
}

function tutupPopupLink(event) {
    if (event && event.target !== document.getElementById('link-popup-modal') && event.currentTarget !== document.getElementById('link-popup-modal')) {
        return;
    }
    const modal = document.getElementById('link-popup-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

function klikNamaSiswa(event, indexSiswa) {
    const siswa = siswaKelasAktif[indexSiswa];
    if (!siswa) return;

    const linkAsli = (siswa.Link || '').trim();
    if (adalahLinkValid(linkAsli)) {
        return;
    }

    if (event) event.preventDefault();
    const noAbsen = ambilNomorAbsen(siswa.Id);
    const labelAbsen = noAbsen !== Number.MAX_SAFE_INTEGER ? String(noAbsen) : '';
    const alasan = linkAsli ? `Status: ${linkAsli}` : 'Link belum tersedia.';
    bukaPopupLink(siswa.Nama || 'Siswa', labelAbsen, alasan);
}

function buatSlotSiswaHTML(siswa, indexSiswa, slotIndex, pathFoto, alignClass = '', extraCardClass = '') {
    const namaAman = escapeHTML(siswa.Nama);
    const noAbsen = ambilNomorAbsen(siswa.Id);
    const labelAbsen = noAbsen !== Number.MAX_SAFE_INTEGER ? `Absen ${noAbsen}` : '';
    const linkAsli = (siswa.Link || '').trim();
    const punyaLink = adalahLinkValid(linkAsli);
    const hrefAttr = punyaLink ? `href="${escapeHTML(linkAsli)}" target="_blank" rel="noopener noreferrer"` : `href="#link-tidak-ada"`;

    return `
    <div class="student-slot">
        <div class="student-info ${alignClass}">
            ${labelAbsen ? `<p class="student-absen">${escapeHTML(labelAbsen)}</p>` : ''}
            <a ${hrefAttr} class="student-name" onclick="klikNamaSiswa(event, ${indexSiswa})">${namaAman}</a>
        </div>
        ${buatFotoProfilHTML(siswa, indexSiswa, slotIndex, pathFoto, extraCardClass)}
    </div>`;
}

async function renderPasanganSiswa() {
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

    const [pathFotoKiri, pathFotoKanan] = await Promise.all([
        cariPathFotoProfil(siswaKiri),
        cariPathFotoProfil(siswaKanan)
    ]);

    fotoPasanganTerakhir = [pathFotoKiri, pathFotoKanan];

    container.innerHTML =
        buatSlotSiswaHTML(siswaKiri, idxKiri, 0, pathFotoKiri, '', 'tilt-left') +
        buatSlotSiswaHTML(siswaKanan, idxKanan, 1, pathFotoKanan, 'right-align', 'tilt-right');
}

function geserSiswa(arah) {
    if (sedangAnimasi || siswaKelasAktif.length === 0) return;
    sedangAnimasi = true;

    const container = document.getElementById('student-pair-container');
    container.classList.add('fade-slide');

    setTimeout(async () => {
        const total = siswaKelasAktif.length;
        indeksPasanganSaatIni = (indeksPasanganSaatIni + (arah * 2) + total) % total;
        await renderPasanganSiswa();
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
    await renderPasanganSiswa();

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