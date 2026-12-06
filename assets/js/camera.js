(() => {
  const button = document.querySelector("#camera-toggle");
  const frame = document.querySelector("#camera-frame");
  const video = document.querySelector("#camera-video");
  const note = document.querySelector("#camera-note");
  const status = document.querySelector("#camera-status");
  const defaultNote = note.textContent;
  let cameraState = "off";
  let stream = null;
  let stopHandTracking = null;
  let requestId = 0;
  window.cameraState = cameraState;

  function setState(next) {
    cameraState = next;
    window.cameraState = next;
    const on = next === "on" || next === "requesting";
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-checked", String(on));
    button.setAttribute("aria-label", on ? "Camera on" : "Camera off");
  }

  async function turnOn() {
    const currentRequest = ++requestId;
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("denied");
      note.textContent = "카메라를 사용할 수 없어요. HTTPS 또는 localhost에서 열고 브라우저 설정에서 허용해 주세요.";
      return;
    }
    setState("requesting");
    status.textContent = "카메라 연결을 기다리는 중이에요.";
    note.textContent = defaultNote;
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 360 } }
      });
      if (currentRequest !== requestId) {
        nextStream.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = nextStream;
      video.srcObject = stream;
      await video.play();
      frame.hidden = false;
      requestAnimationFrame(() => frame.classList.add("is-visible"));
      setState("on");
      status.textContent = "";
      try {
        const { startHandTracking } = await import("./handtrack.js");
        if (currentRequest !== requestId || cameraState !== "on") return;
        stopHandTracking = await startHandTracking(video, (deltaX) => {
          window.dispatchEvent(new CustomEvent("paula:move", { detail: { deltaX } }));
        });
      } catch (error) {
        console.error("Hand tracking could not start:", error);
        status.textContent = "손 인식을 시작하지 못했어요. 카메라는 켜져 있어요.";
      }
    } catch (error) {
      if (currentRequest !== requestId) return;
      console.error("Camera could not start:", error);
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      setState("denied");
      note.textContent = "카메라를 사용할 수 없어요. 브라우저 설정에서 허용해 주세요.";
      status.textContent = "";
    }
  }

  function turnOff() {
    requestId += 1;
    setState("off");
    stopHandTracking?.();
    stopHandTracking = null;
    if (stream) stream.getTracks().forEach((track) => track.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    frame.classList.remove("is-visible");
    window.setTimeout(() => { frame.hidden = true; }, 200);
    note.textContent = defaultNote;
    status.textContent = "";
  }

  button.addEventListener("click", () => {
    if (cameraState === "on" || cameraState === "requesting") turnOff();
    else turnOn();
  });
})();
