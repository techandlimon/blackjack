type CardProps = {
  suit: 'heart' | 'diamond' | 'club' | 'spade';
  face: string;
};

const suitIconMap: Record<CardProps['suit'], string> = {
  heart: '❤',
  club: '♣',
  diamond: '◆',
  spade: '♠',
};

function Card({ suit, face }: CardProps) {
  return (
    <div className={`card ${suit}`}>
      <span>{face}</span>
      <span>{suitIconMap[suit]}</span>
    </div>
  );
}

export default Card;
