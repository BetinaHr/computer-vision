import './style.css'
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision'

const video = document.getElementById('webcam')
const gestureText = document.getElementById('gesture')
const emojiText = document.getElementById('emoji')
const confidenceText = document.getElementById('confidence')
const startButton = document.getElementById('start-camera')

let gestureRecognizer
let lastVideoTime = -1
let streamStarted = false

const emojiMap = {
  Open_Palm: '🖐️',
  Closed_Fist: '✊',
  Pointing_Up: '☝️',
  Thumb_Up: '👍',
  Thumb_Down: '👎',
  Victory: '✌️',
  ILoveYou: '🤟',
  None: '🙂'
}

async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user' },
    audio: false
  })

  video.srcObject = stream

  await new Promise((resolve) => {
    video.onloadedmetadata = () => resolve()
  })
}

async function createGestureRecognizer() {
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
  )

  gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task'
    },
    runningMode: 'VIDEO',
    numHands: 1
  })
}

function updateUI(name, score) {
  gestureText.textContent = name
  emojiText.textContent = emojiMap[name] || '❓'
  confidenceText.textContent = `Confidence: ${(score * 100).toFixed(1)}%`
}

function predictWebcam() {
  if (!gestureRecognizer || video.readyState < 2) {
    requestAnimationFrame(predictWebcam)
    return
  }

  const nowInMs = Date.now()

  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime

    const results = gestureRecognizer.recognizeForVideo(video, nowInMs)

    if (results.gestures?.length && results.gestures[0]?.length) {
      const topGesture = results.gestures[0][0]
      updateUI(topGesture.categoryName, topGesture.score)
    } else {
      updateUI('None', 0)
    }
  }

  requestAnimationFrame(predictWebcam)
}

async function startDemo() {
  if (streamStarted) return
  startButton.disabled = true
  startButton.textContent = 'Стартиране...'

  try {
    await setupCamera()
    await createGestureRecognizer()
    streamStarted = true
    startButton.textContent = 'Камерата е активна'
    predictWebcam()
  } catch (error) {
    console.error(error)
    gestureText.textContent = 'Грешка'
    confidenceText.textContent = 'Неуспешно стартиране на камера или модел.'
    startButton.disabled = false
    startButton.textContent = 'Стартирай камерата'
  }
}

startButton.addEventListener('click', startDemo)
