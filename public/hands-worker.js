// Hand tracking off the page's own thread (Marcus, 2 Dec: "it was ultra smooth before, now super choppy"). Reading a
// camera frame waits on the graphics card; on the page's thread that wait stopped the figure for a moment every frame.
// Here it waits alone: the page gets the hand points as a message and keeps drawing every frame.
// Messages in: { type: 'start', mp, model } once, then { type: 'frame', bitmap, time } (the bitmap is handed over and
// closed here). Out: { type: 'ready', delegate }, { type: 'failed', error }, { type: 'hands', landmarks, handedness, ms }.
let landmarker = null, face = false;
// Faces (task 'face'): out { type: 'face', faces: [{ x, y, w }] }: the point between the eyes and the face's width, 0-1 of the frame.
self.onmessage = async (event) => {
  const message = event.data || {};
  if (message.type === 'start') {
    try {
      const vision = await import(`${message.mp}/vision_bundle.mjs`);
      const files = await vision.FilesetResolver.forVisionTasks(`${message.mp}/wasm`);
      /* task 'face' (3D view, 19 Dec): Google's BlazeFace finds the face and its eyes, a few ms a frame. */
      face = message.task === 'face';
      const make = (delegate) => (face ? vision.FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: message.model, delegate }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 }) : vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: message.model, delegate }, runningMode: 'VIDEO', numHands: 2 }));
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
    if (face) {
      let faces = [];
      try {
        const found = landmarker ? landmarker.detectForVideo(bitmap, time) : null;
        faces = (found?.detections || []).map((one) => { const k = one.keypoints || [], box = one.boundingBox || {}, w = bitmap.width || 1, h = bitmap.height || 1;
          const x = k.length > 1 ? (k[0].x + k[1].x) / 2 : ((box.originX || 0) + (box.width || 0) / 2) / w, y = k.length > 1 ? (k[0].y + k[1].y) / 2 : ((box.originY || 0) + (box.height || 0) * 0.4) / h;
          return { x, y, w: (box.width || 0) / w }; });
      } catch {} finally { bitmap.close?.(); }
      self.postMessage({ type: 'face', faces, ms: performance.now() - start });
      return;
    }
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
