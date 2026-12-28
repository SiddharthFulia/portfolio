// Comfortable tap targets below md for the dense studio panels: put it on a
// wrapper (or a Modal's className) and every control inside grows to 44px.
// Tiles and switches keep their shape.
export const TOUCH = [
  'max-md:[&_button:not([role=switch]):not(.ant-modal-close):not(.ant-pagination-item-link)]:!min-h-[44px]',
  'max-md:[&_button:not([role=switch]):not(.ant-modal-close):not(.ant-pagination-item-link)]:min-w-[44px]',
  'max-md:[&_:is(.ant-pagination-prev,.ant-pagination-next,.ant-pagination-item)]:!h-[44px]',
  'max-md:[&_:is(.ant-pagination-prev,.ant-pagination-next,.ant-pagination-item)]:!min-w-[44px]',
  'max-md:[&_:is(.ant-pagination-prev,.ant-pagination-next,.ant-pagination-item)]:!leading-[44px]',
  'max-md:[&_.ant-pagination-item-link]:!h-[44px]',
  'max-md:[&_.ant-select]:min-h-[44px]',
  'max-md:[&_.ant-input-affix-wrapper]:min-h-[44px]',
  'max-md:[&_input.ant-input]:min-h-[44px]',
  'max-md:[&_.ant-input-number]:min-h-[44px]',
  'max-md:[&_label:has(input[type=checkbox])]:min-h-[44px]',
].join(' ')
