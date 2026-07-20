type ScoreProps = {
  won: number;
  lost: number;
  tie: number;
};

function Score({ won, lost, tie }: ScoreProps) {
  return (
    <div className="score">
      Score:
      <ul>
        <li>{`Won: ${won}`}</li>
        <li>{`Lost: ${lost}`}</li>
        <li>{`Tie: ${tie}`}</li>
      </ul>
    </div>
  );
}

export default Score;
