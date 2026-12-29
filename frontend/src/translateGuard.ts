// Translation extensions (TransOver, Google Translate) move a page's words into their own elements.
// React does not know, and later removes or inserts beside a node that has a new parent; the
// browser then throws and the whole page shows "Something went wrong on this page". With this
// guard a node moved inside the same parent is removed from where it now is, any other moved
// node is left alone, and an insert beside a moved node becomes an append, so the page keeps
// working. Elsewhere nothing changes.
export function guardAgainstTranslation() {
  // The browser's own methods, typed to show that they are only ever called on a node.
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
