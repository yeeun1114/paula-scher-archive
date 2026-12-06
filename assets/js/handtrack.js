const TASKS_VERSION = "0.10.14";
const TASKS_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}`;

export async function startHandTracking(video, onMove) {
  const { FilesetResolver, HandLandmarker } = await import(TASKS_URL);
  const vision = await FilesetResolver.forVisionTasks(`${TASKS_URL}/wasm`);
  const modelAssetPath = new URL("../models/hand_landmarker.task", import.meta.url).href;
  let landmarker;
  try {
    landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: .5,
      minHandPresenceConfidence: .5,
      minTrackingConfidence: .5
    });
  } catch {
    landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate: "CPU" },
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: .5,
      minHandPresenceConfidence: .5,
      minTrackingConfidence: .5
    });
  }

  let running = true;
  let raf = 0;
  let previousX = null;
  let smoothedX = null;
  let lastFrame = 0;
  let lastSeen = 0;
  const tick = (now) => {
    if (!running) return;
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && now - lastFrame >= 32) {
      lastFrame = now;
      const result = landmarker.detectForVideo(video, now);
      const landmarks = result.landmarks?.[0];
      if (landmarks?.length) {
        const palmX = [0, 5, 9, 13, 17].reduce((sum, index) => sum + landmarks[index].x, 0) / 5;
        const mirroredX = 1 - palmX;
        smoothedX = smoothedX === null ? mirroredX : smoothedX * .78 + mirroredX * .22;
        if (previousX !== null) {
          const deltaX = smoothedX - previousX;
          onMove(Math.abs(deltaX) < .0025 ? 0 : deltaX);
        }
        previousX = smoothedX;
        lastSeen = now;
      } else if (now - lastSeen > 400) {
        previousX = null;
        smoothedX = null;
      }
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    landmarker.close();
    onMove(0);
  };
}
