// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  ArrowDownAZ, Asterisk, Blend, BookA, ChartColumnBig, ChartNoAxesColumn, CodeXml, Combine, EyeOff, Filter, FoldVertical, Gauge, GitCompareArrows,
  Hash, Languages, ListX, Music2, PilcrowRight, Quote, ReplaceAll, Smile, Space, Sparkles, Tally5, WholeWord,
} from "lucide-react";

export default {
  "word-counter": WholeWord,
  "character-counter": Tally5,
  "keyword-density": ChartNoAxesColumn,
  "letter-frequency": ChartColumnBig,
  "word-list": BookA,
  readability: Gauge,
  "syllable-counter": Music2,
  "compare-texts": GitCompareArrows,
  "compare-lists": Blend,
  "merge-lists": Combine,
  "find-replace": ReplaceAll,
  "filter-lines": Filter,
  "clean-text": Sparkles,
  "hidden-characters": EyeOff,
  "remove-line-breaks": PilcrowRight,
  "remove-extra-spaces": Space,
  "remove-empty-lines": FoldVertical,
  "remove-duplicate-lines": ListX,
  "remove-punctuation": Asterisk,
  "remove-numbers": Hash,
  "remove-emojis": Smile,
  "remove-accents": Languages,
  "remove-html-tags": CodeXml,
  "smart-quotes": Quote,
  "sort-lines": ArrowDownAZ,
};
