// What a piece of HTML looks like, in a frame that may do nothing.
import "./data.css";
export default function Preview({ html, title = "Preview" }) {
  return <iframe className="dt-frame" sandbox="" title={title} srcDoc={`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><style>body{margin:16px;font-family:system-ui,sans-serif;color:#1a1820;background:#fff}</style>${html}`} />;
}
