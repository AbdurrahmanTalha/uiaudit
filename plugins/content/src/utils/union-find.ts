export class UnionFind {
  private readonly parents = new Map<string, string>();

  add(item: string): void {
    if (!this.parents.has(item)) {
      this.parents.set(item, item);
    }
  }

  find(item: string): string {
    this.add(item);

    const parent = this.parents.get(item) ?? item;

    if (parent === item) {
      return item;
    }

    const root = this.find(parent);

    this.parents.set(item, root);

    return root;
  }

  union(left: string, right: string): void {
    const leftRoot = this.find(left);
    const rightRoot = this.find(right);

    if (leftRoot !== rightRoot) {
      this.parents.set(rightRoot, leftRoot);
    }
  }

  members(item: string): string[] {
    const root = this.find(item);

    return [...this.parents.keys()].filter((candidate) => this.find(candidate) === root);
  }

  groups(): string[][] {
    const byRoot = new Map<string, string[]>();

    for (const item of this.parents.keys()) {
      const root = this.find(item);

      byRoot.set(root, [...(byRoot.get(root) ?? []), item]);
    }

    return [...byRoot.values()];
  }
}
