import retextEnglish from 'retext-english';
import retextEquality from 'retext-equality';
import { syllable } from 'syllable';
import { type Processor, unified } from 'unified';
import type { IEqualityFinding, IRawTextStats, ISyntaxNode, IVFileMessageLike } from '../types/index';

function silentCompiler(this: Processor): void {
  Object.assign(this, { compiler: () => '' });
}

const englishParser = unified().use(retextEnglish);

const childrenOf = (node: ISyntaxNode): ISyntaxNode[] => node.children ?? [];

const textOf = (node: ISyntaxNode): string => node.value ?? childrenOf(node).map(textOf).join('');

const collect = (node: ISyntaxNode, type: string): ISyntaxNode[] =>
  node.type === type ? [node] : childrenOf(node).flatMap((child) => collect(child, type));

export const measureText = (text: string): IRawTextStats => {
  const tree = englishParser.parse(text) as unknown as ISyntaxNode;

  const words = collect(tree, 'WordNode')
    .map(textOf)
    .filter((word) => /\p{L}/u.test(word));

  return {
    words: words.length,
    sentences: Math.max(1, collect(tree, 'SentenceNode').length),
    syllables: words.reduce((total, word) => total + Math.max(1, syllable(word)), 0),
  };
};

const offsetOf = (message: IVFileMessageLike): number => message.place?.start?.offset ?? message.place?.offset ?? 0;

const toFinding = (message: IVFileMessageLike): IEqualityFinding | null =>
  message.actual
    ? { actual: message.actual, expected: message.expected ?? [], reason: message.reason, offset: offsetOf(message) }
    : null;

const overlaps = (left: IEqualityFinding, right: IEqualityFinding): boolean =>
  left.offset < right.offset + right.actual.length && right.offset < left.offset + left.actual.length;

const withoutOverlaps = (findings: IEqualityFinding[]): IEqualityFinding[] =>
  findings
    .sort((a, b) => a.offset - b.offset || b.actual.length - a.actual.length)
    .filter((finding, index, all) => !all.slice(0, index).some((earlier) => overlaps(earlier, finding)));

export const findEqualityIssues = async (
  text: string,
  ignore: string[],
  binary: boolean,
): Promise<IEqualityFinding[]> => {
  const processor = unified().use(retextEnglish).use(retextEquality, { ignore, binary }).use(silentCompiler);
  const file = await processor.process(text);

  const findings = (file.messages as unknown as IVFileMessageLike[])
    .map(toFinding)
    .filter((finding): finding is IEqualityFinding => finding !== null);

  return withoutOverlaps(findings);
};
