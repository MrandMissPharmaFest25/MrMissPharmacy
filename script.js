// script.js — VIDEO SMILE CAM (1000x1000, MP4 EXPORT)
let nickname = '';
let videoFile = null;
let videoUrl = null;
let trimStart = 0;
let trimEnd = 5;
let rotation = 0;
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let isDragging = false;
let dragStartX, dragStartY;

const CANVAS_SIZE = 1000;
const MAX_DURATION = 15; // seconds

const frameImage = new Image();
frameImage.src = 'frame.png';

// DOM
const trimVideoEl = document.getElementById('trimVideo');
const fitCanvas = document.getElementById('fitCanvas');
const fitCtx = fitCanvas.getContext('2d');
const finalVideoEl = document.getElementById('finalVideo');

// === RECORD / UPLOAD ===
document.getElementById('btn-record-video').onclick = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    const mediaRecorder = new MediaRecorder(stream);
    const chunks = [];

    mediaRecorder.ondataavailable = e => chunks.push(e.data);
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      const blob = new Blob(chunks, { type: 'video/webm' });
      videoFile = blob;
      videoUrl = URL.createObjectURL(blob);
      proceedToNickname();
    };

    mediaRecorder.start();
    setTimeout(() => mediaRecorder.stop(), MAX_DURATION * 1000);
  } catch (err) {
    alert('Camera access denied. Please allow camera permissions.');
    console.error(err);
  }
};

document.getElementById('btn-upload-video').onclick = () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'video/*';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) {
      alert('Video too large! Max 100MB.');
      return;
    }
    videoFile = file;
    videoUrl = URL.createObjectURL(file);
    proceedToNickname();
  };
  input.click();
};

function proceedToNickname() {
  trimVideoEl.src = videoUrl;
  trimVideoEl.onloadedmetadata = () => {
    const duration = trimVideoEl.duration;
    if (duration > MAX_DURATION) {
      trimEnd = MAX_DURATION;
    } else {
      trimEnd = duration;
    }
    document.getElementById('trimEnd').max = duration;
    document.getElementById('trimEnd').value = trimEnd;
    updateTrimDisplay();
  };
  nicknameModal.classList.add('active');
}

// === NICKNAME FORM ===
document.getElementById('nickname-form').onsubmit = (e) => {
  e.preventDefault();
  nickname = document.getElementById('nickname-input').value.trim();
  if (!nickname) return;

  // Silent Formspree
  const formData = new FormData();
  formData.append('nickname', nickname);
  fetch('https://formspree.io/f/YOUR_FORM_ID', {
    method: 'POST',
    body: formData,
    mode: 'no-cors'
  }).catch(() => {});

  nicknameModal.classList.remove('active');
  showScreen('screen3-trim');
};

// === TRIM CONTROLS ===
document.getElementById('trimStart').oninput = updateTrimDisplay;
document.getElementById('trimEnd').oninput = updateTrimDisplay;

function updateTrimDisplay() {
  const start = parseFloat(document.getElementById('trimStart').value);
  const end = parseFloat(document.getElementById('trimEnd').value);
  if (end - start > MAX_DURATION) {
    document.getElementById('trimEnd').value = start + MAX_DURATION;
  }
  trimStart = parseFloat(document.getElementById('trimStart').value);
  trimEnd = parseFloat(document.getElementById('trimEnd').value);
  
  document.getElementById('startTime').textContent = trimStart.toFixed(1) + 's';
  document.getElementById('endTime').textContent = trimEnd.toFixed(1) + 's';
  document.getElementById('duration').textContent = ` (${(trimEnd - trimStart).toFixed(1)}s)`;
}

document.getElementById('btn-confirm-trim').onclick = () => {
  if (trimEnd - trimStart <= 0) {
    alert('Please select a valid duration.');
    return;
  }
  setupFitScreen();
  showScreen('screen4-fit');
};

function setupFitScreen() {
  const video = document.createElement('video');
  video.src = videoUrl;
  video.muted = true;
  video.onloadedmetadata = () => {
    // Center video in 1000x1000
    offsetX = CANVAS_SIZE / 2 - video.videoWidth / 2;
    offsetY = CANVAS_SIZE / 2 - video.videoHeight / 2;
    scale = 1;
    rotation = 0;
    animateFitPreview(video);
  };
}

function animateFitPreview(video) {
  if (!video) return;
  fitCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  
  fitCtx.save();
  fitCtx.translate(offsetX + video.videoWidth / 2, offsetY + video.videoHeight / 2);
  fitCtx.rotate((rotation * Math.PI) / 180);
  fitCtx.scale(scale, scale);
  fitCtx.drawImage(video, -video.videoWidth / 2, -video.videoHeight / 2);
  fitCtx.restore();
  
  if (frameImage.complete) {
    fitCtx.drawImage(frameImage, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }
  
  requestAnimationFrame(() => animateFitPreview(video));
}

// === FIT SCREEN DRAG/ROTATE/ZOOM ===
fitCanvas.addEventListener('mousedown', startDrag);
fitCanvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  startDrag(e.touches[0]);
});

