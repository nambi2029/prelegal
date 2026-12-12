import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import { buildCoverPage, COVER_PAGE_TEXT, type NdaFormData } from "@/lib/nda";
import type { Segment, StandardTerms } from "@/lib/standardTerms";

// Built-in PDF fonts keep the bundle small and text selectable.
const SERIF = "Times-Roman";
const SERIF_BOLD = "Times-Bold";
const RULE = "#C5CED8";
const MUTED = "#5A6878";

// Legal text reads better without automatic hyphenation (which also breaks
// words next to curly quotes awkwardly).
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    paddingVertical: 54,
    paddingHorizontal: 66,
    fontFamily: SERIF,
    fontSize: 10,
    lineHeight: 1.4,
    color: "#1C2A3A",
  },
  title: { fontFamily: SERIF_BOLD, fontSize: 17, textAlign: "center", marginBottom: 12 },
  paragraph: { marginBottom: 8 },
  bold: { fontFamily: SERIF_BOLD },
  muted: { color: MUTED, fontSize: 9 },
  link: { color: "#1D4F91" },
  sections: { borderTopWidth: 1, borderColor: RULE, marginTop: 6, marginBottom: 12 },
  section: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: RULE,
    paddingVertical: 4,
  },
  sectionHeading: { width: 150, paddingRight: 12 },
  sectionValue: { flex: 1 },
  table: { marginTop: 8, marginBottom: 12 },
  row: { flexDirection: "row", borderTopWidth: 1, borderColor: RULE },
  rowLabel: { width: "28%", paddingVertical: 4, paddingRight: 8 },
  cell: { width: "36%", paddingVertical: 4, paddingHorizontal: 8 },
  signingCell: { width: "36%", height: 30 },
  clause: { marginBottom: 7 },
});

interface NdaPdfDocumentProps {
  data: NdaFormData;
  standardTerms: StandardTerms;
}

/** The completed agreement as a PDF. Mirrors `NdaPreview`. */
export function NdaPdfDocument({ data, standardTerms }: NdaPdfDocumentProps) {
  const coverPage = buildCoverPage(data);

  return (
    <Document
      title={COVER_PAGE_TEXT.title}
      subject="Common Paper Mutual NDA (Version 1.0)"
      creator="Prelegal"
    >
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{COVER_PAGE_TEXT.title}</Text>
        <Text style={styles.paragraph}>
          <Segments segments={COVER_PAGE_TEXT.intro} />
        </Text>

        <View style={styles.sections}>
          {coverPage.sections.map((section) => (
            <View key={section.heading} style={styles.section}>
              <View style={styles.sectionHeading}>
                <Text style={styles.bold}>{section.heading}</Text>
                {section.label && <Text style={styles.muted}>{section.label}</Text>}
              </View>
              <Text style={styles.sectionValue}>{section.value.text}</Text>
            </View>
          ))}
        </View>

        <View wrap={false}>
          <Text style={styles.paragraph}>{COVER_PAGE_TEXT.signingStatement}</Text>
          <View style={styles.table}>
            <View style={[styles.row, { borderTopWidth: 0 }]}>
              <Text style={styles.rowLabel} />
              {COVER_PAGE_TEXT.partyColumns.map((party) => (
                <Text key={party} style={[styles.cell, styles.bold]}>
                  {party}
                </Text>
              ))}
            </View>
            {coverPage.parties.map((row) => (
              <View key={row.label} style={styles.row}>
                <View style={styles.rowLabel}>
                  <Text>{row.label}</Text>
                  {row.hint && <Text style={styles.muted}>{row.hint}</Text>}
                </View>
                {row.values ? (
                  row.values.map((value, index) => (
                    <Text key={index} style={styles.cell}>
                      {value.text}
                    </Text>
                  ))
                ) : (
                  <>
                    <View style={styles.signingCell} />
                    <View style={styles.signingCell} />
                  </>
                )}
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.muted}>
          <Segments segments={COVER_PAGE_TEXT.footer} />
        </Text>
      </Page>

      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{standardTerms.title}</Text>
        {standardTerms.clauses.map((clause) => (
          <Text key={clause.number} style={styles.clause}>
            {clause.number}. <Text style={styles.bold}>{clause.title}</Text>.{" "}
            <Segments segments={clause.body} />
          </Text>
        ))}
        <Text style={[styles.muted, { marginTop: 8 }]}>
          <Segments segments={standardTerms.footer} />
        </Text>
      </Page>
    </Document>
  );
}

function Segments({ segments }: { segments: Segment[] }) {
  return segments.map((segment, index) => {
    switch (segment.type) {
      case "bold":
        return (
          <Text key={index} style={styles.bold}>
            {segment.text}
          </Text>
        );
      case "link":
        return (
          <Link key={index} src={segment.href} style={styles.link}>
            {segment.text}
          </Link>
        );
      default:
        // Cover page terms read as plain defined terms in the final document.
        return <Text key={index}>{segment.text}</Text>;
    }
  });
}
