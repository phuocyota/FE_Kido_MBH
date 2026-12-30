import { jsPDF } from 'jspdf'
import { LABEL_HEIGHT_MM, LABEL_WIDTH_MM } from './labelImage'

// A PDF keeps the exact paper size and never gets the browser's own
// date, title, URL and page number that HTML printing adds.
function buildLabelPdf(images, { x, y, perRow }) {
  const page = [35 * perRow, 22]
  const pdf = new jsPDF({ unit: 'mm', format: page, orientation: 'landscape' })
  images.forEach((image, index) => {
    if (index && index % perRow === 0) pdf.addPage(page, 'landscape')
    // The alias embeds each distinct label once, however many copies are printed.
    pdf.addImage(image.src, 'PNG', (index % perRow) * LABEL_WIDTH_MM + x, y, LABEL_WIDTH_MM, LABEL_HEIGHT_MM, image.id, 'FAST')
  })
  return pdf
}

export function printLabelPdf(images, settings) {
  const pdf = buildLabelPdf(images, settings)
  pdf.autoPrint()
  if (!window.open(pdf.output('bloburl'), '_blank'))
    throw new Error('Trình duyệt đang chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.')
}
