// Computer vision
import './style.css';
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';

const video = document.getElementById('webcam');
const gestureText = document.getElementById('gesture');
const emojiText = document.getElementById('emoji');
const confidenceText = document.getElementById('confidence');

let gestureRecognizer;
let lastVideoTime = -1;

const emojiMap = {
  Open_Palm: '🖐️',
  Closed_Fist: '✊',
  Pointing_Up: '☝️',
  Thumb_Up: '👍',
  Thumb_Down: '👎',
  Victory: '✌️',
  ILoveYou: '🤟',
  None: '🙂'
};

async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: false
  });

  video.srcObject = stream;

  return new Promise((resolve) => {
    video.onloadedmetadata = () => {
      resolve();
    };
  });
}

async function createGestureRecognizer() {
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
  );

  gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-tasks/gesture_recognizer/gesture_recognizer.task'
    },
    runningMode: 'VIDEO',
    numHands: 1
  });
}

function updateUI(categoryName, score) {
  const emoji = emojiMap[categoryName] || '❓';

  gestureText.textContent = categoryName;
  emojiText.textContent = emoji;
  confidenceText.textContent = `Confidence: ${(score * 100).toFixed(1)}%`;
}

async function predictWebcam() {
  const nowInMs = Date.now();

  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;

    const results = gestureRecognizer.recognizeForVideo(video, nowInMs);

    if (
      results.gestures &&
      results.gestures.length > 0 &&
      results.gestures[0].length > 0
    ) {
      const topGesture = results.gestures[0][0];
      updateUI(topGesture.categoryName, topGesture.score);
    } else {
      updateUI('None', 0);
    }
  }

  window.requestAnimationFrame(predictWebcam);
}

async function init() {
  await setupCamera();
  await createGestureRecognizer();
  predictWebcam();
}

init().catch((error) => {
  console.error(error);
  gestureText.textContent = 'Error';
  confidenceText.textContent = 'Could not start camera or recognizer.';
});

