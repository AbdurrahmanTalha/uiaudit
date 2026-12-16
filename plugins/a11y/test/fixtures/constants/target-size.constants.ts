export const TARGET_CSS =
  '.tiny { width: 16px; height: 16px; padding: 0; border: 0; margin: 0; } .big { width: 32px; height: 32px; }';

export const LARGE_TARGETS_PAGE =
  '<main><h1>Title</h1><button class="big">A</button><button class="big">B</button></main>';

export const CROWDED_TARGETS_PAGE =
  '<main><h1>Title</h1><div style="display:flex"><button class="tiny">A</button><button class="tiny">B</button></div></main>';

export const SPACED_TARGETS_PAGE =
  '<main><h1>Title</h1><button class="tiny">A</button><div style="height:60px"></div><button class="tiny">B</button></main>';

export const INLINE_LINK_PAGE =
  '<main><h1>Title</h1><p style="font-size:12px">Read the <a href="#terms">terms</a> and <a href="#privacy">privacy</a> notes.</p></main>';

export const LABELLED_CHECKBOX_PAGE =
  '<main><h1>Title</h1><label><input type="checkbox"> Remember me</label><label><input type="checkbox"> Subscribe</label></main>';
