// src/lib/radioFonts.ts
// Polices modernes disponibles pour personnaliser la page radio de chaque artiste.
export interface RadioFont {
  id: string;
  label: string;
  family: string;
  url: string;
}

export const RADIO_FONTS: RadioFont[] = [
  { id: '', label: 'Inter (défaut)', family: 'Inter', url: '' },
  { id: 'space-grotesk', label: 'Space Grotesk', family: 'Space Grotesk', url: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700;900&display=swap' },
  { id: 'poppins', label: 'Poppins', family: 'Poppins', url: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;900&display=swap' },
  { id: 'montserrat', label: 'Montserrat', family: 'Montserrat', url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap' },
  { id: 'sora', label: 'Sora', family: 'Sora', url: 'https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap' },
  { id: 'bebas-neue', label: 'Bebas Neue', family: 'Bebas Neue', url: 'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap' },
  { id: 'archivo-black', label: 'Archivo Black', family: 'Archivo Black', url: 'https://fonts.googleapis.com/css2?family=Archivo+Black&display=swap' },
];

export const getRadioFont = (id?: string | null): RadioFont =>
  RADIO_FONTS.find((f) => f.id === id) || RADIO_FONTS[0];
