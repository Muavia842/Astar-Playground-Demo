// ═══════════════════════ MIN-HEAP for A* open set ═══════════════════════════
// Ties broken by lower h, which biases the search toward the goal.

export class MinHeap {
  constructor() { this.d = []; }
  size() { return this.d.length; }
  push(x) { this.d.push(x); this.up(this.d.length - 1); }
  pop() {
    if (!this.d.length) return null;
    const top = this.d[0];
    const last = this.d.pop();
    if (this.d.length) { this.d[0] = last; this.down(0); }
    return top;
  }
  less(a, b) { return a.f !== b.f ? a.f < b.f : a.h < b.h; }
  up(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.less(this.d[i], this.d[p])) {
        [this.d[i], this.d[p]] = [this.d[p], this.d[i]];
        i = p;
      } else break;
    }
  }
  down(i) {
    const n = this.d.length;
    for (;;) {
      const l = i * 2 + 1, r = i * 2 + 2;
      let b = i;
      if (l < n && this.less(this.d[l], this.d[b])) b = l;
      if (r < n && this.less(this.d[r], this.d[b])) b = r;
      if (b === i) break;
      [this.d[i], this.d[b]] = [this.d[b], this.d[i]];
      i = b;
    }
  }
}
