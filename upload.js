'use strict';
// Encode only decoded pixels. Names and embedded camera metadata stay local.
async function prepareLogo(file) {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
      || file.size < 1 || file.size > 5 * 1024 * 1024) {
    throw Error('Choose a PNG, JPEG or WebP of up to 5 MB.');
  }
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw Error('That image could not be opened. Try a PNG or JPEG.');
  try {
    if (bitmap.width * bitmap.height > 24000000) throw Error('Choose an image under 24 megapixels.');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    for (const edge of [960, 720, 480, 320]) {
      const ratio = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob && blob.size <= 350000) return blob;
    }
    throw Error('Try a smaller logo.');
  } finally {
    bitmap.close();
  }
}
function setupUpload(publishLogo, applyURL) {
  const input = document.getElementById('logoFile');
  const preview = document.getElementById('candidate');
  const panel = document.getElementById('logoReview');
  const output = document.getElementById('uploadState');
  const publish = document.getElementById('publish');
  const cancel = document.getElementById('discard');
  let image, selection = 0, working = false;
  function clear() {
    selection++;
    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.removeAttribute('src');
    input.value = '';
    panel.hidden = true;
    output.textContent = '';
    image = null;
  }
  cancel.onclick = clear;
  input.onchange = async () => {
    const file = input.files[0];
    clear();
    if (!file) return;
    const current = selection;
    output.textContent = 'Preparing preview…';
    try {
      const blob = await prepareLogo(file);
      if (selection !== current) return;
      image = blob;
      preview.src = URL.createObjectURL(blob);
      panel.hidden = false;
      output.textContent = '';
    } catch (e) {
      if (current === selection) output.textContent = e.message;
    }
  };
  publish.onclick = async () => {
    if (!image || working) return;
    working = publish.disabled = input.disabled = cancel.disabled = true;
    output.textContent = 'Publishing to GitHub…';
    try {
      const hosted = await publishLogo(image);
      clear();
      applyURL(hosted);
      output.textContent = 'Logo published. The project link will include it.';
    } catch (e) {
      output.textContent = e.message || 'Upload failed. Try again.';
    } finally {
      working = publish.disabled = input.disabled = cancel.disabled = false;
    }
  };
  return {pending: () => !!image || working, clear};
}
