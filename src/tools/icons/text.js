// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  ArrowDownAZ, Blend, BookA, ChartColumnBig, ChartNoAxesColumn, Combine, Filter, Gauge, GitCompareArrows, ListX, Music2, ReplaceAll, Tally5,
  WholeWord,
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
  "remove-duplicate-lines": ListX,
  "sort-lines": ArrowDownAZ,
};
