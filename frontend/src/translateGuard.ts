// Translation extensions (TransOver, Google Translate) move a page's words into their own elements.
// React then removes or inserts beside a moved node, the browser throws and the whole page breaks.
// This guard lets those two calls cope with a moved node.
export function guardAgainstTranslation() {
  const own: {
    removeChild: (this: Node, child: Node) => Node;
    insertBefore: (this: Node, node: Node, before: Node | null) => Node;
  } = Node.prototype;
  const { removeChild, insertBefore } = own;

  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode === this) removeChild.call(this, child);
    // Moved into an extension's element inside this parent: remove it there, or the old words stay.
    else if (child.parentNode && this.contains(child)) removeChild.call(child.parentNode, child);
    return child;
  };

  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
    insertBefore.call(this, node, before && before.parentNode !== this ? null : before);
    return node;
  };
}
