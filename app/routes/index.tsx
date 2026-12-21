import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@salla.sa/twilight-theme-engine/routes/home';
import type { HomeLoaderData } from '@salla.sa/twilight-theme-engine/routes/home';
import { HomeSkeleton } from '@salla.sa/twilight-theme-engine/skeleton';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import { pickHomeBlocks } from '../components/home/kamui/kamuiDefaultBlocks';

/**
 * Home (index) route — customized for Kamui Store.
 * Preserves Salla's Home.loader, SEO head tags, and production theme-editor compatibility.
 */
export const Route = createFileRoute('/{-$locale}/')({
  loader: ({ params }): Promise<HomeLoaderData> => Home.loader({ locale: params.locale }),
  head: withHead(Home),
  pendingComponent: () => <HomeSkeleton />,
  component: HomeComponent,
});

function HomeComponent() {
  const data: HomeLoaderData = Route.useLoaderData();
  const { blocks, fromStore } = pickHomeBlocks(data.components, import.meta.env.DEV);

  return (
    <div className="kamui-home kamui-home--blocks">
      {fromStore ? (
        <Home.Component {...data} />
      ) : (
        // `storeBlocks` undefined keeps the live editor's block list in charge,
        // so a merchant's first added block replaces the built-in default.
        <Home.Component {...data} components={blocks} storeBlocks={undefined} />
      )}
    </div>
  );
}
