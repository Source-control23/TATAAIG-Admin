import { NavLink, useLocation } from "react-router-dom";
import Drawer from "@mui/material/Drawer";
import Toolbar from "@mui/material/Toolbar";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import RouteOutlinedIcon from "@mui/icons-material/RouteOutlined";

export const DRAWER_WIDTH = 256;

// Add/rename items here as you port more pages. Each `to` matches a route.
const NAV_SECTIONS = [
  {
    heading: "Main",
    items: [
      { label: "Dashboard", to: "/", icon: <DashboardOutlinedIcon /> },
      { label: "Users", to: "/users", icon: <PeopleAltOutlinedIcon /> },
      { label: "Journeys", to: "/journeys", icon: <RouteOutlinedIcon /> },
    ],
  },
  // {
  //   heading: "Reports",
  //   items: [
  //     { label: "Violations", to: "/violations", icon: <WarningAmberOutlinedIcon /> },
  //     { label: "Reports", to: "/reports", icon: <DescriptionOutlinedIcon /> },
  //     { label: "Licence Expiry", to: "/licence-expiry", icon: <BadgeOutlinedIcon /> },
  //   ],
  // },
];

function DrawerContent() {
  const location = useLocation();

  return (
    <Box sx={{ overflow: "auto" }}>
      <Toolbar sx={{ gap: 1.5 }}>
        {/* Swap this for your <img src="/Image/Logotata.png" /> */}
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: "8px",
            bgcolor: "primary.main",
            color: "#fff",
            display: "grid",
            placeItems: "center",
            fontWeight: 700,
          }}
        >
          T
        </Box>
        <Typography variant="h6" noWrap sx={{ fontWeight: 700 }}>
          Admin
        </Typography>
      </Toolbar>

      {NAV_SECTIONS.map((section) => (
        <List
          key={section.heading}
          subheader={
            <ListSubheader
              disableSticky
              sx={{ bgcolor: "transparent", fontWeight: 600, color: "text.secondary" }}
            >
              {section.heading}
            </ListSubheader>
          }
        >
          {section.items.map((item) => {
            const selected =
              item.to === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.to);
            return (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                selected={selected}
                sx={{
                  mx: 1,
                  borderRadius: 999,
                  "&.Mui-selected": {
                    bgcolor: "rgba(26,115,232,0.12)",
                    color: "primary.main",
                    "& .MuiListItemIcon-root": { color: "primary.main" },
                    "&:hover": { bgcolor: "rgba(26,115,232,0.18)" },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} slotProps={{ primary: { fontWeight: 600 } } } />
              </ListItemButton>
            );
          })}
        </List>
      ))}
    </Box>
  );
}

export default function Sidebar({ mobileOpen, onClose }) {
  return (
    <Box
      component="nav"
      sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}
    >
      {/* Mobile: slides in/out */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": { width: DRAWER_WIDTH },
        }}
      >
        <DrawerContent />
      </Drawer>

      {/* Desktop: always visible */}
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", md: "block" },
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            borderRight: "1px solid #e8eaed",
          },
        }}
      >
        <DrawerContent />
      </Drawer>
    </Box>
  );
}
