// Phones: small controls grow to a full 44px tap target.

export const TAP = 'max-md:!min-h-[44px] max-md:!min-w-[44px]'

// For the wrapper of a <Slider>. The rail and the knob look the same;
// invisible ::before layers widen the area a finger can hit.
export const SLIDER_TAP = [
  'max-md:min-h-[44px] max-md:flex max-md:flex-col max-md:justify-center',
  "max-md:[&_.ant-slider]:before:content-[''] max-md:[&_.ant-slider]:before:absolute",
  'max-md:[&_.ant-slider]:before:inset-x-0 max-md:[&_.ant-slider]:before:-inset-y-4',
  'max-md:[&_.ant-slider-handle]:before:!-inset-[17px] max-md:[&_.ant-slider-handle]:before:!h-[44px] max-md:[&_.ant-slider-handle]:before:!w-[44px]',
].join(' ')
