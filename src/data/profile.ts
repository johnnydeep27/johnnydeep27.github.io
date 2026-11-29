interface Profile {
  name: string;
  title: string;
  summary: string;
  github: string;
  linkedin: string;
  website: string;
  recruitmentEmail: string;
}

export const profile: Profile = {
  name: 'John Curbi',
  title: 'Senior WordPress & Web Developer',
  summary: 'Senior WordPress and Web Developer with 12+ years of experience in web development and systems support. Led production WordPress and MODX maintenance and built workflows for updates, integrations and analytics.',
  github: 'https://github.com/johnnydeep27',
  linkedin: 'https://www.linkedin.com/in/john-curbi-244327109/',
  website: 'https://johnnydeep27.github.io/',
  recruitmentEmail: 'john.curbi27@gmail.com',
};

export const navigation = [
  { path: 'projects/', label: 'Projects' },
  { path: 'experience/', label: 'Experience' },
  { path: 'resume/', label: 'Résumé' },
  { path: 'contact/', label: 'Contact' },
];

export const recruitmentMailto = `mailto:${profile.recruitmentEmail}`;
export const resumePdf = 'john-curbi-resume.pdf';
