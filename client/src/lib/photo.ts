const MAX_SIDE = 2000
const MAX_UPLOAD = 4 * 1024 * 1024 // Vercel refuses request bodies over 4.5 MB (413, before our code runs)

/** Photo ready to upload: scaled to 2000 px and re-encoded as JPEG in the browser. null = this browser can't read it (e.g. HEIC outside Safari). */
export async function shrinkPhoto(file: File): Promise<File | null> {
  try {
    const img = await createImageBitmap(file) // applies the camera's rotation
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext("2d")!
    ctx.fillStyle = "#fff" // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    img.close()
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85))
    return blob && blob.size <= MAX_UPLOAD ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : null
  } catch {
    return null
  }
}
