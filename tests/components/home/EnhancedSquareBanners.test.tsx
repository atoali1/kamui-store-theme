import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EnhancedSquareBanners } from '../../../app/components/home/EnhancedSquareBanners';

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, className }: { to: string; children?: React.ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  Image: ({ src, alt, className }: { src?: string; alt?: string; className?: string }) => (
    <img src={src} alt={alt} className={className} />
  ),
}));

describe('EnhancedSquareBanners', () => {
  it('renders nothing without banners', () => {
    const { container } = render(<EnhancedSquareBanners data={{ banners: [] }} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows each picture with its own text, linked to its page', () => {
    render(
      <EnhancedSquareBanners
        data={{ banners: [{ image: 'a.jpg', url: '/a', title: 'Gems', description: 'All of them' }] }}
      />
    );
    const link = screen.getByRole('link', { name: 'Gems All of them' });
    expect(link.getAttribute('href')).toBe('/a');
    expect(link.querySelector('img')?.getAttribute('src')).toBe('a.jpg');
  });

  it('names a picture without text by the call to action', () => {
    render(<EnhancedSquareBanners data={{ banners: [{ image: 'a.jpg', url: '/a' }] }} />);
    const link = screen.getByRole('link', { name: 'Discover now' });
    expect(link.classList.contains('has-text')).toBe(false);
  });

  it('is not a link without a url', () => {
    const { container } = render(
      <EnhancedSquareBanners data={{ banners: [{ image: 'a.jpg', title: 'Gems' }] }} />
    );
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('.kamui-tile h3')?.textContent).toBe('Gems');
  });
});
