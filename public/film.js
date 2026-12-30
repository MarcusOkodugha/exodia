// The start of the brain card's own turn, filmed on this phone, so it moves from the moment Exodia opens (js/22-brain-home.js),
// until the living figure stands there. In a worker, so neither filming nor playing it waits for Exodia or holds it up.
// Filming: gets { begin: { count, wide, high, paper } }, then { picture } for each, then { keep: { cache, url } }; the pictures are
// kept one after another in one file; says { kept, sizes } when it is saved. An empty picture among them: nothing is kept.
// Playing: gets { play: { canvas, film, sizes, times } }, each picture's size in the file and when it stands there; says { began }
// with its first picture (milliseconds since 1970). Once, one way, and the last picture stays.
let at = null, count = 0, good = true, small = null, made = [];
const drawn = (picture) => {
  small ||= new OffscreenCanvas(24, 24).getContext('2d', { willReadFrequently: true });
  small.drawImage(picture, 0, 0, 24, 24);
  const dots = small.getImageData(0, 0, 24, 24).data; let some = 0;
  for (let i = 0; i < dots.length; i += 4) if (Math.abs(dots[i] - dots[0]) + Math.abs(dots[i + 1] - dots[1]) + Math.abs(dots[i + 2] - dots[2]) > 24) some++;
  return some > 40;
};
const saved = async (page) => {
  const one = await page.convertToBlob({ type: 'image/webp', quality: 0.92 });
  return one.type === 'image/webp' ? one : page.convertToBlob({ type: 'image/jpeg', quality: 0.92 }); /* an iPhone writes no webp, and a png is ten times as big */
};
const play = async ({ canvas, film, sizes, times }) => {
  const pen = canvas.getContext('2d'), starts = []; let sum = 0;
  for (const size of sizes) { starts.push(sum); sum += size; }
  const picture = (i) => createImageBitmap(film.slice(starts[i], starts[i] + sizes[i], film.type));
  const put = (one) => { pen.drawImage(one, 0, 0, canvas.width, canvas.height); one.close(); };
  put(await picture(0));
  const from = performance.now(); self.postMessage({ began: performance.timeOrigin + from });
  for (let i = 1; i < sizes.length;) {
    const next = await picture(i), wait = times[i] - (performance.now() - from);
    if (wait > 0) await new Promise((done) => setTimeout(done, wait));
    put(next);
    /* late: straight to the one that belongs there now */
    const now = performance.now() - from; i += 1; while (i < sizes.length - 1 && times[i + 1] <= now) i += 1;
  }
};
self.onmessage = async ({ data }) => {
  if (data.play) { play(data.play).catch(() => {}); return; } /* the still picture stands behind it */
  if (data.begin) { at = data.begin; count = 0; good = true; made = []; return; }
  if (data.picture) {
    const { picture } = data;
    if (at) {
      const page = new OffscreenCanvas(at.wide, at.high), pen = page.getContext('2d', { alpha: false });
      pen.fillStyle = at.paper; pen.fillRect(0, 0, at.wide, at.high); pen.drawImage(picture, 0, 0); count += 1;
      if (count % 8 === 1) good = good && drawn(page);
      made.push(saved(page).catch(() => null));
    }
    picture.close();
    return;
  }
  let kept = false, sizes = [];
  if (data.keep && good && count === at?.count) {
    try {
      const all = await Promise.all(made); sizes = all.map((one) => one.size);
      await (await caches.open(data.keep.cache)).put(data.keep.url, new Response(new Blob(all, { type: all[0].type })));
      kept = true;
    } catch { /* a full phone: the still picture does it */ }
  }
  at = null; made = [];
  self.postMessage({ kept, sizes });
};
