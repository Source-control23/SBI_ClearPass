import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import sbiLogo from '../../assets/sbilogo.png';
import { isAdmin } from '../utils/authUtils';

import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  GppBad as QuarantineIcon,
  Monitor as MonitorIcon,
  Storage as StorageIcon,
  Person as PersonIcon,
  Hub as HubIcon,
  AccountTree as BranchIcon,
  FileDownload as ExportIcon,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import './Sidebar.css';

export default function Sidebar({ isOpen, onClose }) {

  const navigate = useNavigate();
  const location = useLocation();

  const allMenuItems = [
    { id: 'Dashboard',           icon: <DashboardIcon />,   path: '/main',               label: 'Dashboard' },
    { id: 'Quarantined Devices', icon: <QuarantineIcon />,  path: '/quarantinedashboard', label: 'Quarantined Devices' },
    { id: 'AD Devices',          icon: <MonitorIcon />,     path: '/dashboard',           label: 'AD Devices' },
    { id: 'Nas Devices',         icon: <StorageIcon />,     path: '/nasdashboard',        label: 'NAS Devices' },
    { id: 'Users',               icon: <PersonIcon />,      path: '/userlist',            label: 'Users', adminOnly: true },
    { id: 'Circles',             icon: <HubIcon />,         path: '/circleslist',         label: 'Circles' },
    { id: 'Branches',            icon: <BranchIcon />,      path: '/brancheslist',        label: 'Branches' },
    { id: 'Export',              icon: <ExportIcon />,      path: '/symantec',            label: 'Export' },
    {id:'Devices', icon:<MonitorIcon></MonitorIcon>, path:'/devices', label:'Devices'}
  ];

  // Filter out admin-only items for non-admin users
  const menuItems = allMenuItems.filter(item => !item.adminOnly || isAdmin());

  // Handle Logout
  const handleLogout = () => {
    try {
      localStorage.clear();
      navigate("/logIn", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <Drawer
      variant="persistent"
      anchor="left"
      open={isOpen}
      className="sidebar-drawer"
      sx={{
        width: 256,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 256,
          boxSizing: 'border-box',
        },
      }}
    >
      <div className="sidebar-container">
        {/* SBI Logo Header */}
        <div className="sidebar-header">
          <div className="logo-section">
            <img src={sbiLogo} alt="SBI Logo" className="sidebar-logo" />
          </div>
        </div>

        <Divider />

        {/* Navigation Menu */}
        <List className="nav-list">
          {menuItems.map((item) => (
            <ListItem key={item.id} disablePadding>
              <ListItemButton
                className={`menu-button ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <ListItemIcon className="menu-icon">
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>

        {/* Logout Button */}
        <div className="logout-section">
          <ListItemButton className="menu-button logout-button" onClick={handleLogout}>
            <ListItemIcon className="menu-icon">
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItemButton>
        </div>
      </div>
    </Drawer>
  );
}