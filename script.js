
async function loadComponent(elementId, filePath) {
    const element = document.getElementById(elementId);

    if (!element) return;

    try {
        const response = await fetch(filePath);

        if (!response.ok) {
            throw new Error(`Gagal memuat ${filePath}`);
        }

        element.innerHTML = await response.text();
    } catch (error) {
        console.error(error);
    }
}

async function initializePage() {
    const isYearPage = /\/inovasi\/\d{4}\.html$/.test(
        window.location.pathname
    );

    const basePath = isYearPage ? '../' : '';

    await Promise.all([
        loadComponent('header', `${basePath}components/header.html`),
        loadComponent('footer', `${basePath}components/footer.html`)
    ]);

    // Sesuaikan tautan header pada halaman tahunan.
    if (isYearPage) {
        document.querySelectorAll('#header a[href]').forEach((link) => {
            const href = link.getAttribute('href');

            if (
                href &&
                !href.startsWith('http://') &&
                !href.startsWith('https://') &&
                !href.startsWith('#') &&
                !href.startsWith('mailto:') &&
                !href.startsWith('tel:')
            ) {
                link.setAttribute('href', `../${href}`);
            }
        });
    }


    // Dropdown Inovasi untuk tampilan mobile dan tablet.
    document.querySelectorAll('.inovasi-toggle').forEach((toggle) => {
        const dropdown = toggle.closest('.inovasi-dropdown');
        const menu = dropdown.querySelector('.dropdown-menu');
        const link = dropdown.querySelector('.inovasi-link');
        const icon = toggle.querySelector('i');

        function resetMobileDropdown() {
            // Hapus semua inline style yang hanya diperlukan di mobile.
            [
                'display',
                'position',
                'visibility',
                'opacity',
                'height',
                'overflow',
                'width',
                'min-width',
                'margin',
                'padding',
                'transform',
                'box-shadow'
            ].forEach((property) => {
                menu.style.removeProperty(property);
            });

            // Kembalikan status dan warna dropdown.
            menu.classList.remove('menu-open');
            dropdown.classList.remove('inovasi-open');
            toggle.setAttribute('aria-expanded', 'false');

            link.style.removeProperty('color');
            toggle.style.removeProperty('color');

            if (icon) {
                icon.style.removeProperty('color');
                icon.style.removeProperty('transform');
            }
        }

        toggle.addEventListener('click', function (event) {
            event.preventDefault();
            event.stopPropagation();

            if (window.innerWidth >= 992) return;

            const shouldOpen = !menu.classList.contains('menu-open');

            menu.classList.toggle('menu-open', shouldOpen);
            dropdown.classList.toggle('inovasi-open', shouldOpen);
            toggle.setAttribute('aria-expanded', String(shouldOpen));

            if (shouldOpen) {
                menu.style.setProperty('display', 'block', 'important');
                menu.style.setProperty('position', 'static', 'important');
                menu.style.setProperty('visibility', 'visible', 'important');
                menu.style.setProperty('opacity', '1', 'important');
                menu.style.setProperty('height', 'auto', 'important');
                menu.style.setProperty('overflow', 'visible', 'important');

                const color = '#0D6EFD';

                link.style.setProperty('color', color, 'important');
                toggle.style.setProperty('color', color, 'important');

                if (icon) {
                    icon.style.setProperty('color', color, 'important');
                    icon.style.setProperty(
                        'transform',
                        'rotate(180deg)',
                        'important'
                    );
                }
            } else {
                resetMobileDropdown();
            }
        });

        // Bersihkan perubahan mobile saat kembali ke desktop.
        window.addEventListener('resize', function () {
            if (window.innerWidth >= 992) {
                resetMobileDropdown();
            }
        });
    });


    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 1000,
            once: true
        });
    }

    const navbar = document.querySelector('.navbar-custom');

    function updateNavbar() {
        if (!navbar) return;

        navbar.classList.toggle(
            'navbar-scrolled',
            window.scrollY > 50
        );
    }

    updateNavbar();
    window.addEventListener('scroll', updateNavbar);
}

initializePage();


/* ========================================
   GALERI CAROUSEL SI DINO
======================================== */

(() => {
    const slider = document.getElementById("galeriSlider");

    // Berhenti jika halaman bukan halaman galeri
    if (!slider) return;

    const track = document.getElementById("galeriTrack");
    const slides = Array.from(
        track.querySelectorAll(".galeri-slide")
    );
    const prevButton = document.getElementById("galeriPrev");
    const nextButton = document.getElementById("galeriNext");
    const dotsContainer = document.getElementById("galeriDots");
    const caption = document.getElementById("galeriCaption");

    if (slides.length === 0) return;

    let currentIndex = 0;

    // Memasang gambar dari atribut data-img-url
    slides.forEach((slide) => {
        const imageUrl = slide.dataset.imgUrl;

        if (imageUrl) {
            slide.style.backgroundImage =
                `url("${imageUrl}")`;
        }
    });

    // Membuat titik navigasi otomatis
    slides.forEach((slide, index) => {
        const dot = document.createElement("button");

        dot.type = "button";
        dot.className = "galeri-dot";
        dot.setAttribute(
            "aria-label",
            `Tampilkan gambar ${index + 1}`
        );

        dot.addEventListener("click", () => {
            showSlide(index);
        });

        dotsContainer.appendChild(dot);
    });

    const dots = Array.from(
        dotsContainer.querySelectorAll(".galeri-dot")
    );

    // Berpindah ke gambar tertentu
    function showSlide(index) {
        currentIndex = (index + slides.length) % slides.length;

        track.style.transform =
            `translateX(-${currentIndex * 100}%)`;

        dots.forEach((dot, dotIndex) => {
            dot.classList.toggle(
                "active",
                dotIndex === currentIndex
            );

            dot.setAttribute(
                "aria-current",
                dotIndex === currentIndex ? "true" : "false"
            );
        });

        caption.textContent =
            slides[currentIndex].dataset.caption ||
            `Dokumentasi Kegiatan ${currentIndex + 1}`;
    }

    // Tombol sebelumnya
    prevButton.addEventListener("click", () => {
        showSlide(currentIndex - 1);
    });

    // Tombol berikutnya
    nextButton.addEventListener("click", () => {
        showSlide(currentIndex + 1);
    });

    // Navigasi dengan keyboard saat slider difokuskan
    slider.tabIndex = 0;

    slider.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            showSlide(currentIndex - 1);
        }

        if (event.key === "ArrowRight") {
            event.preventDefault();
            showSlide(currentIndex + 1);
        }
    });

    // Tampilkan gambar pertama
    showSlide(0);
})();
