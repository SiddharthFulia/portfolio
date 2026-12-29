// The site's own typeface for the antd controls of the video pages, also in the
// dialogs and menus they open: without it antd falls back to the system font.
// And the accent where antd works it out from colorPrimary: it can't read a
// var() there and lands on black (switches, checkboxes, focused fields).
import { ConfigProvider } from 'antd'

const accent = { colorPrimary: 'rgb(var(--accent-c))' }
const field = { activeBorderColor: 'rgb(var(--accent-c))', hoverBorderColor: 'rgb(var(--ink-3-c))' }
const theme = {
  token: { fontFamily: 'inherit' },
  components: {
    Switch: accent, Checkbox: accent, Radio: accent, Spin: accent, Progress: { defaultColor: 'rgb(var(--accent-c))' },
    Input: field, InputNumber: field, Select: field,
  },
}

export default function StudioTheme({ children }) {
  return <ConfigProvider theme={theme}>{children}</ConfigProvider>
}
