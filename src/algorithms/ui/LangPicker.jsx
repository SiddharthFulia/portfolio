// The language, and its version where there are several. Small lists that open, because
// there are more languages than fit beside each other.
import { Select } from 'antd'

/**
 * What tells the versions of a language apart comes first, the rest behind it:
 * five versions named GCC 15 are "C++23, GCC 15", "C++20, GCC 15" and so on, Java 21 is "Java 21".
 */
export function versionSaid({ name, standard }, versions) {
  const same = standard && new Set(versions.map((v) => v.name)).size < versions.length
  return same ? [standard[0].toUpperCase() + standard.slice(1), name] : [name, standard].filter(Boolean)
}

// In the closed box beside the language: its name isn't said again, and .alg-more goes where there is little room.
const short = (v, versions, language) => {
  const [head, rest] = versionSaid(v, versions), [, by, number] = /^(Node\.js |Edition )(.+)$/.exec(head) ?? []
  return <span>{by && <span className="alg-more">{by}</span>}{number ?? (head.startsWith(`${language} `) ? head.slice(language.length + 1) : head)}{rest && <span className="alg-more">, {rest}</span>}</span>
}

export default function LangPicker({ lang, langs, onLang, label = 'Language', version, versions = [], onVersion }) {
  return (
    <>
      <Select
        className="alg-lang" aria-label={label} value={lang} onChange={onLang} popupMatchSelectWidth={false} listHeight={380} virtual={false}
        options={langs.map((l) => ({ value: l.id, label: l.soon ? `${l.name}, soon` : l.name, disabled: !!l.soon }))}
      />
      {versions.length > 1 && (
        <Select
          className="alg-version" aria-label="Version" value={version} onChange={onVersion} popupMatchSelectWidth={false} listHeight={380} virtual={false}
          options={versions.map((v) => ({ value: v.id, label: versionSaid(v, versions).join(', ') }))}
          labelRender={({ value }) => short(versions.find((v) => v.id === value) ?? versions[0], versions, langs.find((l) => l.id === lang)?.name)}
        />
      )}
    </>
  )
}
