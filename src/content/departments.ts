import type { GlyphKey } from '../world/glyphs'

// The six departments and their services, exactly as the club lists them (houseofideas.club, "our Departements").
// `glyph` picks the point formation each one cuts to; `accent` tints it and the department's name.

export type Department = { id: string; name: string; short: string; glyph: GlyphKey; accent: string; services: string[] }

export const DEPARTMENTS: Department[] = [
  { id: 'human-resources', name: 'Human Resources', short: 'HR', glyph: 'hr', accent: '#FFD524', services: ['Planning', 'Recruitment', 'Rapport', 'Evaluation'] },
  { id: 'information-technologies', name: 'Information Technologies', short: 'IT', glyph: 'it', accent: '#B58CFF', services: ['Development', 'Database', 'Research and creation'] },
  {
    id: 'external-relations',
    name: 'External Relations',
    short: 'ER',
    glyph: 'er',
    accent: '#FFB347',
    services: ['Sponsorship and partnership', 'Career development and opportunities', 'Company visits and explorations'],
  },
  { id: 'internal-activities', name: 'Internal Activities', short: 'IA', glyph: 'ia', accent: '#FF7AB6', services: ['Edufan', 'Organize art', 'Trail and joy'] },
  { id: 'secretariat', name: 'Secretariat', short: 'SEC', glyph: 'sec', accent: '#E4D8FF', services: ['PV', 'Research & development', 'Demands'] },
  { id: 'marketing', name: 'Marketing', short: 'MKT', glyph: 'mkt', accent: '#FF8A5B', services: ['Production', 'Designers', 'Research and development', 'Social media managers'] },
]
