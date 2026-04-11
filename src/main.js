import './style.css'
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision'

const video = document.getElementById('webcam')
const gestureText = document.getElementById('gesture')
const emojiText = document.getElementById('emoji')
const confidenceText = document.getElementById('confidence')
const startButton = document.getElementById('start-camera')
const stopButton = document.getElementById('stop-camera')
const scrollToTopBtn = document.getElementById('scrollToTopBtn')

let gestureRecognizer
let lastVideoTime = -1
let streamStarted = false
let stream = null
let animationFrameId = null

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
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user' },
    audio: false
  })

  video.srcObject = stream

  await new Promise((resolve) => {
    video.onloadedmetadata = () => resolve()
  })
}

async function createGestureRecognizer() {
  if (gestureRecognizer) return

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

  if (score > 0) {
    confidenceText.textContent = `Confidence: ${(score * 100).toFixed(1)}%`
  } else {
    confidenceText.textContent = 'Confidence: -'
  }
}

function predictWebcam() {
  if (!streamStarted) return

  if (!gestureRecognizer || video.readyState < 2) {
    animationFrameId = requestAnimationFrame(predictWebcam)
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

  animationFrameId = requestAnimationFrame(predictWebcam)
}

async function startDemo() {
  if (streamStarted) return

  startButton.disabled = true
  startButton.textContent = 'Стартиране...'

  try {
    await setupCamera()
    await createGestureRecognizer()

    streamStarted = true
    lastVideoTime = -1

    startButton.textContent = 'Камерата е активна'
    if (stopButton) stopButton.disabled = false

    predictWebcam()
  } catch (error) {
    console.error(error)
    gestureText.textContent = 'Грешка'
    confidenceText.textContent = 'Неуспешно стартиране на камера или модел.'
    startButton.disabled = false
    startButton.textContent = 'Стартирай камерата'
  }
}

function stopDemo() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }

  if (stream) {
    stream.getTracks().forEach((track) => track.stop())
    stream = null
  }

  video.srcObject = null
  streamStarted = false
  lastVideoTime = -1

  updateUI('None', 0)

  startButton.disabled = false
  startButton.textContent = 'Стартирай камерата'

  if (stopButton) stopButton.disabled = true
}

startButton.addEventListener('click', startDemo)

if (stopButton) {
  stopButton.addEventListener('click', stopDemo)
  stopButton.disabled = true
}

updateUI('None', 0)

function handleScrollToTopVisibility() {
  if (!scrollToTopBtn) return

  if (window.scrollY > 300) {
    scrollToTopBtn.classList.add('show')
  } else {
    scrollToTopBtn.classList.remove('show')
  }
}

scrollToTopBtn?.addEventListener('click', () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
})

window.addEventListener('scroll', handleScrollToTopVisibility)
handleScrollToTopVisibility()