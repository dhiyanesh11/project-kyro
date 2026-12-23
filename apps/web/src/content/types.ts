/** Written pages. In a paragraph, [text](/address) becomes a link. */
export interface Section {
  title: string;
  text: string[];
}

export interface Written {
  /** One or two sentences under the title. */
  lead: string;
  sections: Section[];
}
