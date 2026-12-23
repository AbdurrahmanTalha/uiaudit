# @uiaudit/bench

A regression check for the built-in rules. It's a development tool, not published.

It generates small sites, plants known defects in them, lints them and compares the issues with what was planted. Run `pnpm bench` after changing a rule to see whether it still catches its defects and stays quiet on clean sites.

The results don't measure accuracy on real sites. The defects were written alongside the rules, they cover only some of the rules, and an issue counts as correct if its rule and page match, even if it points at the wrong element.
