/**
 * Utilitário para extrair texto de arquivos PDF usando pdf.js
 */
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
// Caminho relativo para o Vite resolver o worker (alias com ?url não funciona)
import workerSrc from '../../node_modules/pdfjs-dist/build/pdf.worker.min.mjs?url';

// Configurar o worker do pdf.js usando import resolvido pelo Vite (funciona em dev e deploy)
GlobalWorkerOptions.workerSrc = workerSrc;

export interface PDFTextExtractionResult {
  text: string;
  pageCount: number;
  success: boolean;
  error?: string;
}

/**
 * Extrai todo o texto de um arquivo PDF
 * @param file Arquivo PDF a ser processado
 * @returns Objeto com o texto extraído e metadados
 */
export async function extractTextFromPDF(file: File): Promise<PDFTextExtractionResult> {
  try {
    // Converter o arquivo para ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Carregar o documento PDF
    const loadingTask = getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    
    let fullText = '';
    const numPages = pdf.numPages;
    
    // Extrair texto de cada página
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      // Concatenar todos os itens de texto da página
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      
      fullText += pageText + '\n';
    }
    
    return {
      text: fullText.trim(),
      pageCount: numPages,
      success: true
    };
  } catch (error) {
    console.error('Erro ao extrair texto do PDF:', error);
    return {
      text: '',
      pageCount: 0,
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao processar PDF'
    };
  }
}

/**
 * Extrai texto de um arquivo PDF a partir de uma URL
 * @param url URL do arquivo PDF
 * @returns Objeto com o texto extraído e metadados
 */
export async function extractTextFromPDFUrl(url: string): Promise<PDFTextExtractionResult> {
  try {
    const loadingTask = getDocument({ url });
    const pdf = await loadingTask.promise;
    
    let fullText = '';
    const numPages = pdf.numPages;
    
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      
      fullText += pageText + '\n';
    }
    
    return {
      text: fullText.trim(),
      pageCount: numPages,
      success: true
    };
  } catch (error) {
    console.error('Erro ao extrair texto do PDF:', error);
    return {
      text: '',
      pageCount: 0,
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao processar PDF'
    };
  }
}
