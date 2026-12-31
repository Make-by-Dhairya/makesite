import { MakeLogo } from './MakeLogo';
export const Logo = ({ className = 'h-9 w-9', showText = true }: { className?: string; showText?: boolean }) => (
  <MakeLogo product="Site" showText={showText} className={className} spark={false}
    glyph={<g stroke="#fff" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="112" y="138" width="288" height="236" rx="32"/><path d="M112 204h288M220 258l-42 34 42 34M292 258l42 34-42 34"/></g>} />
);
