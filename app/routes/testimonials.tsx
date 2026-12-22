import { ClientOnly, createFileRoute } from '@tanstack/react-router';
import { Testimonials } from '@salla.sa/twilight-theme-engine/routes/testimonials';
import type { TestimonialsPageProps } from '@salla.sa/twilight-theme-engine/routes/testimonials';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';

export const Route = createFileRoute('/{-$locale}/testimonials')({
  loader: ({ params }): Promise<TestimonialsPageProps> =>
    Testimonials.loader({ locale: params.locale }),
  head: withHead(Testimonials),
  component: TestimonialsComponent,
});

/**
 * The engine's page reads the address bar while it renders, which fails on the server and made
 * React throw the whole server page away. Only the page's body waits for the browser now: the
 * header, footer and SEO tags still come from the server.
 */
function TestimonialsComponent() {
  const data: TestimonialsPageProps = Route.useLoaderData();
  return (
    <ClientOnly fallback={<div className="container min-h-screen" />}>
      <Testimonials.Component {...data} />
    </ClientOnly>
  );
}
