// Comfortable tap targets below md for the dense studio panels: put it on a
// wrapper (or a Modal's className) and every control inside grows to 44px.
// Tiles and switches keep their shape.
export const TOUCH = [
  'max-md:[&_button:not([role=switch]):not(.ant-modal-close):not(.vs-beside)]:!min-h-[44px]',
  'max-md:[&_button:not([role=switch]):not(.ant-modal-close)]:min-w-[44px]',
  'max-md:[&_.ant-select]:min-h-[44px]',
  'max-md:[&_.ant-input-affix-wrapper]:min-h-[44px]',
  'max-md:[&_input.ant-input]:min-h-[44px]',
  'max-md:[&_.ant-input-number]:min-h-[44px]',
  'max-md:[&_label:has(input[type=checkbox])]:min-h-[44px]',
].join(' ')
