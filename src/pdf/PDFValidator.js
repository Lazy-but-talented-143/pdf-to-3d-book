/**
 * PDF Validator and Error Inspector
 */
export class PDFValidator {
  /**
   * Validate uploaded File object before sending to PDF.js
   */
  static validateFile(file) {
    if (!file) {
      return { valid: false, error: 'No file provided.' };
    }

    const name = file.name || '';
    const isPDFName = name.toLowerCase().endsWith('.pdf');
    const isPDFMime = file.type === 'application/pdf';

    if (!isPDFName && !isPDFMime) {
      return {
        valid: false,
        error: `"${name}" is not a PDF file. Please select a .pdf document.`
      };
    }

    if (file.size === 0) {
      return {
        valid: false,
        error: 'The selected PDF file is completely empty (0 bytes).'
      };
    }

    return { valid: true };
  }

  /**
   * Check raw buffer header for PDF magic bytes "%PDF-"
   */
  static validateHeader(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 5) {
      return { valid: false, error: 'File is too small to be a valid PDF.' };
    }

    const header = new Uint8Array(arrayBuffer.slice(0, 5));
    // % P D F -
    const magic = [0x25, 0x50, 0x44, 0x46, 0x2d];
    const isPDF = magic.every((byte, i) => byte === header[i]);

    if (!isPDF) {
      return {
        valid: false,
        error: 'File does not contain a valid PDF signature (%PDF-).'
      };
    }

    return { valid: true };
  }

  /**
   * Classify PDF.js error into user-friendly message
   */
  static parsePDFError(error) {
    if (!error) return 'An unexpected error occurred reading the PDF.';
    const name = error.name || '';
    const message = error.message || '';

    if (name === 'PasswordException' || message.includes('password')) {
      return {
        isPassword: true,
        needPassword: error.code === 1, // 1 = need password, 2 = incorrect password
        message: error.code === 2 ? 'Incorrect password. Please try again.' : 'This PDF is password protected.'
      };
    }

    if (name === 'InvalidPDFException' || message.includes('Invalid PDF')) {
      return { isPassword: false, message: 'Corrupted or unreadable PDF document.' };
    }

    if (name === 'MissingPDFException') {
      return { isPassword: false, message: 'PDF document could not be found.' };
    }

    return { isPassword: false, message: message || 'Failed to parse PDF document.' };
  }
}

