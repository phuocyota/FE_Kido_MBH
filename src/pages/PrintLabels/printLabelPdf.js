import { jsPDF } from 'jspdf'
import { LABEL_HEIGHT_MM, LABEL_WIDTH_MM } from './labelImage'

const PAGE = [70, 22]

// A PDF keeps the exact paper size and never gets the browser's own
// date, title, URL and page number that HTML printing adds.
export function buildLabelPdf(images, offset) {
  const pdf = new jsPDF({ unit: 'mm', format: PAGE, orientation: 'landscape' })
  images.forEach((image, index) => {
    if (index && index % 2 === 0) pdf.addPage(PAGE, 'landscape')
    // The alias embeds each distinct label once, however many copies are printed.
    pdf.addImage(image.src, 'PNG', (index % 2) * LABEL_WIDTH_MM + offset.x, offset.y, LABEL_WIDTH_MM, LABEL_HEIGHT_MM, image.id, 'FAST')
  })
  return pdf
}

export function printLabelPdf(images, offset) {
  const pdf = buildLabelPdf(images, offset)
  pdf.autoPrint()
  if (!window.open(pdf.output('bloburl'), '_blank'))
    throw new Error('Trình duyệt đang chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.')
}
