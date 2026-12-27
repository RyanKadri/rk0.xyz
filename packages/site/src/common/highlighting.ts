import { SyntaxHighlightedBlock } from "../../../presenter-core/src/slides/components/code-block";

export const synJS = makeHighlighter();
export const synHTML = makeHighlighter();
export const synCSS = makeHighlighter();
export const synTS = makeHighlighter();
export const synJava = makeHighlighter();
export const synHCL = makeHighlighter();
export const synDocker = makeHighlighter();
export const synGherkin = makeHighlighter();

type Highlighter = (code: TemplateStringsArray) => SyntaxHighlightedBlock;

function makeHighlighter(): Highlighter {
  return () => ({
    html: "",
    language: "",
  });
}
