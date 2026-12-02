/** Structured data for Google. Only public facts go in here (never costs, customers or orders). */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" is escaped so the data can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
