// Hand tracking off the page's own thread (Marcus, 2 Dec: "it was ultra smooth before, now super choppy"). Reading a
// camera frame waits on the graphics card; on the page's thread that wait stopped the figure for a moment every frame.
// Here it waits alone: the page gets the hand points as a message and keeps drawing every frame.
// Messages in: { type: 'start', mp, model } once, then { type: 'frame', bitmap, time } (the bitmap is handed over and
// closed here). Out: { type: 'ready', delegate }, { type: 'failed', error }, { type: 'hands', landmarks, handedness, ms }.
let landmarker = null;
self.onmessage = async (event) => {
  const message = event.data || {};
  if (message.type === 'start') {
    try {
      const vision = await import(`${message.mp}/vision_bundle.mjs`);
      const files = await vision.FilesetResolver.forVisionTasks(`${message.mp}/wasm`);
      const make = (delegate) => vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: message.model, delegate }, runningMode: 'VIDEO', numHands: 2 });
      let delegate = 'GPU';
      landmarker = await make('GPU').catch(() => { delegate = 'CPU'; return make('CPU'); });
      self.postMessage({ type: 'ready', delegate });
    } catch (error) {
      self.postMessage({ type: 'failed', error: String(error?.message || error) });
    }
    return;
  }
  if (message.type === 'frame') {
    const { bitmap, time } = message, start = performance.now();
    let landmarks = [], handedness = [];
    try {
      const result = landmarker ? landmarker.detectForVideo(bitmap, time) : null;
      landmarks = result?.landmarks || [];
      handedness = (result?.handedness || result?.handednesses || []).map((list) => list.map((one) => ({ categoryName: one.categoryName, score: one.score })));
    } catch {} finally { bitmap.close?.(); }
    self.postMessage({ type: 'hands', landmarks, handedness, ms: performance.now() - start });
    return;
  }
  if (message.type === 'stop') { try { landmarker?.close(); } catch {} self.close(); }
};
