import { School } from '@/types/attendance';

// Helper to create slug from name
const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
};

// Real schools from Goiana/PE
export const schools: School[] = [
  { id: 'sch-001', name: 'Escola Municipal Capela de São Sebastião', slug: '', district: 'Sede' },
  { id: 'sch-002', name: 'Escola Municipal Adélia Carneiro Pedrosa', slug: '', district: 'Sede' },
  { id: 'sch-003', name: 'Escola Municipal Prefeito Ângelo Jordão', slug: '', district: 'Sede' },
  { id: 'sch-004', name: 'Escola Municipal Heroínas de Tejucupapo', slug: '', district: 'Tejucupapo' },
  { id: 'sch-005', name: 'Escola Municipal Lourenço de Albuquerque Gadelha - Distrito', slug: '', district: 'Ponta de Pedras' },
  { id: 'sch-006', name: 'Escola Municipal Lourenço de Albuquerque Gadelha - Sede', slug: '', district: 'Sede' },
  { id: 'sch-007', name: 'Escola Municipal Edith Gadelha', slug: '', district: 'Sede' },
  { id: 'sch-008', name: 'Escola Municipal Manuel César de Albuquerque', slug: '', district: 'Tejucupapo' },
  { id: 'sch-009', name: 'Escola Municipal Presidente Costa e Silva', slug: '', district: 'Sede' },
  { id: 'sch-010', name: 'Escola Municipal Prof. Cynira Florianna dos Prazeres', slug: '', district: 'Sede' },
  { id: 'sch-011', name: 'Escola Municipal Prof. Belisana Pinto de Abreu de Araújo', slug: '', district: 'Sede' },
  { id: 'sch-012', name: 'Escola Municipal Nossa Senhora das Maravilhas', slug: '', district: 'Ponta de Pedras' },
  { id: 'sch-013', name: 'Escola Municipal Iracema Nogueira Rabelo', slug: '', district: 'Tejucupapo' },
  { id: 'sch-014', name: 'Escola Municipal Prof. Maria Emília Valença da Silveira', slug: '', district: 'Sede' },
  { id: 'sch-015', name: 'Escola Municipal Prof. Tarcila Coutinho Amaral', slug: '', district: 'Sede' },
  { id: 'sch-016', name: 'Escola Municipal Dr. Araújo Filho', slug: '', district: 'Sede' },
  { id: 'sch-017', name: 'Escola Municipal Dr. Ludovico Correia', slug: '', district: 'Sede' },
  { id: 'sch-018', name: 'Escola Municipal Major Manoel Gadelha', slug: '', district: 'Ponta de Pedras' },
  { id: 'sch-019', name: 'Escola Municipal Cônego Fernando Passos', slug: '', district: 'Sede' },
  { id: 'sch-020', name: 'Creche Pousada Infantil N. S. da Misericórdia', slug: '', district: 'Sede' },
  { id: 'sch-021', name: 'Creche Mun. Projeto Criança Feliz', slug: '', district: 'Sede' },
  { id: 'sch-022', name: 'Creche Mun. Prof. Etenile Urbano Pessoa', slug: '', district: 'Tejucupapo' },
  { id: 'sch-023', name: 'Creche Mun. Assoc. Mulheres Construtoras', slug: '', district: 'Ponta de Pedras' },
].map(s => ({ ...s, slug: slugify(s.name) }));

export const getSchoolBySlug = (slug: string): School | undefined => {
  return schools.find(s => s.slug === slug);
};

export const getSchoolById = (id: string): School | undefined => {
  return schools.find(s => s.id === id);
};
