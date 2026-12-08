const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const DEFAULT_PROMPT = "Photorealistic documentary photograph of a middle-aged Indonesian woman wearing a properly fastened motorcycle helmet, riding a small scooter slowly on a quiet rural road in Indonesia, gently and securely cradling a tiny fluffy puppy while keeping control of the handlebars, safe slow movement, calm puppy, lush green rice fields and tropical trees, soft natural daylight, realistic anatomy, detailed hands, candid photography, natural colors, no text, no watermark.";

export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return new Response("POST only", { status: 405 });
    }
    if (!env.WORKER_ACCESS_KEY || request.headers.get("Authorization") !== `Bearer ${env.WORKER_ACCESS_KEY}`) {
      return new Response("Unauthorized", { status: 401 });
    }
    for (const key of ["DROPBOX_APP_KEY", "DROPBOX_APP_SECRET", "DROPBOX_REFRESH_TOKEN"]) {
      if (!env[key]) return Response.json({ error: "Missing Worker secret", secret: key }, { status: 503 });
    }

    let input = {};
    try { input = await request.json(); } catch {}
    const prompt = typeof input.prompt === "string" && input.prompt.trim()
      ? input.prompt.trim().slice(0, 4000) : DEFAULT_PROMPT;

    try {
      const generated = await env.AI.run(MODEL, {
        prompt,
        width: 1024,
        height: 1024,
        num_steps: 4
      });
      const imageBytes = await new Response(generated).arrayBuffer();
      if (!imageBytes.byteLength) throw new Error("The image model returned an empty image.");

      const tokenResponse = await fetch("https://api.dropbox.com/oauth2/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: env.DROPBOX_REFRESH_TOKEN,
          client_id: env.DROPBOX_APP_KEY,
          client_secret: env.DROPBOX_APP_SECRET
        })
      });
      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenData.access_token) {
        throw new Error("Dropbox authorization failed; check the Dropbox app secrets.");
      }

      const destination = env.DROPBOX_DESTINATION || "/Apps/Fooocus/ibu-dan-anak-anjing.png";
      const uploadResponse = await fetch("https://content.dropboxapi.com/2/files/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Dropbox-API-Arg": JSON.stringify({
            path: destination,
            mode: "overwrite",
            autorename: false,
            mute: true,
            strict_conflict: true
          }),
          "Content-Type": "image/png"
        },
        body: imageBytes
      });
      const uploadData = await uploadResponse.json();
      if (!uploadResponse.ok) {
        throw new Error(`Dropbox upload failed: ${uploadData.error_summary || uploadResponse.status}`);
      }

      return Response.json({
        success: true,
        model: MODEL,
        saved_to_dropbox: uploadData.path_display,
        filename: uploadData.name,
        bytes: imageBytes.byteLength,
        message: "Image generated and saved to Dropbox."
      });
    } catch (error) {
      return Response.json({ success: false, error: error.message }, { status: 502 });
    }
  }
};
