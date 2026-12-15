import { NavigationProvider, useAppRoute } from './app/navigation'
import { ArticlePage } from './features/content/ArticlePage'
import { PlacePage } from './features/content/PlacePage'
import { ExplorePage } from './features/explore/ExplorePage'
import { NotFoundPage } from './features/explore/NotFoundPage'

function Page() {
  const { route, navigate } = useAppRoute()

  let page
  switch (route.kind) {
    case 'place':
      page = <PlacePage key={route.slug} slug={route.slug} />
      break
    case 'article':
      page = <ArticlePage key={route.slug} slug={route.slug} />
      break
    case 'not-found':
      page = <NotFoundPage />
      break
    default:
      page = <ExplorePage regionSlug={route.kind === 'region' ? route.regionSlug : null} navigate={navigate} />
  }

  return <NavigationProvider value={navigate}>{page}</NavigationProvider>
}

function App() {
  return <Page />
}

export default App
