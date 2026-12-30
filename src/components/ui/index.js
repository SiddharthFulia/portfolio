// Site-wide UI primitives. Import from here, not from `antd` directly,
// for any control that has a wrapper:
//
//   ✅  import { Button, Slider } from '../components/ui'
//   ❌  import { Button, Slider } from 'antd'   ← bypasses the consistency layer
//
// The wrappers default to safe HTML semantics (button type="button")
// and the project's dark-theme palette. New shared primitives go here.

export { default as Button } from './Button'
export { default as ButtonLink } from './ButtonLink'
export { default as Slider } from './Slider'
export { default as WorkerPulse, WorkerPanel, WorkerWait } from './WorkerPulse'
export { default as AutoLoad, Bone } from './AutoLoad'
export { useAutoLoad, useReveal } from './useAutoLoad'
export { default as NearVideo } from './NearVideo'
export { default as OutsidePicture } from './OutsidePicture'
