import { ListItemButton, ListItemIcon, ListItemText } from "@mui/material";
import { Link, type RegisteredRouter, useRouterState } from "@tanstack/react-router";

export interface SidebarItem {
  label: string;
  to: keyof RegisteredRouter["routesByPath"];
  /** UnoCSS icon class, for example `i-material-symbols-home-outline`. */
  icon: string;
}

const items: SidebarItem[] = [
  {
    label: "Home",
    to: "/",
    icon: "i-material-symbols-home-outline",
  },
  {
    label: "通貨市場當沖",
    to: "/currency-market",
    icon: "i-material-symbols-currency-bitcoin-outline",
  },
  {
    label: "聯盟城堡",
    to: "/castles",
    icon: "i-material-symbols-fort",
  },
];

export function Sidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-gray-800 bg-gray-900 text-gray-100">
      <div className="flex h-16 items-center px-6 text-sm font-bold tracking-wide">POE UTILITIES</div>

      <nav className="flex flex-col gap-1 px-3 pt-1" aria-label="主要導覽">
        {items.map((item) => {
          const selected = pathname === item.to;

          return (
            <ListItemButton
              key={item.to}
              component={Link}
              to={item.to}
              selected={selected}
              aria-current={selected ? "page" : undefined}
              sx={{
                minHeight: 48,
                px: 1.5,
                borderRadius: "0.5rem",
                color: selected ? "#fff" : "#d1d5db",
                "&:hover": { bgcolor: "#1f2937", color: "#fff" },
                "&.Mui-selected": { bgcolor: "#374151" },
                "&.Mui-selected:hover": { bgcolor: "#374151" },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
                <span className={`${item.icon} h-6 w-6`} aria-hidden="true" />
              </ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </nav>
    </aside>
  );
}
