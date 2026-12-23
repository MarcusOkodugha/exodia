// The start of the brain card's own turn, filmed on this phone, so it moves from the moment Exodia opens (js/22-brain-home.js
// plays it until the living figure stands there). In a worker: it lays the pictures out on one sheet, keeps it on the
// phone and never holds Exodia up. Gets { begin: { count, cols, wide, high, paper } }, then { picture } for each, then
// { keep: { cache, url } }; says { kept } when it is saved. An empty picture among them: nothing is kept.
let sheet = null, pen = null, at = null, count = 0, good = true, small = null;
const drawn = (picture) => {
  small ||= new OffscreenCanvas(24, 24).getContext('2d', { willReadFrequently: true });
  small.drawImage(picture, 0, 0, 24, 24);
  const dots = small.getImageData(0, 0, 24, 24).data; let some = 0;
  for (let i = 0; i < dots.length; i += 4) if (Math.abs(dots[i] - dots[0]) + Math.abs(dots[i + 1] - dots[1]) + Math.abs(dots[i + 2] - dots[2]) > 24) some++;
  return some > 40;
};
self.onmessage = async ({ data }) => {
  if (data.begin) {
    at = data.begin; count = 0; good = true;
    sheet = new OffscreenCanvas(at.cols * at.wide, Math.ceil(at.count / at.cols) * at.high);
    pen = sheet.getContext('2d', { alpha: false }); pen.fillStyle = at.paper; pen.fillRect(0, 0, sheet.width, sheet.height);
    return;
  }
  if (data.picture) {
    const { picture } = data;
    if (sheet) {
      pen.drawImage(picture, (count % at.cols) * at.wide, Math.floor(count / at.cols) * at.high); count += 1;
      if (count % 8 === 1) { const one = new OffscreenCanvas(at.wide, at.high), look = one.getContext('2d'); look.fillStyle = at.paper; look.fillRect(0, 0, at.wide, at.high); look.drawImage(picture, 0, 0); good = good && drawn(one); }
    }
    picture.close();
    return;
  }
  let kept = false;
  if (data.keep && good && count === at?.count) {
    try {
      let film = await sheet.convertToBlob({ type: 'image/webp', quality: 0.92 });
      if (film.type !== 'image/webp') film = await sheet.convertToBlob({ type: 'image/jpeg', quality: 0.92 }); /* an iPhone writes no webp, and a png is ten times as big */
      await (await caches.open(data.keep.cache)).put(data.keep.url, new Response(film));
      kept = true;
    } catch { /* a full phone: the still picture does it */ }
  }
  sheet = pen = null;
  self.postMessage({ kept });
};
