import ts from 'typescript';
import { BLOCK_STATEMENT_KINDS } from './constants/index';

const isDeclaration = (statement: ts.Statement): boolean =>
  ts.isVariableStatement(statement) || ts.isFunctionDeclaration(statement);

const isExit = (statement: ts.Statement): boolean => ts.isReturnStatement(statement) || ts.isThrowStatement(statement);

const needsGap = (previous: ts.Statement, next: ts.Statement, isMultiline: (node: ts.Node) => boolean): boolean =>
  isExit(next) ||
  BLOCK_STATEMENT_KINDS.has(previous.kind) ||
  BLOCK_STATEMENT_KINDS.has(next.kind) ||
  isMultiline(previous) ||
  isMultiline(next) ||
  isDeclaration(previous) !== isDeclaration(next);

export const findMissingGaps = (fileName: string, text: string): number[] => {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const lineOf = (position: number): number => source.getLineAndCharacterOfPosition(position).line;
  const isMultiline = (node: ts.Node): boolean => lineOf(node.getStart(source)) !== lineOf(node.getEnd());
  const offsets: number[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isBlock(node)) {
      node.statements.forEach((next, index) => {
        const previous = node.statements[index - 1];

        if (!previous) {
          return;
        }

        const start = next.getStart(source);

        if (lineOf(start) - lineOf(previous.getEnd()) === 1 && needsGap(previous, next, isMultiline)) {
          offsets.push(source.getPositionOfLineAndCharacter(lineOf(start), 0));
        }
      });
    }

    ts.forEachChild(node, visit);
  };

  visit(source);

  return offsets;
};

export const insertGaps = (text: string, offsets: number[]): string =>
  [...offsets]
    .sort((a, b) => b - a)
    .reduce((result, offset) => `${result.slice(0, offset)}\n${result.slice(offset)}`, text);
