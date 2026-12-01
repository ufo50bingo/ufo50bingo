import { Button, Checkbox, Stack, Text } from "@mantine/core";
import { useState } from "react";

type Props = {
  showCasterWarning: boolean;
  onEnd: () => Promise<unknown>;
};

export default function EndMatchConfirmation({
  showCasterWarning,
  onEnd,
}: Props) {
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  return (
    <Stack>
      <Text>
        Are you sure you want to end the match?
        {showCasterWarning && (
          <>
            {" "}
            Your match has casters, and{" "}
            <strong>casters should usually end the match.</strong>
          </>
        )}
        <br />
        <br />
        <strong>This cannot be undone!</strong> If you aren't sure, pause the
        game and discuss.
      </Text>
      <Checkbox
        label="I understand that this is final"
        checked={isConfirmed}
        onChange={(e) => setIsConfirmed(e.target.checked)}
      />
      <Button
        disabled={!isConfirmed}
        loading={isEnding}
        color="red"
        onClick={async () => {
          setIsEnding(true);
          try {
            await onEnd();
          } finally {
            setIsEnding(false);
          }
        }}
      >
        End match
      </Button>
    </Stack>
  );
}
