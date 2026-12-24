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
            #galeriDetails { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:28px; margin-top:32px!important; }
            .gallery-event { min-width:0; overflow:hidden; border:1px solid #e8edf4; border-radius:22px; background:#fff; box-shadow:0 8px 28px rgba(25,45,80,.07); transition:transform .25s ease,box-shadow .25s ease; }
            .gallery-event:hover { transform:translateY(-4px); box-shadow:0 15px 36px rgba(25,45,80,.12); }
            .gallery-collage { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); grid-template-rows:190px 125px; gap:5px; overflow:hidden; background:#eef2f7; }
            .gallery-collage.count-1 { grid-template-rows:300px; }
            .gallery-collage.count-2 { grid-template-rows:250px; }
            .gallery-collage.count-3 { grid-template-rows:210px 125px; }
            .gallery-media { position:relative; min-width:0; min-height:0; overflow:hidden; padding:0; border:0; background:#e9eef5; cursor:pointer; }
            .gallery-media:first-child { grid-row:span 2; }
            .gallery-collage.count-1 .gallery-media:first-child,.gallery-collage.count-2 .gallery-media:first-child { grid-row:auto; }
            .gallery-collage.count-2 .gallery-media:nth-child(2) { display:block; }
            .gallery-media img,.gallery-media video { display:block; width:100%; height:100%; object-fit:cover; transition:transform .35s ease; }
            .gallery-media:hover img { transform:scale(1.045); }
            .gallery-media.is-video::after { content:'▶'; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); display:grid; place-items:center; width:48px; height:48px; border-radius:50%; color:#fff; background:rgba(15,35,65,.72); font-size:18px; pointer-events:none; }
            .gallery-more { position:absolute; inset:0; display:grid; place-items:center; color:#fff; background:rgba(13,31,58,.62); font-size:25px; font-weight:700; }
            .gallery-event-body { padding:22px 24px 24px; }
            .gallery-event-date { margin:0 0 9px; color:#64748b; font-size:13px; font-weight:600; }
            .gallery-event-title { margin:0 0 10px; color:#17366d; font-size:20px; font-weight:700; line-height:1.35; }
            .gallery-event-description { margin:0 0 17px; color:#596579; font-size:14px; line-height:1.7; white-space:pre-line; }
            .gallery-event-meta { display:flex; align-items:center; gap:7px; color:#64748b; font-size:12px; font-weight:600; }
            .gallery-viewer { position:fixed; z-index:2000; inset:0; display:none; align-items:center; justify-content:center; padding:24px; background:rgba(5,13,28,.92); }
            .gallery-viewer.open { display:flex; }
            .gallery-viewer-content { position:relative; display:flex; align-items:center; justify-content:center; width:min(1100px,100%); height:min(82vh,800px); }
            .gallery-viewer-content img,.gallery-viewer-content video { max-width:100%; max-height:100%; object-fit:contain; }
            .gallery-viewer-close { position:absolute; top:-42px; right:0; width:38px; height:38px; border:0; border-radius:50%; color:#fff; background:rgba(255,255,255,.16); font-size:25px; cursor:pointer; }
            .gallery-viewer-caption { position:absolute; bottom:-35px; left:0; right:0; color:#fff; text-align:center; font-size:14px; }
            @media(max-width:767px) {
                #galeriDetails { grid-template-columns:1fr; gap:20px; }
                .gallery-collage { grid-template-rows:165px 105px; }
                .gallery-collage.count-1 { grid-template-rows:230px; }
                .gallery-collage.count-2 { grid-template-rows:190px; }
                .gallery-collage.count-3 { grid-template-rows:175px 100px; }
                .gallery-event-body { padding:19px; }
                .gallery-event-title { font-size:18px; }
                .gallery-viewer { padding:14px; }
            }
        `;
        document.head.appendChild(style);
    }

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
            <div class="gallery-viewer-content">
                <button class="gallery-viewer-close" type="button" aria-label="Tutup">×</button>
                <div class="gallery-viewer-media"></div>
                <div class="gallery-viewer-caption"></div>
            </div>`;
        document.body.appendChild(viewer);
        const close = () => {
            viewer.classList.remove("open");
            viewer.querySelector(".gallery-viewer-media").replaceChildren();
        };
        viewer.querySelector(".gallery-viewer-close").addEventListener("click", close);
        viewer.addEventListener("click", event => { if (event.target === viewer) close(); });
        document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
        return viewer;
    }

    function openMedia(media, title) {
        const viewer = ensureViewer();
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
            element.alt = media.caption || title || "Dokumentasi kegiatan";
        }
        element.src = media.signed_url;
        holder.appendChild(element);
        viewer.querySelector(".gallery-viewer-caption").textContent = media.caption || title || "";
        viewer.classList.add("open");
    }

    function renderPost(post) {
        const media = Array.isArray(post.media) ? post.media.filter(item => item && item.signed_url) : [];
        const date = formatDate(post.activity_date);
        const collageItems = media.slice(0, 4).map((item, index) => {
            const isVideo = item.media_type === "video";
            const preview = isVideo
                ? `<video src="${safeText(item.signed_url)}#t=0.1" muted preload="metadata" playsinline></video>`
                : `<img src="${safeText(item.signed_url)}" alt="${safeText(item.caption || post.title || "Dokumentasi kegiatan")}" loading="lazy">`;
            const more = index === 3 && media.length > 4
                ? `<span class="gallery-more">+${media.length - 4}</span>` : "";
            return `<button class="gallery-media${isVideo ? " is-video" : ""}" type="button" data-media-index="${index}" aria-label="Lihat ${isVideo ? "video" : "foto"} ${index + 1}">${preview}${more}</button>`;
        }).join("");

        const card = document.createElement("article");
        card.className = "gallery-event";
        card.innerHTML = `
            ${media.length ? `<div class="gallery-collage count-${Math.min(media.length, 3)}">${collageItems}</div>` : ""}
            <div class="gallery-event-body">
                ${date ? `<p class="gallery-event-date">${safeText(date)}</p>` : ""}
                <h3 class="gallery-event-title">${safeText(post.title || "Dokumentasi Kegiatan")}</h3>
                ${post.description ? `<p class="gallery-event-description">${safeText(post.description)}</p>` : ""}
                <div class="gallery-event-meta"><span aria-hidden="true">▧</span>${media.length} media dokumentasi</div>
            </div>`;

        card.querySelectorAll(".gallery-media").forEach(button => {
            button.addEventListener("click", () => {
                const item = media[Number(button.dataset.mediaIndex)];
                if (item) openMedia(item, post.title);
            });
        });
        return card;
    }

    async function loadGallery() {
        message.hidden = false;
        message.textContent = "Memuat dokumentasi kegiatan...";
        details.replaceChildren();
        try {
            const response = await fetch("/api/galeri");
            if (!response.ok) throw new Error("Server tidak dapat memuat galeri.");
            const data = await response.json();
            const posts = Array.isArray(data.posts) ? data.posts : [];

            if (!posts.length) {
                message.textContent = "Belum ada dokumentasi yang diterbitkan.";
                return;
            }

            addStyles();
            const fragment = document.createDocumentFragment();
            posts.forEach(post => fragment.appendChild(renderPost(post)));
            details.appendChild(fragment);
            message.hidden = true;
        } catch (error) {
            console.error("Gagal memuat galeri:", error);
            message.hidden = false;
            message.textContent = "Dokumentasi belum dapat dimuat. Silakan coba lagi nanti.";
        }
    }

    loadGallery();
})();
