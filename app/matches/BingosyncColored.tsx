import { CSSProperties, ReactNode } from "react";
import { BingosyncColor, BLANK_WHITE, getColorHex } from "../color";
import classes from "./BingosyncColored.module.css";

type Props = {
  color: BingosyncColor | null;
  children: ReactNode;
};

export default function BingosyncColored({ color, children }: Props) {
  if (color == null) {
    return <span style={{ color: BLANK_WHITE }}>{children}</span>;
  }
  return (
    <span
      className={classes.chip}
      style={{ "--color": getColorHex(color) } as CSSProperties}
    >
      {children}
    </span>
  );
}
