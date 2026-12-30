// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  ArrowDown10, BookOpen, Combine, Contrast, Droplets, Eraser, FileDigit, FileMinus2, FileOutput, Files, FileText, FileType, FileX2, Grid2x2, Hash, Info, Layers2, Link2,
  Lock, LockOpen, Moon, NotebookPen, PanelTop, RotateCw, Ruler, Scaling, Scissors, Shuffle, SquareDashed, Stamp, Tag, TextSearch, WholeWord,
} from "lucide-react";

export default {
  "merge-pdf": Combine, "split-pdf": Scissors, "extract-pdf-pages": FileOutput, "delete-pdf-pages": FileX2, "rotate-pdf": RotateCw, "reverse-pdf": ArrowDown10,
  "interleave-pdf": Shuffle, "remove-empty-pages": FileMinus2, "count-pdf-pages": Files, "page-numbers": Hash, "bates-numbers": FileDigit, "header-footer-pdf": PanelTop,
  "watermark-pdf": Droplets, "stamp-pdf": Stamp, "letterhead-pdf": Layers2, "pages-per-sheet": Grid2x2, "booklet-pdf": BookOpen, "poster-pdf": Scaling,
  "resize-pdf": Ruler, "margins-pdf": SquareDashed, "grey-pdf": Contrast, "dark-pdf": Moon, "pdf-to-text": FileText, "pdf-to-markdown": NotebookPen,
  "pdf-to-word": FileType, "pdf-word-count": WholeWord, "search-pdfs": TextSearch, "pdf-links": Link2, "protect-pdf": Lock, "unlock-pdf": LockOpen,
  "pdf-info": Info, "remove-pdf-metadata": Eraser, "edit-pdf-details": Tag,
};
