import SquishSwitch from "./SquishSwitch.jsx";
import { setTheme, useTheme } from "../theme.js";

// Header switch: on means light mode. Track colours come from the theme tokens (teal in dark, orange in light).
export default function ThemeSwitch() {
  const theme = useTheme();
  return (
    <span className="oldleaf-theme-switch" title="Light mode">
      <SquishSwitch
        checked={theme === "light"}
        onChange={(on) => setTheme(on ? "light" : "dark")}
        ariaLabel="Light mode"
        trackColor="var(--ol-switch-track)"
        trackOnColor="var(--ol-switch-track-on)"
        thumbColor="var(--ol-switch-thumb)"
        thumbOnColor="var(--ol-switch-thumb)"
        width={52}
        height={28}
        radius={14}
      />
    </span>
  );
}
