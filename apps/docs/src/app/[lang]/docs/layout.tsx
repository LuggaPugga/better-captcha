import { SiGithub, SiNpm } from '@icons-pack/react-simple-icons';
import type { ReactNode } from 'react';
import { source } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';
import type { LinkItemType } from 'fumadocs-ui/layouts/shared';

const links: LinkItemType[] = [
  {
    type: 'icon',
    text: 'GitHub',
    label: 'GitHub Repository',
    icon: <SiGithub />,
    url: 'https://github.com/LuggaPugga/better-captcha',
    external: true,
  },
  {
    type: 'icon',
    text: 'npm',
    label: 'NPM Packages',
    icon: <SiNpm />,
    url: 'https://www.npmjs.com/org/better-captcha',
    external: true,
  },
];

export default async function Layout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>;
  children: ReactNode;
}) {
  const { lang } = await params;
  return (
    <DocsLayout {...baseOptions(lang)} links={links} tree={source.getPageTree(lang)}>
      {children}
    </DocsLayout>
  );
}