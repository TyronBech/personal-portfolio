import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Contact from './Contact';
import type { PortfolioData } from '@/types/portfolio';

const createMockData = (isOpenToProjects: boolean): PortfolioData => ({
  first_name: 'Jane',
  middle_name: 'M.',
  last_name: 'Doe',
  role: 'Software Engineer',
  email: 'janedoe@example.com',
  phone: '123-456-7890',
  message: 'Hi!',
  about: 'I am a developer.',
  profile_image: {},
  about_image: {},
  about_image_alt: '',
  experience_image: {},
  experience_image_alt: '',
  address: {
    city: 'Metropolis',
    country: 'USA',
  },
  statuses: {
    work: true,
    projects: isOpenToProjects,
  },
  socials: [
    { name: 'GitHub', url: 'https://github.com/janedoe' },
  ],
  school: {
    name: 'State University',
    branch: 'Central Campus',
    degree: 'BSCS',
    start_year: 2022,
    graduation_year: 2026,
  },
  skills: [],
  experiences: [],
  projects: [],
  featured: [],
});

describe('Contact Component', () => {
  it('should render open to projects status with a green blinking indicator when projects is true', () => {
    const { container } = render(<Contact data={createMockData(true)} />);

    expect(screen.getByText('Location')).toBeInTheDocument();
    expect(screen.getByText('Metropolis, USA')).toBeInTheDocument();
    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Open to projects')).toBeInTheDocument();

    expect(container.querySelector('.animate-ping.bg-green-400')).toBeInTheDocument();
    expect(container.querySelector('.relative.bg-green-500')).toBeInTheDocument();
  });

  it('should render building something awesome status with a red blinking indicator when projects is false', () => {
    const { container } = render(<Contact data={createMockData(false)} />);

    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Building Something Awesome')).toBeInTheDocument();

    expect(container.querySelector('.animate-ping.bg-red-500')).toBeInTheDocument();
    expect(container.querySelector('.relative.bg-red-600')).toBeInTheDocument();
  });
});
