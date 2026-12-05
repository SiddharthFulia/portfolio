// Shared Sentinel UI constants — presets mirror sentinel/CONTRACT.md §4
// exactly (ids are wire values, don't rename).

export const PRESETS = [
  {
    id: 'auto',
    label: 'Auto',
    badge: 'Default',
    desc: 'Adapts to a 2s budget — steps between models as latency allows',
  },
  {
    id: 'fast',
    label: 'Fast',
    badge: '≤1s',
    desc: 'YOLO26-S · 20fps analysis · snappiest boxes',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    badge: '≤2s',
    desc: 'RF-DETR-M · the accuracy/speed sweet spot',
  },
  {
    id: 'best',
    label: 'Best',
    badge: '≤5s',
    desc: 'RF-DETR-L · maximum accuracy · unlocks density',
  },
]

export const DEFAULT_DETECT = { people: true, faces: false, fire: true, density: false }
export const DEFAULT_BUDGET_MS = 2000

// ─── Custom objects (YOLOE open vocabulary, contract §4) ────────────────
// Violet is the custom-detection accent everywhere: chips, overlay boxes,
// replay layer — distinct from people (amber), faces (rose), fire (red).
export const CUSTOM_ACCENT = '#a78bfa'
export const CUSTOM_MAX_LABELS = 1000
export const DEFAULT_CUSTOM = { labels: [], everything: false }

// Curated quick-add vocab packs — real object names YOLOE grounds well.
export const VOCAB_PACKS = [
  {
    id: 'street',
    label: 'Street',
    items: [
      'traffic light', 'stop sign', 'bicycle', 'motorcycle', 'bus', 'truck',
      'fire hydrant', 'crosswalk', 'streetlight', 'pothole', 'parking meter',
      'traffic cone', 'road sign', 'scooter', 'taxi', 'van', 'bench',
      'billboard', 'manhole cover', 'guardrail',
    ],
  },
  {
    id: 'home',
    label: 'Home',
    items: [
      'sofa', 'television', 'lamp', 'refrigerator', 'microwave', 'oven',
      'sink', 'toilet', 'bed', 'pillow', 'mirror', 'vase', 'potted plant',
      'clock', 'bookshelf', 'remote control', 'washing machine', 'curtain',
      'rug', 'door', 'window',
    ],
  },
  {
    id: 'office',
    label: 'Office',
    items: [
      'laptop', 'keyboard', 'computer mouse', 'monitor', 'desk',
      'office chair', 'whiteboard', 'projector', 'printer', 'telephone',
      'notebook', 'pen', 'stapler', 'coffee mug', 'headphones', 'webcam',
      'filing cabinet', 'water bottle', 'marker', 'backpack',
    ],
  },
  {
    id: 'animals',
    label: 'Animals',
    items: [
      'dog', 'cat', 'bird', 'horse', 'cow', 'sheep', 'goat', 'pig',
      'rabbit', 'squirrel', 'deer', 'elephant', 'lion', 'tiger', 'bear',
      'monkey', 'snake', 'duck', 'chicken', 'fish',
    ],
  },
  {
    id: 'food',
    label: 'Food',
    items: [
      'pizza', 'burger', 'sandwich', 'hot dog', 'salad', 'pasta', 'sushi',
      'taco', 'apple', 'banana', 'orange', 'strawberry', 'carrot',
      'broccoli', 'bread', 'cake', 'donut', 'cookie', 'ice cream',
      'coffee cup', 'wine glass', 'bottle',
    ],
  },
  {
    id: 'sports',
    label: 'Sports',
    items: [
      'soccer ball', 'basketball', 'tennis racket', 'tennis ball',
      'baseball bat', 'baseball glove', 'skateboard', 'surfboard', 'skis',
      'snowboard', 'frisbee', 'golf club', 'hockey stick', 'volleyball',
      'football', 'helmet', 'dumbbell', 'yoga mat', 'treadmill',
    ],
  },
  {
    id: 'safety',
    label: 'Safety',
    items: [
      'fire extinguisher', 'smoke detector', 'hard hat', 'safety vest',
      'safety goggles', 'first aid kit', 'warning sign', 'exit sign',
      'fire alarm', 'gas mask', 'gloves', 'barricade', 'caution tape',
      'emergency light', 'defibrillator', 'ladder', 'fire hose', 'sprinkler',
    ],
  },
  {
    id: 'vehicles',
    label: 'Vehicles',
    items: [
      'car', 'truck', 'bus', 'motorcycle', 'bicycle', 'van', 'ambulance',
      'fire truck', 'police car', 'taxi', 'train', 'tram', 'boat',
      'airplane', 'helicopter', 'forklift', 'tractor', 'excavator',
      'trailer', 'drone',
    ],
  },
]

// pts (ms from session start) → m:ss for the alert timeline + summaries.
export const fmtPts = (ms) => {
  const s = Math.max(0, Math.floor((ms || 0) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export const fmtDuration = (sec) => {
  if (sec == null) return '—'
  const s = Math.round(sec)
  const m = Math.floor(s / 60)
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`
}
