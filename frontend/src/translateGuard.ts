// Translation extensions (TransOver, Google Translate) move a page's words into their own elements.
// React does not know, and later removes or inserts beside a node that has a new parent; the
// browser then throws and the whole page shows "Something went wrong on this page". With this
// guard a node moved inside the same parent is removed from where it now is, any other moved
// node is left alone, and an insert beside a moved node becomes an append, so the page keeps
// working. Elsewhere nothing changes.
export function guardAgainstTranslation() {
  const { removeChild, insertBefore } = Node.prototype;

  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode === this) return removeChild.call(this, child) as T;
    // Moved into an extension's element inside this parent: remove it there, or the old words stay.
    if (child.parentNode && this.contains(child)) removeChild.call(child.parentNode, child);
    return child;
  };

  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
    if (before && before.parentNode !== this) return insertBefore.call(this, node, null) as T;
    return insertBefore.call(this, node, before) as T;
  };
}
