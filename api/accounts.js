export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Authorization");

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: "Konfigurasi server Supabase belum lengkap." });
  }

  const base = supabaseUrl.replace(/\/$/, "");
  const authHeader = req.headers.authorization || "";
  const accessToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!accessToken) {
    return res.status(401).json({ error: "Sesi login tidak ditemukan." });
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json"
  };

  async function supabaseFetch(path, options = {}) {
    return fetch(`${base}${path}`, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers || {})
      }
    });
  }

  async function readJson(response) {
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch {}
    if (!response.ok) {
      const message = data.msg || data.message || data.error_description || data.error || "Permintaan ke Supabase gagal.";
      throw new Error(message);
    }
    return data;
  }

  try {
    // Verify the caller's access token with Supabase Auth.
    const authResponse = await fetch(`${base}/auth/v1/user`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${accessToken}`
      }
    });

    if (!authResponse.ok) {
      return res.status(401).json({ error: "Sesi login tidak valid atau sudah kedaluwarsa." });
    }

    const caller = await authResponse.json();

    // Read the caller's role using the server-only service key.
    const callerProfileResponse = await supabaseFetch(
      `/rest/v1/profiles?select=id,role&id=eq.${encodeURIComponent(caller.id)}&limit=1`
    );
    const callerProfiles = await readJson(callerProfileResponse);
    if (!callerProfiles.length || callerProfiles[0].role !== "owner") {
      return res.status(403).json({ error: "Hanya Owner yang boleh mengelola akun." });
    }

    if (req.method === "GET") {
      const [profiles, users] = await Promise.all([
        supabaseFetch("/rest/v1/profiles?select=id,full_name,role&order=full_name.asc").then(readJson),
        supabaseFetch("/auth/v1/admin/users?page=1&per_page=1000").then(readJson)
      ]);

      const userMap = new Map((users.users || []).map(user => [user.id, user]));
      const accounts = profiles.map(profile => ({
        ...profile,
        email: userMap.get(profile.id)?.email || ""
      }));

      return res.status(200).json({ accounts });
    }

    if (req.method === "POST") {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      const fullName = String(req.body?.full_name || "").trim();
      const role = String(req.body?.role || "admin");

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Alamat email tidak valid." });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: "Password minimal 8 karakter." });
      }
      if (!fullName || fullName.length > 120) {
        return res.status(400).json({ error: "Nama lengkap wajib diisi (maksimal 120 karakter)." });
      }
      if (!["admin", "owner"].includes(role)) {
        return res.status(400).json({ error: "Role tidak valid." });
      }

      const created = await supabaseFetch("/auth/v1/admin/users", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName }
        })
      }).then(readJson);

      const profileResponse = await supabaseFetch("/rest/v1/profiles?on_conflict=id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ id: created.id, full_name: fullName, role })
      });

      if (!profileResponse.ok) {
        // Roll back the Auth user if the profile could not be created.
        await supabaseFetch(`/auth/v1/admin/users/${encodeURIComponent(created.id)}`, { method: "DELETE" }).catch(() => {});
        await readJson(profileResponse);
      }

      return res.status(201).json({ message: "Akun berhasil dibuat." });
    }

    if (req.method === "PATCH") {
      const id = String(req.body?.id || "");
      const email = String(req.body?.email || "").trim().toLowerCase();
      const fullName = String(req.body?.full_name || "").trim();
      const role = String(req.body?.role || "");

      if (!id) return res.status(400).json({ error: "ID akun tidak ditemukan." });
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Alamat email tidak valid." });
      }
      if (!fullName || fullName.length > 120) {
        return res.status(400).json({ error: "Nama lengkap wajib diisi (maksimal 120 karakter)." });
      }
      if (!["admin", "owner"].includes(role)) {
        return res.status(400).json({ error: "Role tidak valid." });
      }

      const targetResponse = await supabaseFetch(
        `/rest/v1/profiles?select=id,role&id=eq.${encodeURIComponent(id)}&limit=1`
      );
      const targets = await readJson(targetResponse);
      if (!targets.length) return res.status(404).json({ error: "Akun tidak ditemukan." });

      const target = targets[0];
      if (id === caller.id && role !== "owner") {
        return res.status(400).json({ error: "Role akun Owner yang sedang digunakan tidak dapat diubah." });
      }

      if (target.role === "owner" && role !== "owner") {
        const countResponse = await supabaseFetch("/rest/v1/profiles?select=id&role=eq.owner");
        const owners = await readJson(countResponse);
        if (owners.length <= 1) {
          return res.status(400).json({ error: "Tidak bisa menurunkan role Owner terakhir." });
        }
      }

      await supabaseFetch(`/auth/v1/admin/users/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({ email, email_confirm: true })
      }).then(readJson);

      const updateResponse = await supabaseFetch(
        `/rest/v1/profiles?id=eq.${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ full_name: fullName, role })
        }
      );
      await readJson(updateResponse);

      return res.status(200).json({ message: "Informasi akun berhasil diperbarui." });
    }

    if (req.method === "DELETE") {
      const id = String(req.body?.id || "");
      if (!id) return res.status(400).json({ error: "ID akun tidak ditemukan." });
      if (id === caller.id) {
        return res.status(400).json({ error: "Akun yang sedang digunakan tidak dapat dihapus." });
      }

      const targetResponse = await supabaseFetch(
        `/rest/v1/profiles?select=id,role&id=eq.${encodeURIComponent(id)}&limit=1`
      );
      const targets = await readJson(targetResponse);
      if (!targets.length) return res.status(404).json({ error: "Akun tidak ditemukan." });

      if (targets[0].role === "owner") {
        const countResponse = await supabaseFetch("/rest/v1/profiles?select=id&role=eq.owner");
        const owners = await readJson(countResponse);
        if (owners.length <= 1) {
          return res.status(400).json({ error: "Owner terakhir tidak dapat dihapus." });
        }
      }

      await supabaseFetch(`/auth/v1/admin/users/${encodeURIComponent(id)}`, {
        method: "DELETE"
      }).then(readJson);

      // Also remove the profile if the database does not cascade on auth.users deletion.
      const cleanupResponse = await supabaseFetch(
        `/rest/v1/profiles?id=eq.${encodeURIComponent(id)}`,
        { method: "DELETE", headers: { Prefer: "return=minimal" } }
      );
      if (!cleanupResponse.ok) {
        console.error("Profile cleanup failed:", await cleanupResponse.text());
      }

      return res.status(200).json({ message: "Akun berhasil dihapus." });
    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ error: "Metode tidak diizinkan." });
  } catch (error) {
    console.error("Accounts API:", error.message);
    return res.status(400).json({ error: error.message || "Pengelolaan akun gagal." });
  }
}
