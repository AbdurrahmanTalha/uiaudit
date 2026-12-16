export const READABLE_PAGE = '<main><h1>Title</h1><p style="color:#222">Readable text</p></main>';

export const LOW_CONTRAST_PAGE = '<main><h1>Title</h1><p style="color:#bbb;background:#fff">Light grey text</p></main>';

export const NAMED_BUTTON_PAGE = '<main><h1>Title</h1><button aria-label="Close">×</button></main>';

export const EMPTY_BUTTON_PAGE = '<main><h1>Title</h1><button style="width:40px;height:40px"></button></main>';

export const NAMED_LINK_PAGE = '<main><h1>Title</h1><a href="#cart">Cart</a></main>';

export const EMPTY_LINK_PAGE =
  '<main><h1>Title</h1><a href="#cart" style="display:inline-block;width:40px;height:40px"></a></main>';

export const TINY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export const IMAGE_WITH_ALT_PAGE = `<main><h1>Title</h1><img src="${TINY_IMAGE}" width="20" height="20" alt="Logo"></main>`;

export const IMAGE_WITHOUT_ALT_PAGE = `<main><h1>Title</h1><img id="logo" src="${TINY_IMAGE}" width="20" height="20"></main>`;

export const LABELLED_INPUT_PAGE =
  '<main><h1>Title</h1><label for="email">Email</label><input id="email" type="email"></main>';

export const UNLABELLED_INPUT_PAGE = '<main><h1>Title</h1><p>Email</p><input type="email"></main>';

export const INVALID_LIST_PAGE = '<main><h1>Title</h1><ul><div>Not a list item</div></ul></main>';

export const NO_LANDMARK_PAGE = '<h1>Title</h1><p>Outside any landmark</p>';
