export type Report = { name: string; size: number; type: string };
export const reportLimit = 5;
export const maxReportMB = 10;
const types = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
export const acceptedReports = Object.keys(types)
  .map((ext) => '.' + ext)
  .join(',');
function extension(file: File) {
  return file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase();
}
export function reportError(files: File[]) {
  if (files.length > reportLimit) return 'Attach up to ' + reportLimit + ' files per record.';
  const seen = new Set<string>();
  for (const file of files) {
    if (!file.name.includes('.') || !Object.hasOwn(types, extension(file)))
      return 'Choose a PDF, JPG, PNG, WebP or DOCX file.';
    if (!file.size) return file.name + ' is empty. Choose another file.';
    if (file.size > maxReportMB * 1024 * 1024)
      return file.name + ' exceeds ' + maxReportMB + ' MB.';
    const key = file.name.toLowerCase();
    if (seen.has(key)) return 'A report named ' + file.name + ' is already attached.';
    seen.add(key);
  }
  return '';
}
export async function prepareReports(files: File[]) {
  const error = reportError(files);
  if (error) throw Error(error);
  return Promise.all(
    files.map(async (file) => {
      const ext = extension(file) as keyof typeof types;
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      const header = String.fromCharCode(...bytes);
      const valid = {
        pdf: header.startsWith('%PDF-'),
        png: header.startsWith('\x89PNG\r\n\x1a\n'),
        jpg: header.startsWith('\xff\xd8\xff'),
        jpeg: header.startsWith('\xff\xd8\xff'),
        webp: header.startsWith('RIFF') && header.endsWith('WEBP'),
        // A Word document is a ZIP containing a word/document.xml part.
        docx:
          header.startsWith('PK\x03\x04') &&
          ext === 'docx' &&
          (await file.slice(-65536).text()).includes('word/document.xml'),
      };
      if (!valid[ext])
        throw Error(
          file.name + ' does not match its file type. Remove it and choose a valid report.',
        );
      return new File([file], file.name, { type: types[ext] });
    }),
  );
}
export function reportSize(size: number) {
  return size < 1024 * 1024
    ? Math.ceil(size / 1024) + ' KB'
    : (size / (1024 * 1024)).toFixed(1) + ' MB';
}
