import { IconCircleCheckFilled } from "@tabler/icons-react";
import StandaloneText from "./StandaloneText";
import type { GeneralCount } from "./widgetTypes";

type Props = {
  widget: GeneralCount;
  color: string;
  count: number;
  isComplete: boolean;
};

const CHECK_STYLE = {
  height: "1cap",
  width: "1cap",
  verticalAlign: "baseline",
} as const;

export default function StandaloneGeneralCount({
  widget,
  color,
  count,
  isComplete,
}: Props) {
  return (
    <StandaloneText
      widget={widget}
      color={color}
      text={
        !isComplete ? (
          count
        ) : widget.font === "ufo50" ? (
          <img
            src="/elf_check.png"
            alt="checkmark"
            style={{ ...CHECK_STYLE, imageRendering: "pixelated" }}
          />
        ) : (
          <IconCircleCheckFilled color="green" style={CHECK_STYLE} />
        )
      }
    />
  );
}
