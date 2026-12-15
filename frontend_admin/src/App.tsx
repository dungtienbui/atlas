import { NavigationProvider, useAppRoute } from './app/navigation'
import { AdminApp } from './features/admin/AdminApp'

/** CMS app (Work Item 00006), served under `/admin`. */
function App() {
  const { route, navigate } = useAppRoute()
  return (
    <NavigationProvider value={navigate}>
      <AdminApp route={route} />
    </NavigationProvider>
  )
}

export default App
