/** Written pages. In a paragraph, [text](/address) becomes a link. */
export interface Section {
  title: string;
  text: string[];
  /** Shown under the text. The first cell of a row names it. */
  table?: { head: string[]; rows: string[][] };
}

export interface Written {
  /** One or two sentences under the title. */
  lead: string;
  sections: Section[];
}
