// The site's own typeface for the antd controls of the video pages, also in the
// dialogs and menus they open: without it antd falls back to the system font.
// And the accent where antd works it out from colorPrimary: it can't read a
// var() there and lands on black (switches, checkboxes, focused fields).
import { createContext, useContext } from 'react'
import { ConfigProvider, Modal } from 'antd'
import '../../styles/video-studio.css'

const accent = { colorPrimary: 'rgb(var(--accent-c))' }
const field = { activeBorderColor: 'rgb(var(--accent-c))', hoverBorderColor: 'rgb(var(--ink-3-c))' }
const theme = {
  token: { fontFamily: 'inherit' },
  components: {
    Switch: accent, Checkbox: accent, Radio: accent, Spin: accent, Progress: { defaultColor: 'rgb(var(--accent-c))' },
    Button: { colorPrimary: 'rgb(var(--accent-c))', colorPrimaryHover: 'rgb(var(--accent-c) / 0.9)', colorPrimaryActive: 'rgb(var(--accent-c) / 0.8)', primaryColor: 'rgb(var(--accent-ink-c))' },
    Input: field, InputNumber: field, Select: field,
    Slider: { handleColor: 'rgb(var(--accent-c))', handleActiveColor: 'rgb(var(--accent-c))', handleActiveOutlineColor: 'rgb(var(--accent-c) / 0.3)', handleColorDisabled: 'rgb(var(--ink-3-c))' },
  },
}

const Dialog = createContext(Modal)

function Dialogs({ children }) {
  const [modal, holder] = Modal.useModal()
  return <Dialog.Provider value={modal}>{children}{holder}</Dialog.Provider>
}

export default function StudioTheme({ children }) {
  return <ConfigProvider theme={theme}><Dialogs>{children}</Dialogs></ConfigProvider>
}

/** confirm() and error() in the page's theme. antd's own Modal.confirm knows no
 *  theme and is a white box on the dark page; it stays the answer elsewhere. */
export const useDialog = () => useContext(Dialog)
