import type { INodeStyles } from '@uiaudit/core';

export const BASE_CSS = `
  body { margin: 0; font-family: Inter, sans-serif; font-size: 16px; color: #111111; }
  h1, h2, h3, p, ul, li { margin: 0; padding: 0; }
  ul { list-style: none; }
  button { font: inherit; border: 0; }
`;

export const DEFAULT_STYLES: INodeStyles = {
  color: 'rgb(0, 0, 0)',
  background: 'rgba(0, 0, 0, 0)',
  borderColor: 'rgb(0, 0, 0)',
  borderRadius: '0px',
  borderWidth: 0,
  fontFamily: 'Inter, sans-serif',
  fontSize: 16,
  fontWeight: 400,
  lineHeight: 24,
  padding: [0, 0, 0, 0],
  margin: [0, 0, 0, 0],
  gap: 0,
  boxShadow: 'none',
  outline: 'none',
  textDecoration: 'none',
  opacity: 1,
  cursor: 'auto',
  display: 'block',
  position: 'static',
};
