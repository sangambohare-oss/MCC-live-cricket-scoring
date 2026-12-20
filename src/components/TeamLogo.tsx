import { useState } from 'react';
import { Crown, Flame, Shield, Star, Swords, Trophy, Zap } from 'lucide-react';
import { CrestIcon, Team } from '../types/cricket';

interface TeamLogoProps {
  team: Pick<
    Team,
    'name' | 'shortName' | 'primaryColor' | 'secondaryColor' | 'logoType' | 'logoUrl' | 'crestIcon' | 'crestShape'
  >;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-7 h-7', icon: 14, text: 'text-[10px]' },
  sm: { box: 'w-9 h-9', icon: 16, text: 'text-xs' },
  md: { box: 'w-12 h-12', icon: 22, text: 'text-sm' },
  lg: { box: 'w-16 h-16', icon: 28, text: 'text-base' },
  xl: { box: 'w-20 h-20', icon: 34, text: 'text-lg' },
};

function renderCrestGlyph(icon: CrestIcon | undefined, size: number, color: string) {
  const props = { size, strokeWidth: 2, style: { color } };
  switch (icon) {
    case 'crown':
      return <Crown {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'swords':
      return <Swords {...props} />;
    default:
      return <Shield {...props} />;
  }
}

export function TeamLogo({ team, size = 'md', className = '' }: TeamLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const dims = SIZE_MAP[size];

  if (team.logoType === 'image' && team.logoUrl && !imgFailed) {
    return (
      <div
        className={`${dims.box} shrink-0 overflow-hidden rounded-xl border border-black/10 dark:border-white/10 bg-[#0F1714] ${className}`}
      >
        <img
          src={team.logoUrl}
          alt={`${team.name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const shapeClass =
    team.crestShape === 'circle'
      ? 'rounded-full'
      : team.crestShape === 'diamond'
        ? 'rounded-lg rotate-45 scale-[0.82]'
        : team.crestShape === 'hex'
          ? 'rounded-2xl'
          : 'rounded-xl';

  return (
    <div
      className={`${dims.box} shrink-0 flex items-center justify-center relative ${className}`}
      aria-label={`${team.name} crest`}
    >
      <div
        className={`w-full h-full flex items-center justify-center border border-white/20 shadow-sm ${shapeClass}`}
        style={{
          background: `linear-gradient(145deg, ${team.primaryColor}, #0D1512)`,
        }}
      >
        <div className={team.crestShape === 'diamond' ? '-rotate-45 flex items-center justify-center' : 'flex items-center justify-center'}>
          {team.crestIcon ? (
            renderCrestGlyph(team.crestIcon, dims.icon, team.secondaryColor || '#FDE047')
          ) : (
            <span
              className={`font-display font-bold tracking-wider ${dims.text}`}
              style={{ color: team.secondaryColor || '#FDE047' }}
            >
              {team.shortName.slice(0, 3)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