function startDrag(e) {
  const rect = fitCanvas.getBoundingClientRect();
  const x = (e.clientX || e.touches[0].clientX) - rect.left;
  const y = (e.clientY || e.touches[0].clientY) - rect.top;
  isDragging = true;
  dragStartX = x - offsetX;
  dragStartY = y - offsetY;
  fitCanvas.style.cursor = 'grabbing';
}

window.addEventListener('mousemove', drag);
window.addEventListener('touchmove', (e) => {
  e.preventDefault();
  drag(e.touches[0]);
});

function drag(e) {
  if (!isDragging) return;
  const rect = fitCanvas.getBoundingClientRect();
  const x = (e.clientX || e.touches[0].clientX) - rect.left;
  const y = (e.clientY || e.touches[0].clientY) - rect.top;
  offsetX = x - dragStartX;
  offsetY = y - dragStartY;
  drawFitPreview();
}

window.addEventListener('mouseup', endDrag);
window.addEventListener('touchend', endDrag);
window.addEventListener('touchcancel', endDrag);
fitCanvas.addEventListener('mouseleave', endDrag);

function endDrag() {
  if (isDragging) {
    isDragging = false;
    fitCanvas.style.cursor = 'grab';
  }
}

document.getElementById('zoomSlider').oninput = (e) => {
  scale = parseFloat(e.target.value);
  drawFitPreview();
};

document.getElementById('btn-rotate').onclick = () => {
  rotation = (rotation + 90) % 360;
  drawFitPreview();
};

function drawFitPreview() {
  const video = document.createElement('video');
  video.src = videoUrl;
  video.muted = true;
  video.onloadedmetadata = () => {
    fitCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    fitCtx.save();
    fitCtx.translate(offsetX + video.videoWidth / 2, offsetY + video.videoHeight / 2);
    fitCtx.rotate((rotation * Math.PI) / 180);
    fitCtx.scale(scale, scale);
    fitCtx.drawImage(video, -video.videoWidth / 2, -video.videoHeight / 2);
    fitCtx.restore();
    if (frameImage.complete) {
      fitCtx.drawImage(frameImage, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
  };
}

// === RENDER VIDEO ===
document.getElementById('btn-proceed-render').onclick = () => {
  showScreen('screen5-processing');
  renderFinalVideo();
};

async function renderFinalVideo() {
  const video = document.createElement('video');
  video.src = videoUrl;
  video.muted = true;
  await new Promise(resolve => video.onloadedmetadata = resolve);

  const segmentDuration = trimEnd - trimStart;
  const fps = 30;
  const totalFrames = Math.floor(segmentDuration * fps);

  const stream = fitCanvas.captureStream(fps);
  const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
  const chunks = [];

  mediaRecorder.ondataavailable = e => chunks.push(e.data);
  mediaRecorder.start();

  let frame = 0;
  const interval = setInterval(() => {
    if (frame >= totalFrames) {
      clearInterval(interval);
      mediaRecorder.stop();
      return;
    }

    const currentTime = trimStart + (frame / fps);
    video.currentTime = currentTime;
    video.onseeked = () => {
      fitCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      fitCtx.save();
      fitCtx.translate(offsetX + video.videoWidth / 2, offsetY + video.videoHeight / 2);
      fitCtx.rotate((rotation * Math.PI) / 180);
      fitCtx.scale(scale, scale);
      fitCtx.drawImage(video, -video.videoWidth / 2, -video.videoHeight / 2);
      fitCtx.restore();
      if (frameImage.complete) {
        fitCtx.drawImage(frameImage, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      }
    };
    frame++;
  }, 1000 / fps);

  await new Promise(resolve => mediaRecorder.onstop = resolve);
  const blob = new Blob(chunks, { type: 'video/webm' });
  const url = URL.createObjectURL(blob);
  finalVideoEl.src = url;

  // Prepare download
  const downloadBtn = document.getElementById('btn-download-video');
  downloadBtn.onclick = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmileCam_${nickname || 'User'}.mp4`;
    a.click();
    setTimeout(showThankYou, 500);
  };

  showScreen('screen6-preview');
}

// === NAVIGATION ===
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function goBackToUpload() {
  showScreen('screen1');
}

function goBackToTrim() {
  showScreen('screen3-trim');
}

function startOver() {
  if (videoUrl) URL.revokeObjectURL(videoUrl);
  videoFile = null;
  videoUrl = null;
  showScreen('screen1');
}

// === UTILS ===
function showThankYou() {
  showScreen('screen7-thankyou');
  createConfetti();
}

function createConfetti() {
  const container = document.getElementById('confetti');
  const colors = ['#ffcc00', '#ff6b6b', '#4ecdc4', '#5563de', '#ff9a3c'];
  for (let i = 0; i < 150; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width = (Math.random() * 10 + 5) + 'px';
    piece.style.height = piece.style.width;
    container.appendChild(piece);
    piece.animate([
      { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
      { transform: `translateY(${100 + Math.random() * 50}vh) rotate(${Math.random() * 360}deg)`, opacity: 0 }
    ], {
      duration: 2000 + Math.random() * 3000,
      easing: 'cubic-bezier(0.1, 0.8, 0.2, 1)'
    });
  }
}