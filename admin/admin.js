
(() => {
    const toggle = document.getElementById("sidebarToggle");
    const backdrop = document.querySelector(".admin-sidebar-backdrop");

    if (toggle) {
        toggle.addEventListener("click", () => {
            if (window.innerWidth < 768) {
                document.body.classList.toggle("mobile-sidebar-open");
            } else {
                document.body.classList.toggle("sidebar-collapsed");
            }
        });
    }

    if (backdrop) {
        backdrop.addEventListener("click", () => {
            document.body.classList.remove("mobile-sidebar-open");
        });
    }

    document.querySelectorAll(".admin-nav-link").forEach(link => {
        const current = location.pathname.replace(/\/+$/, "");
        const target = new URL(link.href, location.href).pathname.replace(/\/+$/, "");

        if (current === target) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            document.body.classList.remove("mobile-sidebar-open");
        }
    });
})();
