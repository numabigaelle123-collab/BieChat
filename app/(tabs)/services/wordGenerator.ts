import {
    Document,
    Packer,
    Paragraph,
    TextRun,
} from "docx";

export async function createWordDocument(
  title: string,
  content: string
) {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: title,
                bold: true,
                size: 32,
              }),
            ],
          }),

          new Paragraph({
            children: [
              new TextRun({
                text: "",
              }),
            ],
          }),

          new Paragraph(content),
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}