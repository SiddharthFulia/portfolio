// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  ArrowDown10, Combine, FileMinus2, FileOutput, Files, FileX2, RotateCw, Scissors, Shuffle,
} from "lucide-react";

export default {
  "merge-pdf": Combine, "split-pdf": Scissors, "extract-pdf-pages": FileOutput, "delete-pdf-pages": FileX2, "rotate-pdf": RotateCw, "reverse-pdf": ArrowDown10,
  "interleave-pdf": Shuffle, "remove-empty-pages": FileMinus2, "count-pdf-pages": Files,
};
