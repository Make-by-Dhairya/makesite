export function cleanProfile(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 200) : '';
  const photo = typeof body.photo === 'string' ? body.photo : '';
  if (!name || name.length > 50) return { error: 'Enter your name (max 50 characters).' };
  if (photo && !(photo.length <= 100_000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo))) return { error: 'That photo is not valid.' };
  return { name, bio, photo };
}
