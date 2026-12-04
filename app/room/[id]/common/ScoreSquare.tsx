import classes from "./ScoreSquare.module.css";
import { Font } from "@/app/font/useFont";
import getFontClassname from "@/app/font/getFontClassname";
import { BingosyncColor, getColorGradient } from "@/app/color";

type Props = {
  color: BingosyncColor;
  score: number;
  hasTiebreaker: boolean;
  isDouble: boolean;
  font: Font;
};

export default function ScoreSquare({
  color,
  score,
  hasTiebreaker,
  isDouble,
  font,
}: Props) {
  return (
    <div
      className={`${classes.score} ${isDouble ? classes.double : classes.normal}`}
      style={{ backgroundImage: getColorGradient(color) }}
    >
      <span className={getFontClassname(font, !isDouble)}>
        {hasTiebreaker ? (
          <span className={classes.tiebreak}>{score}</span>
        ) : (
          score
        )}
      </span>
    </div>
  );
}
