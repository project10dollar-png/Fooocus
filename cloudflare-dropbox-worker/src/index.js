const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const DEFAULT_PROMPT = "Photorealistic documentary photograph of a middle-aged Indonesian woman wearing a properly fastened motorcycle helmet, riding a small scooter slowly on a quiet rural road in Indonesia, gently and securely cradling a tiny fluffy puppy while keeping control of the handlebars, safe slow movement, calm puppy, lush green rice fields and tropical trees, soft natural daylight, realistic anatomy, detailed hands, candid photography, natural colors, no text, no watermark.";

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("POST only", { status: 405 });
    if (!env.WORKER_ACCESS_KEY || request.headers.get("Authorization") !== `Bearer ${env.WORKER_ACCESS_KEY}`) {
      return new Response("Unauthorized", { status: 401 });
    }
    if (!env.IMAGES_BUCKET) return Response.json({ success: false, error: "R2 binding IMAGES_BUCKET is missing." }, { status: 503 });
    let input = {};
    try { input = await request.json(); } catch {}
    const prompt = typeof input.prompt === "string" && input.prompt.trim() ? input.prompt.trim().slice(0, 2048) : DEFAULT_PROMPT;
    try {
      // FLUX Schnell returns a JSON object with the generated JPEG in a base64-encoded "image" field.
      const generated = await env.AI.run(MODEL, { prompt });
      if (!generated || typeof generated.image !== "string" || !generated.image.length) {
        throw new Error("FLUX Schnell returned no base64 image data.");
      }
      const binary = atob(generated.image);
      const imageBytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      if (imageBytes.byteLength < 10000) {
        throw new Error(`Generated image is unexpectedly small (${imageBytes.byteLength} bytes); refusing to save it.`);
      }
      const key = env.R2_OBJECT_KEY || "generated/ibu-dan-anak-anjing.jpg";
      const object = await env.IMAGES_BUCKET.put(key, imageBytes, {
        httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" },
        customMetadata: { model: MODEL, prompt }
      });
      return Response.json({ success: true, model: MODEL, storage: "Cloudflare R2", bucket: "fooocus-images", object_key: key, etag: object.etag, bytes: imageBytes.byteLength, message: "Image generated and saved to Cloudflare R2." });
    } catch (error) {
      return Response.json({ success: false, error: error.message }, { status: 502 });
    }
  }
};
