import React from 'react';
import {
  Camera,
  CheckSquare,
  Compass,
  Film,
  Flame,
  FolderCog,
  Gamepad2,
  GraduationCap,
  MessageCircle,
  Music,
  Palette,
  Play,
  Puzzle,
  Scissors,
  Sparkles,
  Swords,
  Trophy,
  Tv,
  Wrench,
} from 'lucide-react';

interface AppIconProps {
  iconKey: string;
  iconBg: string;
  name: string;
  iconUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES = {
  sm: 'h-10 w-10 rounded-xl',
  md: 'h-14 w-14 rounded-2xl',
  lg: 'h-16 w-16 rounded-2xl',
  xl: 'h-24 w-24 rounded-3xl',
};

const GLYPH_SIZE = {
  sm: 'h-5 w-5',
  md: 'h-7 w-7',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12',
};

export const AppIcon: React.FC<AppIconProps> = ({
  iconKey,
  iconBg,
  name,
  iconUrl,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const boxClass = SIZE_CLASSES[size];
  const glyphClass = GLYPH_SIZE[size];

  React.useEffect(() => {
    setImgFailed(false);
  }, [iconUrl]);

  const renderGlyph = () => {
    switch (iconKey) {
      case 'instagram':
        return <Camera className={glyphClass} strokeWidth={2} />;
      case 'spotify':
        return <Music className={glyphClass} strokeWidth={2} />;
      case 'whatsapp':
        return <MessageCircle className={glyphClass} strokeWidth={2} />;
      case 'capcut':
        return <Scissors className={glyphClass} strokeWidth={2} />;
      case 'minecraft':
        return <Compass className={glyphClass} strokeWidth={2} />;
      case 'racing':
        return <Flame className={glyphClass} strokeWidth={2} />;
      case 'photography':
        return <Sparkles className={glyphClass} strokeWidth={2} />;
      case 'personalization':
        return <Palette className={glyphClass} strokeWidth={2} />;
      case 'video':
        return <Play className={glyphClass} strokeWidth={2} />;
      case 'productivity':
        return <CheckSquare className={glyphClass} strokeWidth={2} />;
      case 'education':
        return <GraduationCap className={glyphClass} strokeWidth={2} />;
      case 'tools':
        return <FolderCog className={glyphClass} strokeWidth={2} />;
      case 'entertainment':
        return <Tv className={glyphClass} strokeWidth={2} />;
      case 'action':
        return <Swords className={glyphClass} strokeWidth={2} />;
      case 'simulation':
        return <Wrench className={glyphClass} strokeWidth={2} />;
      case 'rpg':
        return <Gamepad2 className={glyphClass} strokeWidth={2} />;
      case 'puzzle':
        return <Puzzle className={glyphClass} strokeWidth={2} />;
      case 'strategy':
        return <Film className={glyphClass} strokeWidth={2} />;
      case 'sports':
        return <Trophy className={glyphClass} strokeWidth={2} />;
      default:
        return <Gamepad2 className={glyphClass} strokeWidth={2} />;
    }
  };

  if (iconUrl && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-slate-100 shadow-sm dark:bg-slate-800 ${boxClass}`}
      >
        <img
          src={iconUrl}
          alt={`${name} icon`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/10 dark:ring-white/15" />
      </div>
    );
  }

  return (
    <div
      aria-label={`${name} icon`}
      className={`relative flex shrink-0 items-center justify-center bg-gradient-to-br ${iconBg} text-white shadow-sm ${boxClass}`}
    >
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/20" />
      {renderGlyph()}
    </div>
  );
};
