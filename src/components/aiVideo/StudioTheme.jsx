// The site's own typeface for the antd controls of the video pages, also in the
// dialogs and menus they open. Without it antd falls back to the system font.
import { ConfigProvider } from 'antd'

const theme = { token: { fontFamily: 'inherit' } }

export default function StudioTheme({ children }) {
  return <ConfigProvider theme={theme}>{children}</ConfigProvider>
}
