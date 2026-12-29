/** Where the words of an element stand in the window: a box per piece of text. Decoration is left out. */
export function wordBoxes(root) {
  const boxes = [], range = document.createRange();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.data.trim() || node.parentElement.closest('[aria-hidden]:not(h1 *, h2 *)')) continue;
    range.selectNodeContents(node);
    boxes.push(range.getBoundingClientRect());
  }
  return boxes;
}
