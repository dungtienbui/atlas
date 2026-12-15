import { ExplorePage } from './features/explore/ExplorePage'
import { NotFoundPage } from './features/explore/NotFoundPage'
import { useExploreRoute } from './features/regions/useExploreRoute'

function App() {
  const { route, navigate } = useExploreRoute()

  if (route.kind === 'not-found') {
    return <NotFoundPage />
  }

  return <ExplorePage regionSlug={route.kind === 'region' ? route.regionSlug : null} navigate={navigate} />
}

export default App
