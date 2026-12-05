import { GmApp } from './gm/GmApp';
import { Home } from './Home';
import { useHashRoute } from './lib/hooks';
import { PlayerApp } from './player/PlayerApp';
import { ScreenApp } from './screen/ScreenApp';

export function App() {
  const route = useHashRoute();
  if (route.path.startsWith('/gm')) return <GmApp />;
  if (route.path.startsWith('/play')) return <PlayerApp />;
  if (route.path.startsWith('/screen')) return <ScreenApp />;
  return <Home />;
}
