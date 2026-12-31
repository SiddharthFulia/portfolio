// Barrel — shared primitives for `/algorithms/*` topic pages.
//
// Sibling agents authoring a visualiser page typically pull in:
//
//   import {
//     ExplanationBlock, TeX,
//     VisualiserSection, VizPanel, ControlsPanel,
//     StepControls, useStepEngine,
//     Field, TextInput, Chip,
//     ComplexityTable, MultiLangCode, RealWorldCard,
//   } from '../../components/algorithms'
//
// Topic catalog exports (for the hub / sidebar / chip bar):
//   TOPICS, TOPICS_BY_SLUG, CATEGORIES, FILTERS, FEATURED_SLUGS
//
// Tones (for pages that render their own cells / nodes):
//   TONE, svgTone

/* Layout wrappers + form primitives + small pieces */
export {
  VisualiserSection,
  VizPanel,
  ControlsPanel,
  Field,
  TextInput,
  Choice,
  Toggle,
  FormNote,
  Now,
  CellTable,
  Facts,
  Fact,
  Legend,
  Chip,
  Lane,
  Row,
  Steps,
  Sides,
  usePhone,
  useSideways,
} from './layout'

/* Transport + animation engine */
export { default as StepControls } from './StepControls'
export { fitBox } from './fitBox'
export { default as useStepEngine, linkEngines } from './useStepEngine'

/* Below-fold blocks */
export { default as ComplexityTable } from './ComplexityTable'
export { default as ExplanationBlock, TeX } from './ExplanationBlock'
export { default as MultiLangCode } from './MultiLangCode'
export { default as lineMap } from './lineMap'
export { default as readInt } from './readInt'
export { default as IntInput, SeedInput } from './IntInput'
export { TONE, svgTone } from './tones'
export { default as RealWorldCard } from './RealWorldCard'

/* Topic catalog (used by hub + sidebar) */
export {
  TOPICS,
  TOPICS_BY_SLUG,
  CATEGORIES,
  FILTERS,
  FEATURED_SLUGS,
} from './topics'
