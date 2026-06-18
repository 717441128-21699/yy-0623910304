import { useEffect, useState } from 'react'
import MonitorWindow from './components/MonitorWindow'
import CompareWindow from './components/CompareWindow'
import TipsWindow from './components/TipsWindow'

function getRoute(): string {
  const hash = window.location.hash.replace('#', '')
  if (['monitor', 'compare', 'tips'].includes(hash)) {
    return hash
  }
  return 'monitor'
}

export default function App() {
  const [route, setRoute] = useState<string>(getRoute())

  useEffect(() => {
    const handleHashChange = () => setRoute(getRoute())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  if (route === 'monitor') return <MonitorWindow />
  if (route === 'compare') return <CompareWindow />
  if (route === 'tips') return <TipsWindow />
  return <MonitorWindow />
}
