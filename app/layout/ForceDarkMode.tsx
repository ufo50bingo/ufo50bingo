"use client";

import { MantineProvider } from "@mantine/core";
import type { ReactNode } from "react";
import { theme } from "../../theme";

export default function ForceDarkMode({ children }: { children: ReactNode }) {
  return (
    <div
      className="force-dark-mode"
      data-mantine-color-scheme="dark"
      style={{ display: "contents", color: "var(--mantine-color-text)" }}
    >
      <MantineProvider
        theme={theme}
        forceColorScheme="dark"
        cssVariablesSelector=".force-dark-mode"
        getRootElement={() => undefined}
        withGlobalClasses={false}
      >
        {children}
      </MantineProvider>
    </div>
  );
}
