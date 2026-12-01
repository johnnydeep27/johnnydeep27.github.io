export interface InquiryField {
  id: string;
  label: string;
  type?: 'text' | 'textarea' | 'url' | 'email' | 'date' | 'select' | 'radio' | 'checkbox' | 'link-list' | 'phone';
  required?: boolean;
  options?: readonly string[];
  hint?: string;
  placeholder?: string;
  autocomplete?: string;
  when?: Readonly<Record<string, readonly string[]>>;
}

interface InquiryStep {
  shortTitle: string;
  title: string;
  intro: string;
  fields: readonly InquiryField[];
  optionalBusinessFields?: readonly InquiryField[];
}

export const inquirySteps: readonly InquiryStep[] = [
  {
    shortTitle: 'Business', title: 'Your business', intro: 'Tell me what you offer, where you operate and where people can find you today.',
    fields: [
      { id: 'business', label: 'Business or brand name', required: true, autocomplete: 'organization', placeholder: 'e.g. North Shore Studio' },
      {
        id: 'industry', label: 'Industry', type: 'select', required: true, placeholder: 'Select an industry',
        options: ['Retail', 'Professional services', 'Food and hospitality', 'Health and wellness', 'Education', 'Real estate and construction', 'Technology', 'Manufacturing and logistics', 'Arts and media', 'Nonprofit and community', 'Other'],
      },
      { id: 'other-industry', label: 'Specify your industry', required: true, placeholder: 'e.g. Urban agriculture', when: { industry: ['Other'] } },
      { id: 'service-areas', label: 'Business location and service areas', required: true, hint: 'Include your city, region or the markets you serve. You can say “online only”.', placeholder: 'e.g. Manila and nearby cities' },
      { id: 'offers', label: 'Products and services', type: 'textarea', required: true, placeholder: 'e.g. Brand photography and product styling' },
    ],
    optionalBusinessFields: [
      { id: 'description', label: 'Business description', type: 'textarea', hint: 'Give me a short overview of how the business works.', placeholder: 'e.g. A small studio that helps local shops launch new product lines.' },
      { id: 'website', label: 'Existing website', type: 'url', hint: 'Include https:// or http://.', placeholder: 'https://example.com' },
      { id: 'social', label: 'Social media links', type: 'link-list', placeholder: 'https://example.com/your-profile' },
      { id: 'competitors', label: 'Known competitors', type: 'textarea', hint: 'Names or website links are helpful.', placeholder: 'e.g. Local studios serving similar clients' },
    ],
  },
  {
    shortTitle: 'Goals', title: 'Project goals', intro: 'Describe what you want the project to achieve and who it needs to serve.',
    fields: [
      { id: 'project-type', label: 'Project type', type: 'radio', required: true, options: ['New website', 'Redesign', 'E-commerce', 'Landing page', 'Portfolio', 'Web application', 'Other', 'Not sure'] },
      { id: 'other-project', label: 'What kind of project?', required: true, when: { 'project-type': ['Other'] } },
      { id: 'objectives', label: 'Primary business objectives', type: 'textarea', required: true, hint: 'For example, generate qualified inquiries, sell products or make booking easier.' },
      { id: 'audience', label: 'Target audience', type: 'textarea', required: true, hint: 'Who are they and what do they need from the site?', placeholder: 'e.g. Shop owners looking for product photography' },
      { id: 'visitor-action', label: 'What should visitors do?', required: true, hint: 'For example, request an estimate or make a reservation.' },
      { id: 'website-problems', label: 'Problems with the existing site', type: 'textarea', when: { website: ['present'], 'project-type': ['Redesign'] } },
      { id: 'difference', label: 'What makes your business different?', type: 'textarea' },
    ],
  },
  {
    shortTitle: 'Requirements', title: 'Website requirements', intro: 'Select the features you need. You can ask for recommendations if you’re still deciding.',
    fields: [
      { id: 'pages', label: 'Required pages', type: 'textarea', placeholder: 'e.g. Home, Services and Contact' },
      { id: 'features', label: 'Features', type: 'checkbox', options: ['Contact and inquiry forms', 'Galleries', 'Booking or reservations', 'Blog and content management', 'E-commerce and payments', 'User accounts and dashboards', 'Third-party integrations', 'SEO and analytics', 'Need recommendations'] },
      { id: 'store-details', label: 'Products, payments and fulfillment', type: 'textarea', hint: 'What will you sell, and how should customers pay and receive their orders?', when: { 'project-type': ['E-commerce'], features: ['E-commerce and payments'] } },
      { id: 'booking-details', label: 'Booking requirements', type: 'textarea', hint: 'What can visitors book? Include any existing booking service.', when: { features: ['Booking or reservations'] } },
      { id: 'account-details', label: 'User roles and workflows', type: 'textarea', hint: 'Who needs to sign in, and what should each type of user be able to do?', when: { 'project-type': ['Web application'], features: ['User accounts and dashboards'] } },
      { id: 'integration-details', label: 'Tools or services to connect', type: 'textarea', hint: 'List the tools by name.', when: { features: ['Third-party integrations'] } },
      { id: 'platform', label: 'Preferred platform', type: 'select', options: ['WordPress', 'Shopify', 'Astro', 'Other', 'Need recommendations'] },
      { id: 'other-platform', label: 'Platform name', required: true, when: { platform: ['Other'] } },
      { id: 'requirements', label: 'Additional requirements', type: 'textarea' },
    ],
  },
  {
    shortTitle: 'Design', title: 'Design and branding', intro: 'Share the direction you have in mind and the materials you can already provide.',
    fields: [
      { id: 'design', label: 'Design approach', type: 'radio', options: ['Custom design', 'Existing approved design', 'Need recommendations'] },
      { id: 'design-files', label: 'Available design references', type: 'checkbox', options: ['Figma', 'Photoshop', 'Illustrator', 'Sketch', 'Adobe XD', 'Screenshots'] },
      { id: 'direction', label: 'Preferred visual direction', type: 'textarea', hint: 'Describe the look, tone or brand characteristics you want.', placeholder: 'e.g. Warm neutrals with large product photos' },
      { id: 'reference-sites', label: 'Reference websites', type: 'link-list' },
      { id: 'reference-notes', label: 'What do you like about the references?', type: 'textarea', when: { 'reference-sites': ['present'] } },
      { id: 'animation', label: 'Animation preference', type: 'select', options: ['Minimal motion', 'Subtle transitions', 'More expressive motion', 'Need recommendations'] },
      { id: 'assets', label: 'Available brand assets and content', type: 'checkbox', options: ['Logo', 'Brand guidelines', 'Photography', 'Written content'] },
      { id: 'asset-links', label: 'Design and asset links', type: 'link-list', hint: 'Use links to materials you’re authorized to share. Keep confidential assets private and leave out passwords and credentials. We can arrange private access separately.' },
    ],
  },
  {
    shortTitle: 'Budget', title: 'Budget and timeline', intro: 'Share the budget and launch window you’re working with. A budget is for planning only and does not generate a quote.',
    fields: [
      { id: 'currency', label: 'Preferred currency', type: 'radio', required: true, options: ['PHP', 'USD', 'Other'] },
      { id: 'other-currency', label: 'Currency name or code', required: true, when: { currency: ['Other'] } },
      { id: 'budget', label: 'Estimated project budget', hint: 'Enter an amount or range in your preferred currency.', placeholder: 'e.g. 25,000–35,000' },
      { id: 'quotation', label: 'Quotation preference', type: 'select', options: ['Open to a quotation', 'Working within a fixed budget', 'Still deciding'] },
      { id: 'launch', label: 'Target launch date', type: 'date' },
      { id: 'domain', label: 'Domain status', type: 'select', options: ['Already registered', 'Need a domain', 'Not sure'] },
      { id: 'hosting', label: 'Hosting status', type: 'select', options: ['Hosting is set up', 'Need hosting', 'Not sure'] },
      { id: 'content', label: 'Content preparation', type: 'select', options: ['Content is ready', 'I’ll prepare the content', 'I need help preparing content', 'Not sure'] },
      { id: 'maintenance', label: 'Ongoing maintenance', type: 'select', options: ['Interested', 'Not interested', 'Need recommendations'] },
    ],
  },
  {
    shortTitle: 'Contact', title: 'Contact details', intro: 'Tell me how to reach you about your project.',
    fields: [
      { id: 'name', label: 'Full name', required: true, autocomplete: 'name' },
      { id: 'email', label: 'Email address', type: 'email', required: true, autocomplete: 'email', placeholder: 'name@example.com' },
      { id: 'contact-method', label: 'Preferred contact method', type: 'radio', required: true, options: ['Email', 'Phone', 'Social or professional profile'] },
      { id: 'phone', label: 'Phone number', type: 'phone', autocomplete: 'tel', hint: 'Include the country code if applicable.' },
      { id: 'profile-link', label: 'Profile link', type: 'url', hint: 'Include https:// or http://.' },
      { id: 'additional', label: 'Additional information', type: 'textarea' },
    ],
  },
];
