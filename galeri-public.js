
(() => {
    const slider = document.getElementById("galeriSlider");
    if (!slider) return;

    const track = document.getElementById("galeriTrack");
    const caption = document.getElementById("galeriCaption");
    const dotsContainer = document.getElementById("galeriDots");
    const details = document.getElementById("galeriDetails");
    const message = document.getElementById("galeriMessage");

    let index = 0;
    let slides = [];

    function safeText(value = "") {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function showSlide(nextIndex) {
        if (!slides.length) return;

        index = (nextIndex + slides.length) % slides.length;
        track.style.transform = `translateX(-${index * 100}%)`;

        [...dotsContainer.children].forEach((dot, i) => {
            dot.classList.toggle("active", i === index);
            dot.setAttribute("aria-current", i === index ? "true" : "false");
        });

        caption.textContent = slides[index].caption;
    }

    async function loadGallery() {
        try {
            const response = await fetch("/api/galeri");

            if (!response.ok) {
                throw new Error("Server tidak dapat memuat galeri.");
            }

            const { posts } = await response.json();

            if (!posts?.length) {
                message.textContent = "Belum ada dokumentasi yang diterbitkan.";
                return;
            }

            const allMedia = posts.flatMap(post =>
                (post.media || []).map(media => ({
                    ...media,
                    postTitle: post.title,
                    postDescription: post.description,
                    activityDate: post.activity_date
                }))
            );

            if (!allMedia.length) {
                message.textContent = "Belum ada media yang tersedia.";
            } else {
                track.replaceChildren();
                dotsContainer.replaceChildren();

                allMedia.forEach((media, i) => {
                    const slide = document.createElement("div");
                    slide.className = "galeri-slide";
                    slide.dataset.caption = media.caption || media.postTitle;

                    if (media.media_type === "video") {
                        const video = document.createElement("video");
                        video.src = media.signed_url;
                        video.controls = true;
                        video.preload = "metadata";
                        video.style.cssText =
                            "width:100%;height:100%;object-fit:contain;";
                        video.setAttribute("aria-label", media.postTitle);
                        slide.appendChild(video);
                    } else {
                        const img = document.createElement("img");
                        img.src = media.signed_url;
                        img.alt = media.caption || media.postTitle;
                        img.loading = "lazy";
                        img.style.cssText =
                            "width:100%;height:100%;object-fit:contain;";
                        slide.appendChild(img);
                    }

                    track.appendChild(slide);

                    const dot = document.createElement("button");
                    dot.type = "button";
                    dot.className = "galeri-dot";
                    dot.setAttribute("aria-label", `Media ${i + 1}`);
                    dot.addEventListener("click", () => showSlide(i));
                    dotsContainer.appendChild(dot);

                    slides.push({
                        caption: media.caption
                            ? `${media.postTitle} — ${media.caption}`
                            : media.postTitle
                    });
                });

                slider.hidden = !slides.length;
                message.hidden = true;

                if (slides.length) showSlide(0);
            }

            details.innerHTML = posts.map(post => {
                const mediaCount = (post.media || []).length;
                const date = post.activity_date
                    ? new Date(post.activity_date + "T00:00:00")
                        .toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric"
                        })
                    : "";

                return `
                    <div class="col-md-6 col-lg-4">
                        <article class="card h-100 shadow-sm">
                            <div class="card-body">
                                <h3 class="h5">${safeText(post.title)}</h3>
                                ${date ? `<p class="text-secondary small">${safeText(date)}</p>` : ""}
                                <p>${safeText(post.description || "")}</p>
                                <small class="text-secondary">${mediaCount} media</small>
                            </div>
                        </article>
                    </div>`;
            }).join("");

            document.getElementById("galeriPrev")
                .addEventListener("click", () => showSlide(index - 1));
            document.getElementById("galeriNext")
                .addEventListener("click", () => showSlide(index + 1));

        } catch (error) {
            console.error(error);
            message.hidden = false;
            message.textContent =
                "Dokumentasi belum dapat dimuat. Silakan coba lagi nanti.";
        }
    }

    loadGallery();
})();
