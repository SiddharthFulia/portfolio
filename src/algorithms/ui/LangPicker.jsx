// The language, and its version where there are several. Small lists that open, because
// there are more languages than fit beside each other.
import { Select } from 'antd'

export default function LangPicker({ lang, langs, onLang, label = 'Language', version, versions = [], onVersion }) {
  return (
    <>
      <Select
        className="alg-lang" aria-label={label} value={lang} onChange={onLang} popupMatchSelectWidth={false} listHeight={380} virtual={false}
        options={langs.map((l) => ({ value: l.id, label: l.soon ? `${l.name}, soon` : l.name, disabled: !!l.soon }))}
      />
      {versions.length > 1 && (
        <Select
          className="alg-version" aria-label="Version" value={version} onChange={onVersion} popupMatchSelectWidth={false} virtual={false}
          options={versions.map((v) => ({ value: v.id, label: v.name }))}
        />
      )}
    </>
  )
}
