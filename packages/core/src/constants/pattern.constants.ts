export const SELECTOR_TOKEN_PATTERN = /^([a-zA-Z][\w-]*|\*)?((?:#[\w-]+|\.[\w-]+|\[[^\]]+\])*)$/;
export const SELECTOR_COMBINATOR_PATTERN = /[\s>+~,:]/;
export const SELECTOR_PART_PATTERN = /#([\w-]+)|\.([\w-]+)|\[([^\]=]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g;
export const HTML_EXTENSION_PATTERN = /\.html?$/i;
export const URL_SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:\/\//i;
export const VISITOR_KEY_PATTERN = /^(node|text|page|flow)((?:\[[^\]]+\])*)$/;
export const VISITOR_FILTER_PATTERN = /\[([\w-]+)(?:=([^\]]*))?\]/g;
