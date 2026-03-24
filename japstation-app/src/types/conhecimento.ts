/** Categorias da base de conhecimento (Materiais) */
export type ConhecimentoCategoria = 'guia' | 'gravacao' | 'pdf' | 'link';

export interface ConhecimentoMaterial {
  id: string;
  categoria: ConhecimentoCategoria;
  titulo: string;
  resumo: string;
  url: string;
  atualizadoEm: string;
  tags: string[];
}
