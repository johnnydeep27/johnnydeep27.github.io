export interface ExperienceEntry {
  employer: string;
  role: string;
  dates: string;
  summary: string;
  highlights?: readonly string[];
}

const freelance: ExperienceEntry = {
  employer: 'Freelance agency work',
  role: 'Freelance Web Developer',
  dates: '2025–Present',
  summary: 'Remote agency subcontracting on website maintenance and development. This work overlapped with my ADEC role.',
  highlights: [
    'Maintained and improved WordPress sites, with work spanning Elementor development, mobile performance and accessibility.',
    'Supported website rebuilds, storefront changes and site migrations, including redirect and search visibility checks.',
    'Investigated website issues involving crawlability, analytics tracking and email DNS.',
  ],
};

const adec: ExperienceEntry = {
  employer: 'ADEC Innovations',
  role: 'Web Developer',
  dates: '2022–November 2026',
  summary: 'Led maintenance and updates across production WordPress and MODX sites and worked with DevOps on hosting and releases.',
  highlights: [
    'Maintained CMS code and configuration, including custom plugins, integrations and update automation.',
    'Worked with DevOps on staging and production environments, PHP-FPM tuning and Nginx performance and security.',
    'Managed technical search work across metadata, structured data, redirects, sitemaps and crawl diagnostics.',
    'Supported analytics and security verification and documented maintenance procedures for handover.',
  ],
};

export const featuredExperience = [adec, freelance];

export const experience: readonly ExperienceEntry[] = [
  freelance,
  adec,
  {
    employer: 'MPOTECH Digital System Inc.',
    role: 'Web Developer',
    dates: '2016–2022',
    summary: 'Built websites with HTML, CSS, JavaScript, PHP, Bootstrap, CodeIgniter and MySQL. Used Git and collaborated with UX designers.',
  },
  {
    employer: 'Lookupgrade Corporation',
    role: 'Web Developer / System Administrator',
    dates: '2014–2016',
    summary: 'Developed websites with HTML, CSS, JavaScript, PHP and MySQL. Maintained WordPress e-commerce and supported mail, FTP and network services.',
  },
  {
    employer: 'First Oceanic Property Management Inc.',
    role: 'MIS Intern',
    dates: '2013',
    summary: 'Built a PHP reporting tool and supported network troubleshooting.',
  },
];
