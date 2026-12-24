(() => {
    const details = document.getElementById("galeriDetails");
    const message = document.getElementById("galeriMessage");
    if (!details || !message) return;

    const oldSlider = document.getElementById("galeriSlider");
    if (oldSlider) oldSlider.hidden = true;

    const safeText = (value = "") => String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);

    const formatDate = value => {
        if (!value) return "";
        const date = new Date(`${value}T00:00:00`);
        if (Number.isNaN(date.getTime())) return "";
        return date.toLocaleDateString("id-ID", {
            day: "numeric", month: "long", year: "numeric"
        });
    };

    function addStyles() {
        if (document.getElementById("galeri-modern-styles")) return;
        const style = document.createElement("style");
        style.id = "galeri-modern-styles";
        style.textContent = `
            #galeriDetails { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:28px; margin-top:32px!important; justify-items:stretch; }
            #galeriDetails:has(> .gallery-event:only-child) { grid-template-columns:minmax(0, min(760px, 100%)); justify-content:center; }
            #galeriDetails > .gallery-event:last-child:nth-child(odd):not(:only-child) { grid-column:1 / -1; width:min(100%, calc((100% - 28px) / 2)); justify-self:center; }
            @supports not selector(:has(*)) { #galeriDetails { grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr)); } #galeriDetails > .gallery-event:only-child { width:min(760px,100%); justify-self:center; } }
            .gallery-event { min-width:0; overflow:hidden; border:1px solid #e8edf4; border-radius:22px; background:#fff; box-shadow:0 8px 28px rgba(25,45,80,.07); transition:transform .25s ease,box-shadow .25s ease; }
            .gallery-event:hover { transform:translateY(-4px); box-shadow:0 15px 36px rgba(25,45,80,.12); }
            .gallery-collage { display:block; position:relative; height:360px; overflow:hidden; background:#101828; }
            .gallery-collage.count-1 { height:360px; }
            .gallery-collage.count-2,.gallery-collage.count-3 { height:360px; }
            .gallery-media { position:absolute; inset:0; display:block; width:100%; height:100%; min-width:0; min-height:0; overflow:hidden; padding:0; border:0; background:#101828; cursor:pointer; }
            .gallery-media:not(.active) { display:none; }
            .gallery-media img,.gallery-media video { object-fit:contain; background:#101828; }
            .gallery-carousel-arrow { position:absolute; z-index:4; top:50%; transform:translateY(-50%); display:grid; place-items:center; width:42px; height:42px; border:1px solid rgba(255,255,255,.55); border-radius:50%; color:#fff; background:rgba(15,35,65,.62); font-size:25px; line-height:1; cursor:pointer; transition:background .2s, opacity .2s; }
            .gallery-carousel-arrow:hover { background:rgba(15,35,65,.9); }
            .gallery-carousel-arrow.prev { left:14px; }
            .gallery-carousel-arrow.next { right:14px; }
            .gallery-carousel-count { position:absolute; z-index:4; right:14px; bottom:13px; padding:5px 10px; border-radius:20px; color:#fff; background:rgba(15,35,65,.68); font-size:12px; }
            .gallery-media[hidden] { display:none!important; }
            .gallery-media img,.gallery-media video { display:block; width:100%; height:100%; object-fit:contain; background:#101828; transition:transform .25s ease; }
            .gallery-media:hover img { transform:scale(1.015); }
            .gallery-media.is-video::after { content:'▶'; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); display:grid; place-items:center; width:48px; height:48px; border-radius:50%; color:#fff; background:rgba(15,35,65,.72); font-size:18px; pointer-events:none; }
            .gallery-more { position:absolute; inset:0; display:grid; place-items:center; color:#fff; background:rgba(13,31,58,.62); font-size:25px; font-weight:700; }
            .gallery-event-body { padding:22px 24px 24px; }
            .gallery-event-date { margin:0 0 9px; color:#64748b; font-size:13px; font-weight:600; }
            .gallery-event-title { margin:0 0 10px; color:#17366d; font-size:20px; font-weight:700; line-height:1.35; }
            .gallery-event-description { margin:0 0 17px; color:#596579; font-size:14px; line-height:1.7; white-space:pre-line; }
            .gallery-event-meta { display:flex; align-items:center; gap:7px; color:#64748b; font-size:12px; font-weight:600; }
            .gallery-viewer { position:fixed; z-index:2000; inset:0; display:none; align-items:center; justify-content:center; padding:66px 76px 70px; overflow:hidden; overscroll-behavior:contain; background:rgba(5,13,28,.96); }
            .gallery-viewer.open { display:flex; }
            .gallery-viewer-content { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; width:min(1100px,100%); height:100%; min-width:0; min-height:0; gap:12px; }
            .gallery-viewer-media { display:flex; flex-direction:column; align-items:flex-start; justify-content:flex-start; width:100%; height:100%; flex:1 1 0; min-width:0; min-height:0; overflow:auto; overscroll-behavior:contain; scrollbar-width:none; -ms-overflow-style:none; }
            .gallery-viewer-media::-webkit-scrollbar { width:0; height:0; }
            .gallery-viewer-media img { display:block; flex:none; width:auto; height:auto; max-width:none; max-height:none; object-fit:contain; }
            .gallery-viewer-media video { display:block; width:auto; height:auto; max-width:100%; max-height:100%; object-fit:contain; }
            .gallery-viewer-close { position:fixed; z-index:5; top:16px; right:18px; width:42px; height:42px; border:0; border-radius:50%; color:#fff; background:rgba(255,255,255,.16); font-size:27px; cursor:pointer; }
            .gallery-viewer-caption { flex:none; color:#fff; text-align:center; font-size:14px; padding:0 12px 10px; }
            .gallery-viewer-nav { position:fixed; z-index:5; top:50%; transform:translateY(-50%); width:46px; height:46px; border:1px solid rgba(255,255,255,.3); border-radius:50%; color:#fff; background:rgba(255,255,255,.16); font-size:30px; line-height:1; cursor:pointer; }
            .gallery-viewer-nav.prev { left:16px; } .gallery-viewer-nav.next { right:16px; }
            .gallery-viewer-tools { position:fixed; z-index:5; top:17px; left:50%; transform:translateX(-50%); display:flex; gap:7px; }
            .gallery-viewer-tools button { min-width:40px; height:38px; padding:0 10px; border:1px solid rgba(255,255,255,.25); border-radius:20px; color:#fff; background:rgba(255,255,255,.14); font-size:17px; cursor:pointer; }
            .gallery-viewer-count { color:#dbeafe; font-size:13px; }
            @media(max-width:767px) {
                #galeriDetails { grid-template-columns:1fr; gap:20px; }
                .gallery-collage,.gallery-collage.count-1,.gallery-collage.count-2,.gallery-collage.count-3 { height:260px; }
                #galeriDetails > .gallery-event:last-child:nth-child(odd):not(:only-child) { width:100%; }
                .gallery-event-body { padding:19px; }
                .gallery-event-title { font-size:18px; }
                .gallery-viewer { padding:62px 48px 24px; }
                .gallery-viewer-content { height:100%; width:100%; }
                .gallery-viewer-nav { width:38px; height:38px; font-size:25px; }
                .gallery-viewer-nav.prev { left:7px; } .gallery-viewer-nav.next { right:7px; }
                .gallery-viewer-tools { top:18px; left:12px; transform:none; }
                .gallery-viewer-tools button { min-width:34px; height:34px; padding:0 8px; }
                .gallery-viewer-close { top:14px; right:12px; width:36px; height:36px; }
            }
        `;
        document.head.appendChild(style);
    }

    let viewerState = { items: [], index: 0, title: "", zoom: 1 };

    function ensureViewer() {
        let viewer = document.getElementById("galleryViewer");
        if (viewer) return viewer;
        viewer = document.createElement("div");
        viewer.id = "galleryViewer";
        viewer.className = "gallery-viewer";
        viewer.setAttribute("role", "dialog");
        viewer.setAttribute("aria-modal", "true");
        viewer.setAttribute("aria-label", "Pratinjau dokumentasi");
        viewer.innerHTML = `
            <button class="gallery-viewer-close" type="button" aria-label="Tutup">×</button>
            <div class="gallery-viewer-tools">
                <button type="button" data-zoom="out" aria-label="Perkecil">−</button>
                <button type="button" data-zoom="reset" aria-label="Atur ulang zoom">100%</button>
                <button type="button" data-zoom="in" aria-label="Perbesar">+</button>
            </div>
            <button class="gallery-viewer-nav prev" type="button" aria-label="Dokumentasi sebelumnya">‹</button>
            <div class="gallery-viewer-content">
                <div class="gallery-viewer-media"></div>
                <div class="gallery-viewer-caption"></div>
            </div>
            <button class="gallery-viewer-nav next" type="button" aria-label="Dokumentasi berikutnya">›</button>`;
        document.body.appendChild(viewer);

        const close = () => {
            viewer.classList.remove("open");
            viewer.querySelector(".gallery-viewer-media").replaceChildren();
            viewerState = { items: [], index: 0, title: "", zoom: 1 };
        };
        viewer.querySelector(".gallery-viewer-close").addEventListener("click", close);
        viewer.addEventListener("click", event => { if (event.target === viewer) close(); });
        viewer.querySelector(".gallery-viewer-nav.prev").addEventListener("click", () => showViewerItem(viewerState.index - 1));
        viewer.querySelector(".gallery-viewer-nav.next").addEventListener("click", () => showViewerItem(viewerState.index + 1));
        viewer.querySelectorAll("[data-zoom]").forEach(button => button.addEventListener("click", () => {
            const action = button.dataset.zoom;
            if (action === "in") viewerState.zoom = Math.min(4, viewerState.zoom + 0.25);
            else if (action === "out") viewerState.zoom = Math.max(1, viewerState.zoom - 0.25);
            else viewerState.zoom = 1;
            applyViewerZoom();
        }));
        window.addEventListener("resize", () => {
            if (viewer.classList.contains("open") && viewerState.zoom === 1) applyViewerZoom();
        });
        document.addEventListener("keydown", event => {
            if (!viewer.classList.contains("open")) return;
            if (event.key === "Escape") close();
            if (event.key === "ArrowLeft") showViewerItem(viewerState.index - 1);
            if (event.key === "ArrowRight") showViewerItem(viewerState.index + 1);
            if (event.key === "+" || event.key === "=") { viewerState.zoom = Math.min(4, viewerState.zoom + .25); applyViewerZoom(); }
            if (event.key === "-") { viewerState.zoom = Math.max(1, viewerState.zoom - .25); applyViewerZoom(); }
        });
        return viewer;
    }

    function applyViewerZoom() {
        const viewer = document.getElementById("galleryViewer");
        if (!viewer) return;
        const holder = viewer.querySelector(".gallery-viewer-media");
        const img = holder.querySelector("img");
        const reset = viewer.querySelector('[data-zoom="reset"]');
        if (reset) reset.textContent = `${Math.round(viewerState.zoom * 100)}%`;
        if (!img || !img.naturalWidth || !holder.clientWidth || !holder.clientHeight) return;

        // Fit both portrait and landscape images inside the visible viewer area.
        const fitScale = Math.min(
            holder.clientWidth / img.naturalWidth,
            holder.clientHeight / img.naturalHeight,
            1
        );
        const displayWidth = Math.max(1, Math.round(img.naturalWidth * fitScale * viewerState.zoom));
        const displayHeight = Math.max(1, Math.round(img.naturalHeight * fitScale * viewerState.zoom));
        img.style.width = `${displayWidth}px`;
        img.style.height = `${displayHeight}px`;
        img.style.maxWidth = "none";
        img.style.maxHeight = "none";
        img.style.flex = "none";
        // Center each axis independently when the image is smaller than the viewport.
        // If it overflows an axis, keep its origin at zero so it remains scrollable.
        img.style.marginLeft = `${Math.max(0, (holder.clientWidth - displayWidth) / 2)}px`;
        img.style.marginTop = `${Math.max(0, (holder.clientHeight - displayHeight) / 2)}px`;

        const targetLeft = displayWidth > holder.clientWidth
            ? (displayWidth - holder.clientWidth) / 2 : 0;
        const targetTop = displayHeight > holder.clientHeight
            ? (displayHeight - holder.clientHeight) / 2 : 0;
        requestAnimationFrame(() => {
            holder.scrollLeft = targetLeft;
            holder.scrollTop = targetTop;
        });
    }

    function showViewerItem(nextIndex) {
        const viewer = ensureViewer();
        if (!viewerState.items.length) return;
        viewerState.index = (nextIndex + viewerState.items.length) % viewerState.items.length;
        viewerState.zoom = 1;
        const media = viewerState.items[viewerState.index];
        const holder = viewer.querySelector(".gallery-viewer-media");
        holder.replaceChildren();
        let element;
        if (media.media_type === "video") {
            element = document.createElement("video");
            element.controls = true;
            element.autoplay = true;
            element.playsInline = true;
        } else {
            element = document.createElement("img");
            element.alt = media.caption || viewerState.title || "Dokumentasi kegiatan";
        }
        if (element.tagName === "IMG") {
            element.addEventListener("load", () => {
                applyViewerZoom();
                holder.scrollTop = 0;
                holder.scrollLeft = 0;
            }, { once: true });
        }
        element.src = media.signed_url;
        holder.appendChild(element);
        viewer.querySelector(".gallery-viewer-caption").textContent = media.caption || viewerState.title || "";
        viewer.querySelector(".gallery-viewer-nav.prev").hidden = viewerState.items.length < 2;
        viewer.querySelector(".gallery-viewer-nav.next").hidden = viewerState.items.length < 2;
        viewer.querySelectorAll("[data-zoom]").forEach(button => button.hidden = media.media_type === "video");
        applyViewerZoom();
        holder.scrollTop = 0;
        holder.scrollLeft = 0;
        if (media.media_type !== "video") {
            const img = holder.querySelector("img");
            if (img.complete) applyViewerZoom();
        }
    }

    function openMedia(mediaItems, index, title) {
        const viewer = ensureViewer();
        viewerState = { items: mediaItems, index, title: title || "", zoom: 1 };
        viewer.classList.add("open");
        showViewerItem(index);
        requestAnimationFrame(() => applyViewerZoom());
    }

    const carouselTimers = new Map();

    function renderPost(post) {
        const media = Array.isArray(post.media) ? post.media.filter(item => item && item.signed_url) : [];
        const date = formatDate(post.activity_date);
        const collageItems = media.map((item, index) => {
            const isVideo = item.media_type === "video";
            const preview = isVideo
                ? `<video src="${safeText(item.signed_url)}#t=0.1" muted preload="metadata" playsinline></video>`
                : `<img src="${safeText(item.signed_url)}" alt="${safeText(item.caption || post.title || "Dokumentasi kegiatan")}" loading="lazy">`;
            return `<button class="gallery-media${isVideo ? " is-video" : ""}${index === 0 ? " active" : ""}" type="button" data-media-index="${index}" aria-label="Lihat ${isVideo ? "video" : "foto"} ${index + 1}" ${index > 0 ? "hidden" : ""}>${preview}</button>`;
        }).join("");

        const card = document.createElement("article");
        card.className = "gallery-event";
        card.innerHTML = `
            ${media.length ? `<div class="gallery-collage count-${Math.min(media.length, 3)}" data-carousel-count="${media.length}">${collageItems}${media.length > 1 ? `<button class="gallery-carousel-arrow prev" type="button" aria-label="Foto sebelumnya">‹</button><button class="gallery-carousel-arrow next" type="button" aria-label="Foto berikutnya">›</button><span class="gallery-carousel-count">1 / ${media.length}</span>` : ""}</div>` : ""}
            <div class="gallery-event-body">
                ${date ? `<p class="gallery-event-date">${safeText(date)}</p>` : ""}
                <h3 class="gallery-event-title">${safeText(post.title || "Dokumentasi Kegiatan")}</h3>
                ${post.description ? `<p class="gallery-event-description">${safeText(post.description)}</p>` : ""}
                <div class="gallery-event-meta"><span aria-hidden="true">▧</span>${media.length} media dokumentasi</div>
            </div>`;

        let current = 0;
        const mediaButtons = [...card.querySelectorAll(".gallery-media")];
        const counter = card.querySelector(".gallery-carousel-count");
        const show = next => {
            if (mediaButtons.length < 2) return;
            current = (next + mediaButtons.length) % mediaButtons.length;
            mediaButtons.forEach((button, i) => {
                button.hidden = i !== current;
                button.classList.toggle("active", i === current);
            });
            if (counter) counter.textContent = `${current + 1} / ${mediaButtons.length}`;
        };
        mediaButtons.forEach((button, i) => button.addEventListener("click", () => {
            if (media[i]) openMedia(media, i, post.title);
        }));
        const prev = card.querySelector(".gallery-carousel-arrow.prev");
        const next = card.querySelector(".gallery-carousel-arrow.next");
        if (prev) prev.addEventListener("click", () => show(current - 1));
        if (next) next.addEventListener("click", () => show(current + 1));
        if (media.length > 1) {
            const timer = setInterval(() => {
                if (!document.hidden && !card.matches(":hover")) show(current + 1);
            }, 4500);
            carouselTimers.set(card, timer);
        }
        return card;
    }

    let lastSignature = "";
    let isLoading = false;

    async function loadGallery({ silent = false } = {}) {
        if (isLoading) return;
        isLoading = true;
        if (!silent) {
            message.hidden = false;
            message.textContent = "Memuat dokumentasi kegiatan...";
        }
        try {
            const response = await fetch(`/api/galeri?_=${Date.now()}`, { cache: "no-store" });
            if (!response.ok) throw new Error("Server tidak dapat memuat galeri.");
            const data = await response.json();
            const posts = Array.isArray(data.posts) ? data.posts : [];
            const signature = JSON.stringify(posts);
            if (signature === lastSignature) return;
            lastSignature = signature;

            carouselTimers.forEach(timer => clearInterval(timer));
            carouselTimers.clear();
            if (!posts.length) {
                details.replaceChildren();
                message.hidden = false;
                message.textContent = "Belum ada dokumentasi yang diterbitkan.";
                return;
            }

            addStyles();
            const fragment = document.createDocumentFragment();
            posts.forEach(post => fragment.appendChild(renderPost(post)));
            details.replaceChildren(fragment);
            message.hidden = true;
        } catch (error) {
            console.error("Gagal memuat galeri:", error);
            if (!silent || !details.children.length) {
                message.hidden = false;
                message.textContent = "Dokumentasi belum dapat dimuat. Silakan coba lagi nanti.";
            }
        } finally {
            isLoading = false;
        }
    }

    loadGallery();
    // Periksa publikasi baru secara berkala tanpa meminta pengunjung me-refresh halaman.
    window.setInterval(() => loadGallery({ silent: true }), 15000);

})();