import { useState, useEffect } from 'react'
import { Route, Routes, useLocation, Navigate } from 'react-router-dom'
import './App.css'

// Layout Components
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import SymantecDashboard from './components/layout/SymantecDashboard'
import Dashboard from './components/layout/ADDevicesDashboard'
import DevicesQuarantinedDashboard from './components/layout/Devicesquarantineddashboard'
import UserList from './components/layout/UserList'
import CirclesList from './components/layout/CirclesList'
import MainDashboard from './components/layout/MainDashboard'

// Auth Components
import LogIn from './components/auth/LogIn'
import ProtectedRoute from './components/auth/ProtectedRoute'
import ADDevicesDashboard from './components/layout/ADDevicesDashboard'
import BranchesList from './components/layout/Brancheslist'
import NASDashboard from './components/layout/NasDashboard'
import DevicesTable from './components/layout/DevicesTable'

function App() {
  const [sidebarOpen, setSidebarOpen]       = useState(true)
  const [selectedCircle, setSelectedCircle] = useState('All')
  const [circles, setCircles]               = useState(['All'])
  const [rawApiData, setRawApiData]         = useState(null)
  const [apiLoading, setApiLoading]         = useState(true)

  const location = useLocation()

  useEffect(() => {
    fetchQuarantineData()
  }, [])

  const fetchQuarantineData = async () => {
    setApiLoading(true)
    try {
      const token = localStorage.getItem('authToken')
      if (!token) throw new Error('No auth token')

      const response = await fetch('https://localhost:7215/api/dashboard/quarantine', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })

      const contentType = response.headers.get('content-type')
      if (!response.ok || !contentType?.includes('application/json')) {
        throw new Error(`API error: ${response.status}`)
      }

      const raw = await response.json()
      setRawApiData(raw)

      // ── Auto-populate circles dropdown ──────────────────────────────────
      const allDevices = [
        ...(raw?.adIssues?.devices    || []),
        ...(raw?.avIssues?.devices    || []),
        ...(raw?.otherIssues?.devices || []),
      ]

      const uniqueCircles = [
        'All',
        ...Array.from(
          new Set(
            allDevices
              .map(d => d.circleCode?.trim())
              .filter(c => c && c.length > 0)
          )
        ).sort()
      ]

      setCircles(uniqueCircles)

    } catch (err) {
      console.error('Quarantine API error:', err)
      setRawApiData(null)
      setCircles(['All'])
    } finally {
      setApiLoading(false)
    }
  }

  const adDevices    = rawApiData?.adIssues?.devices    || []
  const avDevices    = rawApiData?.avIssues?.devices    || []
  const otherDevices = rawApiData?.otherIssues?.devices || []

  const filterByCircle = (devices) =>
    (!selectedCircle || selectedCircle === 'All')
      ? devices
      : devices.filter(d =>
          d.circleCode?.trim().toLowerCase() === selectedCircle.trim().toLowerCase()
        )

  const showLayout = location.pathname !== '/logIn'

  return (
    <div className="app-container">
      {showLayout && <Sidebar isOpen={sidebarOpen} />}

      <div className={`main-content ${showLayout && sidebarOpen ? 'sidebar-open' : ''}`}>
        {showLayout && (
          <Header
            circles={circles}
            selectedCircle={selectedCircle}
            onCircleChange={setSelectedCircle}
          />
        )}

        <Routes>
          {/* Public */}
          <Route path="/logIn" element={<LogIn />} />

          {/* Protected */}
          <Route
            path="/main"
            element={
              <ProtectedRoute>
                <MainDashboard
                  selectedCircle={selectedCircle}
                  setCircles={setCircles}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <ADDevicesDashboard
                  selectedCircle={selectedCircle}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/symantec"
            element={<ProtectedRoute><SymantecDashboard /></ProtectedRoute>}
          />

          <Route
            path="/userlist"
            element={<ProtectedRoute><UserList /></ProtectedRoute>}
          />

          {/* ✅ FIX: Pass selectedCircle to NASDashboard */}
          <Route
            path="/nasdashboard"
            element={
              <ProtectedRoute>
                <NASDashboard selectedCircle={selectedCircle} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/circleslist"
            element={<ProtectedRoute><CirclesList /></ProtectedRoute>}
          />

          <Route
            path="/brancheslist"
            element={<ProtectedRoute><BranchesList /></ProtectedRoute>}
          />

          <Route path="/devices" element={<ProtectedRoute><DevicesTable selectedCircle={selectedCircle}></DevicesTable></ProtectedRoute>} />

          <Route
            path="/quarantinedashboard"
            element={
              <ProtectedRoute>
                <DevicesQuarantinedDashboard
                  selectedCircle={selectedCircle}
                />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/logIn" replace />} />
          <Route path="*" element={<Navigate to="/logIn" replace />} />
        </Routes>
      </div>
    </div>
  )
}

export default App