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

    // Hide the account-management navigation from Admin accounts.
    // The account API and akun.html still enforce Owner authorization server-side.
    import("../js/supabase.js")
        .then(async ({ supabase }) => {
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            if (userError || !user) return;

            const { data: profile, error: profileError } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .maybeSingle();

            if (profileError || profile?.role !== "owner") {
                document.querySelectorAll(
                    '.admin-nav-link[href="akun.html"], .admin-nav-link[href="/admin/akun.html"]'
                ).forEach(link => link.remove());
            }
        })
        .catch(error => console.error("Pemeriksaan menu akun:", error));

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            document.body.classList.remove("mobile-sidebar-open");
        }
    });
})();
