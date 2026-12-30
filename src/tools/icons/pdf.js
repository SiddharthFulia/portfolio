// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  ArrowDown10, Bookmark, BookOpen, CalendarDays, Combine, Contrast, Crop, Droplets, Eraser, EyeOff, FileArchive, FileDiff, FileDigit, FileMinus2, FileOutput, Files,
  FileText, FileType, FileX2, Grid2x2, Grid3x3, Hash, Heading, Highlighter, Image, ImageDown, ImagePlus, Images, Info, Layers2, LayoutGrid, LetterText, Link2, ListChecks,
  Lock, LockOpen, Minimize2, Moon, NotebookPen, PanelTop, PenLine, RotateCw, Ruler, Scaling, ScanLine, Scissors, Shuffle, Signature, SquareDashed, Stamp, Table2, Tag,
  TextSearch, WholeWord, Wrench,
} from "lucide-react";

export default {
  "merge-pdf": Combine, "split-pdf": Scissors, "organize-pdf": LayoutGrid, "extract-pdf-pages": FileOutput, "delete-pdf-pages": FileX2, "rotate-pdf": RotateCw,
  "reverse-pdf": ArrowDown10, "interleave-pdf": Shuffle, "remove-empty-pages": FileMinus2, "count-pdf-pages": Files, "page-numbers": Hash, "bates-numbers": FileDigit,
  "header-footer-pdf": PanelTop, "watermark-pdf": Droplets, "stamp-pdf": Stamp, "letterhead-pdf": Layers2, "sign-pdf": Signature, "fill-pdf-form": ListChecks,
  "write-on-pdf": PenLine, "highlight-pdf": Highlighter, "redact-pdf": EyeOff, "pages-per-sheet": Grid2x2, "booklet-pdf": BookOpen, "poster-pdf": Scaling,
  "resize-pdf": Ruler, "margins-pdf": SquareDashed, "crop-pdf": Crop, "grey-pdf": Contrast, "dark-pdf": Moon, "pdf-to-text": FileText,
  "pdf-to-markdown": NotebookPen, "pdf-to-word": FileType, "pdf-word-count": WholeWord, "search-pdfs": TextSearch, "pdf-links": Link2, "compare-pdfs": FileDiff,
  "pdf-bookmarks": Bookmark, "protect-pdf": Lock, "unlock-pdf": LockOpen, "pdf-info": Info, "remove-pdf-metadata": Eraser, "edit-pdf-details": Tag,
  "pdf-to-jpg": Image, "pdf-to-png": ImageDown, "jpg-to-pdf": ImagePlus, "scan-to-pdf": ScanLine, "extract-pdf-images": Images, "compress-pdf": FileArchive,
  "repair-pdf": Wrench, "flatten-pdf": Minimize2, "text-to-pdf": LetterText, "markdown-to-pdf": Heading, "csv-to-pdf": Table2, "paper-pdf": Grid3x3,
  "calendar-pdf": CalendarDays,
};
