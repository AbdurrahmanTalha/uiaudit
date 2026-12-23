import { GENERATED_NOTICE } from './constants/index';

export const renderFrontmatter = (title: string, description: string): string[] => [
  '---',
  `# ${GENERATED_NOTICE}`,
  `title: ${JSON.stringify(title)}`,
  `description: ${JSON.stringify(description)}`,
  '---',
  '',
];
