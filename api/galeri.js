
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metode tidak diizinkan." });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({
      error: "Konfigurasi server Supabase belum lengkap."
    });
  }

  const base = supabaseUrl.replace(/\/$/, "");
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json"
  };

  try {
    const postsResponse = await fetch(
      `${base}/rest/v1/gallery_posts?select=id,title,description,activity_date,created_at&status=eq.published&order=activity_date.desc.nullslast,created_at.desc`,
      { headers }
    );

    if (!postsResponse.ok) {
      throw new Error("Gagal mengambil data galeri.");
    }

    const posts = await postsResponse.json();

    if (!posts.length) {
      return res.status(200).json({ posts: [] });
    }

    const ids = posts.map(post => post.id);
    const idFilter = `(${ids.join(",")})`;

    const mediaResponse = await fetch(
      `${base}/rest/v1/gallery_media?select=id,post_id,media_type,media_url,caption,sort_order&post_id=in.${encodeURIComponent(idFilter)}&order=sort_order.asc`,
      { headers }
    );

    if (!mediaResponse.ok) {
      throw new Error("Gagal mengambil media galeri.");
    }

    const mediaRows = await mediaResponse.json();

    const mediaWithUrls = await Promise.all(
      mediaRows.map(async media => {
        const signedResponse = await fetch(
          `${base}/storage/v1/object/sign/gallery-media/${media.media_url
            .split("/")
            .map(encodeURIComponent)
            .join("/")}`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({ expiresIn: 3600 })
          }
        );

        if (!signedResponse.ok) {
          return { ...media, signed_url: null };
        }

        const signed = await signedResponse.json();
        const signedPath = signed.signedURL || signed.signedUrl;

        return {
          ...media,
          signed_url: signedPath
            ? (signedPath.startsWith("http")
                ? signedPath
                : `${base}/storage/v1${signedPath.startsWith("/") ? "" : "/"}${signedPath}`)
            : null
        };
      })
    );

    const result = posts.map(post => ({
      ...post,
      media: mediaWithUrls.filter(media => media.post_id === post.id)
        .filter(media => media.signed_url)
    }));

    return res.status(200).json({ posts: result });
  } catch (error) {
    console.error("Galeri API:", error.message);
    return res.status(500).json({
      error: "Galeri belum dapat dimuat."
    });
  }
}
